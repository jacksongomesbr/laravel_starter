<?php

namespace App\Notifications;

use App\Models\UserImport;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Notifications\Messages\BroadcastMessage;
use Illuminate\Notifications\Notification;

class UserImportCompleted extends Notification implements ShouldBroadcast
{
    public function __construct(
        public UserImport $import,
    ) {}

    public function via(object $notifiable): array
    {
        return ['database', 'broadcast'];
    }

    public function toArray(object $notifiable): array
    {
        return [
            'title' => 'Importação de usuários concluída',
            'body' => '<p>Importação concluída com <strong>'.$this->import->created_rows.' criados</strong> e <strong>'.$this->import->updated_rows.' atualizados</strong>.</p>',
            'link' => route('users.index'),
            'icon' => 'file-check',
            'import' => $this->importPayload(),
        ];
    }

    public function toBroadcast(object $notifiable): BroadcastMessage
    {
        return new BroadcastMessage($this->toArray($notifiable));
    }

    private function importPayload(): array
    {
        return [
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
        ];
    }
}
