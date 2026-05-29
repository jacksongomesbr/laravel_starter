<?php

namespace App\Notifications;

use App\Models\UserExport;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Notifications\Messages\BroadcastMessage;
use Illuminate\Notifications\Notification;

class UserExportCompleted extends Notification implements ShouldBroadcast
{
    public function __construct(
        public UserExport $export,
    ) {}

    public function via(object $notifiable): array
    {
        return ['database', 'broadcast'];
    }

    public function toArray(object $notifiable): array
    {
        $rowLabel = $this->export->row_count === 1 ? '1 linha' : $this->export->row_count.' linhas';

        return [
            'title' => 'Exportação de usuários pronta',
            'body' => '<p>Sua exportação CSV de usuários foi concluída com <strong>'.$rowLabel.'</strong> e está disponível para download.</p>',
            'link' => route('users.exports.download', $this->export),
            'icon' => 'file-check',
        ];
    }

    public function toBroadcast(object $notifiable): BroadcastMessage
    {
        return new BroadcastMessage($this->toArray($notifiable));
    }
}
