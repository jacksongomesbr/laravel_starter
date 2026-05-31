<?php

namespace App\Jobs;

use App\Mail\UserExportReady;
use App\Models\UserExport;
use App\Notifications\UserExportCompleted;
use App\Notifications\UserExportFailed;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use Throwable;

class FinalizeUserExport implements ShouldQueue
{
    use Queueable;

    public function __construct(
        public int $exportId,
    ) {}

    public function handle(): void
    {
        $export = UserExport::with('user.userProfile')->findOrFail($this->exportId);
        $export->update(['status' => 'finalizing']);

        $disk = Storage::disk('local');
        $directory = "user-exports/{$export->id}";
        $filePath = "{$directory}/users-export-{$export->id}.csv";

        $disk->makeDirectory($directory);

        $target = fopen($disk->path($filePath), 'w');

        fwrite($target, "\xEF\xBB\xBF");

        fputcsv(
            $target,
            [
                'ID',
                'Nome da conta',
                'Nome de exibição',
                'Email',
                'Documento de identificação',
                'Telefone',
                'URL do avatar',
                'Administrador',
                'Status da conta',
                'Setup de senha pendente',
                'Email verificado em',
                'Telefone verificado em',
                'Senha alterada em',
                'Criado em',
                'Atualizado em',
                'Perfil criado em',
                'Perfil atualizado em',
            ],
            escape: '',
        );

        $rowCount = 0;

        for ($sequence = 1; $sequence <= $export->part_count; $sequence++) {
            $partPath = "{$directory}/parts/{$sequence}.csv";

            if (! $disk->exists($partPath)) {
                throw new \RuntimeException("Export chunk {$sequence} missing for export {$this->exportId}.");
            }

            $part = fopen($disk->path($partPath), 'r');

            while (($line = fgets($part)) !== false) {
                fwrite($target, $line);

                if (trim($line) !== '') {
                    $rowCount++;
                }
            }

            fclose($part);
        }

        fclose($target);

        $export->update([
            'status' => 'completed',
            'row_count' => $rowCount,
            'file_disk' => 'local',
            'file_path' => $filePath,
            'file_size' => $disk->size($filePath),
            'completed_at' => now(),
            'expires_at' => now()->addDays(7),
        ]);

        $recipient = $export->user->userProfile?->email ?? $export->user->name;

        Mail::to($recipient)->send(new UserExportReady($export->fresh('user.userProfile')));

        $export->user->notify(new UserExportCompleted($export->fresh()));
    }

    public function failed(Throwable $exception): void
    {
        $export = UserExport::with('user')->find($this->exportId);

        if (! $export) {
            return;
        }

        $export->update([
            'status' => 'failed',
            'error_message' => $exception->getMessage(),
        ]);

        $export->user?->notify(new UserExportFailed($export, $exception->getMessage()));
    }
}
