<?php

namespace App\Notifications;

use App\Models\UserExport;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Notifications\Messages\BroadcastMessage;
use Illuminate\Notifications\Notification;

class UserExportFailed extends Notification implements ShouldBroadcast
{
    public function __construct(
        public UserExport $export,
        public string $message,
    ) {}

    public function via(object $notifiable): array
    {
        return ['database', 'broadcast'];
    }

    public function toArray(object $notifiable): array
    {
        return [
            'title' => 'Exportação de usuários falhou',
            'body' => '<p>Sua exportação CSV de usuários não pôde ser concluída.</p>',
            'link' => route('users.index'),
            'icon' => 'alert-circle',
        ];
    }

    public function toBroadcast(object $notifiable): BroadcastMessage
    {
        return new BroadcastMessage($this->toArray($notifiable));
    }
}
