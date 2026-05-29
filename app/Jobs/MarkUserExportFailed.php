<?php

namespace App\Jobs;

use App\Models\UserExport;
use App\Notifications\UserExportFailed;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;

class MarkUserExportFailed implements ShouldQueue
{
    use Queueable;

    public function __construct(
        public int $exportId,
        public string $message,
    ) {}

    public function handle(): void
    {
        $export = UserExport::with('user')->find($this->exportId);

        if (! $export) {
            return;
        }

        $export->update([
            'status' => 'failed',
            'error_message' => $this->message,
        ]);

        $export->user?->notify(new UserExportFailed($export, $this->message));
    }
}
