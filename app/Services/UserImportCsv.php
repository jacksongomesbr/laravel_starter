<?php

namespace App\Services;

use App\Models\User;
use App\Models\UserProfile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use RuntimeException;

class UserImportCsv
{
    public const HEADERS = [
        'account_name',
        'display_name',
        'email',
        'identification_document',
        'phone_number',
        'avatar_url',
        'is_admin',
        'is_active',
    ];

    private const REQUIRED_HEADERS = [
        'account_name',
        'display_name',
        'email',
    ];

    private const HEADER_ALIASES = [
        'nome da conta' => 'account_name',
        'nome de exibição' => 'display_name',
        'documento de identificação' => 'identification_document',
        'telefone' => 'phone_number',
        'url do avatar' => 'avatar_url',
        'administrador' => 'is_admin',
        'status da conta' => 'is_active',
    ];

    public function analyze(string $path, int $previewLimit = 10): array
    {
        $handle = fopen($path, 'r');

        if ($handle === false) {
            throw new RuntimeException('Não foi possível abrir o arquivo CSV.');
        }

        $rawHeaders = fgetcsv($handle, escape: '');

        if ($rawHeaders === false) {
            fclose($handle);

            return $this->emptyAnalysis(['O arquivo CSV está vazio.']);
        }

        $headers = array_map(fn ($header) => $this->normalizeHeader($header), $rawHeaders);
        $missingHeaders = array_values(array_diff(self::REQUIRED_HEADERS, $headers));

        if ($missingHeaders !== []) {
            fclose($handle);

            return $this->emptyAnalysis([
                'Cabeçalhos obrigatórios ausentes: '.implode(', ', $missingHeaders).'.',
            ]);
        }

        // First pass: read all rows into memory
        $rawData = [];
        while (($line = fgetcsv($handle, escape: '')) !== false) {
            if (! $this->blankLine($line)) {
                $rawRow = array_combine($headers, array_pad($line, count($headers), ''));
                $rawData[] = $this->normalizeRow($rawRow ?: []);
            }
        }

        fclose($handle);

        if ($rawData === []) {
            return [
                'headers' => self::HEADERS,
                'rows' => [],
                'preview_rows' => [],
                'summary' => [
                    'total_rows' => 0,
                    'valid_rows' => 0,
                    'created_rows' => 0,
                    'updated_rows' => 0,
                    'failed_rows' => 0,
                ],
                'errors' => [],
            ];
        }

        // Bulk DB lookups — 2 queries regardless of row count
        $accountNames = array_values(array_filter(array_column($rawData, 'account_name'), fn ($n) => $n !== ''));
        $emails = array_values(array_filter(array_column($rawData, 'email'), fn ($e) => $e !== ''));

        $existingUsers = $accountNames !== []
            ? User::query()->whereIn('name', $accountNames)->pluck('id', 'name')->all()
            : [];

        $existingProfiles = $emails !== []
            ? UserProfile::query()->whereIn('email', $emails)->pluck('id', 'email')->all()
            : [];

        // Second pass: validate with in-memory lookups
        $rows = [];
        $preview = [];
        $lineNumber = 1;
        $seenAccounts = [];
        $seenEmails = [];
        $createdRows = 0;
        $updatedRows = 0;
        $failedRows = 0;

        foreach ($rawData as $row) {
            $lineNumber++;

            $errors = $this->validateRow($row, $seenAccounts, $seenEmails);

            $userId = $existingUsers[$row['account_name']] ?? null;

            if ($row['account_name'] !== '') {
                $seenAccounts[$row['account_name']] = true;
            }

            if ($row['email'] !== '') {
                $seenEmails[$row['email']] = true;
            }

            if ($row['email'] !== '') {
                $profileUserId = $existingProfiles[$row['email']] ?? null;

                if ($profileUserId !== null && $profileUserId !== $userId) {
                    $errors[] = 'Email já pertence a outro usuário.';
                }
            }

            $action = $userId !== null ? 'update' : 'create';
            $failed = $errors !== [];

            if ($failed) {
                $failedRows++;
            } elseif ($action === 'create') {
                $createdRows++;
            } else {
                $updatedRows++;
            }

            $rows[] = [
                ...$row,
                'line' => $lineNumber,
                'action' => $action,
                'errors' => $errors,
            ];

            if (count($preview) < $previewLimit) {
                $preview[] = [
                    'line' => $lineNumber,
                    'action' => $action,
                    'account_name' => $row['account_name'],
                    'display_name' => $row['display_name'],
                    'email' => $row['email'],
                    'is_admin' => $row['is_admin'] ? 'sim' : 'não',
                    'is_active' => $row['is_active'] ? 'ativa' : 'inativa',
                    'errors' => $errors,
                ];
            }
        }

        return [
            'headers' => self::HEADERS,
            'rows' => $rows,
            'preview_rows' => $preview,
            'summary' => [
                'total_rows' => count($rows),
                'valid_rows' => count($rows) - $failedRows,
                'created_rows' => $createdRows,
                'updated_rows' => $updatedRows,
                'failed_rows' => $failedRows,
            ],
            'errors' => [],
        ];
    }

