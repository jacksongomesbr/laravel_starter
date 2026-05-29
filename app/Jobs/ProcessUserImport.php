<?php

namespace App\Jobs;

use App\Events\UserImportStatusChanged;
use App\Models\UserImport;
use App\Notifications\UserImportCompleted;
use App\Notifications\UserImportFailed;
use App\Services\UserImportCsv;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Storage;
use Throwable;

class ProcessUserImport implements ShouldQueue
{
    use Queueable;

    public function __construct(
        public int $importId,
    ) {}

    public function handle(UserImportCsv $csv): void
    {
        $import = UserImport::with('user')->findOrFail($this->importId);
        $import->update(['status' => 'processing']);

        $summary = $csv->process(Storage::disk($import->file_disk)->path($import->file_path));

        $import->update([
            'status' => 'completed',
            'total_rows' => $summary['total_rows'],
            'valid_rows' => $summary['valid_rows'],
            'created_rows' => $summary['created_rows'],
            'updated_rows' => $summary['updated_rows'],
            'failed_rows' => $summary['failed_rows'],
            'completed_at' => now(),
        ]);

        $import = $import->fresh();

        broadcast(new UserImportStatusChanged($import));
        $import->user->notify(new UserImportCompleted($import));
    }

    public function failed(Throwable $exception): void
    {
        $import = UserImport::with('user')->find($this->importId);

        if (! $import) {
            return;
        }

        $import->update([
            'status' => 'failed',
            'error_message' => $exception->getMessage(),
        ]);

        broadcast(new UserImportStatusChanged($import->fresh()));
        $import->user?->notify(new UserImportFailed($import, $exception->getMessage()));
    }
}
