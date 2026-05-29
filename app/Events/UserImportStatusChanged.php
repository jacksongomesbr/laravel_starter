<?php

namespace App\Events;

use App\Models\UserImport;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class UserImportStatusChanged implements ShouldBroadcastNow
{
    use Dispatchable;
    use InteractsWithSockets;
    use SerializesModels;

    public function __construct(
        public UserImport $import,
    ) {}

    public function broadcastOn(): PrivateChannel
    {
        return new PrivateChannel("App.Models.User.{$this->import->user_id}");
    }

    public function broadcastAs(): string
    {
        return 'UserImportStatusChanged';
    }

    public function broadcastWith(): array
    {
        return [
            'import' => [
                'id' => $this->import->id,
                'status' => $this->import->status,
                'original_filename' => $this->import->original_filename,
                'file_size' => $this->import->file_size,
                'total_rows' => $this->import->total_rows,
                'valid_rows' => $this->import->valid_rows,
                'created_rows' => $this->import->created_rows,
                'updated_rows' => $this->import->updated_rows,
                'failed_rows' => $this->import->failed_rows,
                'preview_rows' => $this->import->preview_rows ?? [],
                'error_message' => $this->import->error_message,
                'created_at' => $this->import->created_at->toISOString(),
                'completed_at' => $this->import->completed_at?->toISOString(),
            ],
        ];
    }
}
