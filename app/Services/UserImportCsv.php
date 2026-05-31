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

        $rows = [];
        $preview = [];
        $lineNumber = 1;
        $seenAccounts = [];
        $seenEmails = [];
        $createdRows = 0;
        $updatedRows = 0;
        $failedRows = 0;

        while (($line = fgetcsv($handle, escape: '')) !== false) {
            $lineNumber++;

            if ($this->blankLine($line)) {
                continue;
            }

            $rawRow = array_combine($headers, array_pad($line, count($headers), ''));
            $row = $this->normalizeRow($rawRow ?: []);
            $errors = $this->validateRow($row, $seenAccounts, $seenEmails);
            $user = $row['account_name'] !== ''
                ? User::query()->where('name', $row['account_name'])->first()
                : null;

            if ($row['account_name'] !== '') {
                $seenAccounts[$row['account_name']] = true;
            }

            if ($row['email'] !== '') {
                $seenEmails[$row['email']] = true;
            }

            if ($row['email'] !== '') {
                $profile = UserProfile::query()->where('email', $row['email'])->first();

                if ($profile && $profile->id !== $user?->id) {
                    $errors[] = 'Email já pertence a outro usuário.';
                }
            }

            $action = $user ? 'update' : 'create';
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

        fclose($handle);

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

    public function process(string $path): array
    {
        $analysis = $this->analyze($path, 0);
        $summary = $analysis['summary'];

        if ($analysis['errors'] !== []) {
            throw new RuntimeException(implode(' ', $analysis['errors']));
        }

        if ($summary['total_rows'] === 0) {
            throw new RuntimeException('O CSV não possui linhas para importar.');
        }

        if ($summary['failed_rows'] > 0) {
            throw new RuntimeException('Corrija os erros do preview antes de confirmar a importação.');
        }

        $createdRows = 0;
        $updatedRows = 0;

        foreach (array_chunk($analysis['rows'], 100) as $chunk) {
            DB::transaction(function () use ($chunk, &$createdRows, &$updatedRows): void {
                foreach ($chunk as $row) {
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
                }
            });
        }

        return [
            ...$summary,
            'created_rows' => $createdRows,
            'updated_rows' => $updatedRows,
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