    /**
     * Process the CSV file directly without re-running analyze().
     * Each row is committed in its own nested transaction so a TOCTOU conflict
     * on one row does not roll back the rest of the import.
     */
    public function process(string $path): array
    {
        $handle = fopen($path, 'r');

        if ($handle === false) {
            throw new RuntimeException('Não foi possível abrir o arquivo CSV.');
        }

        $rawHeaders = fgetcsv($handle, escape: '');

        if ($rawHeaders === false) {
            fclose($handle);
            throw new RuntimeException('O arquivo CSV está vazio.');
        }

        $headers = array_map(fn ($header) => $this->normalizeHeader($header), $rawHeaders);
        $missingHeaders = array_values(array_diff(self::REQUIRED_HEADERS, $headers));

        if ($missingHeaders !== []) {
            fclose($handle);
            throw new RuntimeException('Cabeçalhos obrigatórios ausentes: '.implode(', ', $missingHeaders).'.');
        }

        $rawData = [];
        while (($line = fgetcsv($handle, escape: '')) !== false) {
            if (! $this->blankLine($line)) {
                $rawRow = array_combine($headers, array_pad($line, count($headers), ''));
                $rawData[] = $this->normalizeRow($rawRow ?: []);
            }
        }

        fclose($handle);

        if ($rawData === []) {
            throw new RuntimeException('O CSV não possui linhas para importar.');
        }

        $totalRows = count($rawData);
        $createdRows = 0;
        $updatedRows = 0;
        $failedRows = 0;

        foreach ($rawData as $row) {
            try {
                DB::transaction(function () use ($row, &$createdRows, &$updatedRows): void {
                    $user = User::query()->where('name', $row['account_name'])->first();

                    if ($user) {
                        $user->update([
                            'is_admin' => $row['is_admin'],
                            'is_active' => $row['is_active'],
                        ]);
                        $updatedRows++;
                    } else {
                        $user = User::create([
                            'name' => $row['account_name'],
                            'password' => Hash::make(Str::random(32)),
                            'is_admin' => $row['is_admin'],
                            'is_active' => $row['is_active'],
                            'password_setup_required' => true,
                        ]);
                        $createdRows++;
                    }

                    $user->userProfile()->updateOrCreate(
                        ['id' => $user->id],
                        [
                            'display_name' => $row['display_name'],
                            'email' => $row['email'],
                            'identification_document' => $row['identification_document'],
                            'phone_number' => $row['phone_number'],
                            'avatar_url' => $row['avatar_url'],
                        ]
                    );
                });
            } catch (\Throwable) {
                $failedRows++;
            }
        }

        return [
            'total_rows' => $totalRows,
            'valid_rows' => $totalRows - $failedRows,
            'created_rows' => $createdRows,
            'updated_rows' => $updatedRows,
            'failed_rows' => $failedRows,
        ];
    }

    private function emptyAnalysis(array $errors): array
    {
        return [
            'headers' => self::HEADERS,
            'rows' => [],
            'preview_rows' => [],
            'summary' => [
                'total_rows' => 0,
                'valid_rows' => 0,
                'created_rows' => 0,
                'updated_rows' => 0,
                'failed_rows' => count($errors),
            ],
            'errors' => $errors,
        ];
    }

    private function normalizeHeader(?string $header): string
    {
        $normalized = trim(strtolower(preg_replace('/^\xEF\xBB\xBF/', '', $header ?? '')));

        return self::HEADER_ALIASES[$normalized] ?? $normalized;
    }

    private function normalizeRow(array $row): array
    {
        return [
            'account_name' => trim((string) ($row['account_name'] ?? '')),
            'display_name' => trim((string) ($row['display_name'] ?? '')),
            'email' => trim(strtolower((string) ($row['email'] ?? ''))),
            'identification_document' => trim((string) ($row['identification_document'] ?? '')) ?: null,
            'phone_number' => trim((string) ($row['phone_number'] ?? '')) ?: null,
            'avatar_url' => trim((string) ($row['avatar_url'] ?? '')) ?: null,
            'is_admin' => $this->booleanValue($row['is_admin'] ?? null, false),
            'is_active' => $this->booleanValue($row['is_active'] ?? null, true),
        ];
    }

    private function validateRow(array $row, array $seenAccounts, array $seenEmails): array
    {
        $errors = [];

        if ($row['account_name'] === '') {
            $errors[] = 'Nome da conta obrigatório.';
        } elseif (isset($seenAccounts[$row['account_name']])) {
            $errors[] = 'Nome da conta duplicado no arquivo.';
        }

        if ($row['display_name'] === '') {
            $errors[] = 'Nome de exibição obrigatório.';
        }

        if ($row['email'] === '') {
            $errors[] = 'Email obrigatório.';
        } elseif (! filter_var($row['email'], FILTER_VALIDATE_EMAIL)) {
            $errors[] = 'Email inválido.';
        } elseif (isset($seenEmails[$row['email']])) {
            $errors[] = 'Email duplicado no arquivo.';
        }

        if ($row['avatar_url']) {
            $scheme = parse_url($row['avatar_url'], PHP_URL_SCHEME);
            if (! filter_var($row['avatar_url'], FILTER_VALIDATE_URL) || ! in_array($scheme, ['http', 'https'], true)) {
                $errors[] = 'URL do avatar inválida.';
            }
        }

        return $errors;
    }

    private function blankLine(array $line): bool
    {
        return collect($line)
            ->every(fn ($value) => trim((string) $value) === '');
    }

    private function booleanValue(mixed $value, bool $default): bool
    {
        $normalized = trim(strtolower((string) $value));

        if ($normalized === '') {
            return $default;
        }

        return in_array($normalized, ['1', 'true', 'sim', 's', 'yes', 'y', 'ativa', 'ativo'], true);
    }
}
