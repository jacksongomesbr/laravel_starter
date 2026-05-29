<?php

namespace App\Notifications;

use App\Models\User;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Notifications\Messages\BroadcastMessage;
use Illuminate\Notifications\Notification;

class NewUserRegistered extends Notification implements ShouldBroadcast
{
    public function __construct(
        public User $user,
    ) {}

    public function via(object $notifiable): array
    {
        return ['database', 'broadcast'];
    }

    public function toArray(object $notifiable): array
    {
        return [
            'title' => 'Novo usuário cadastrado',
            'body' => '<p>O usuário "<strong>'.e($this->user->name).'</strong>" foi criado.</p>',
            'link' => route('users.show', $this->user),
            'icon' => 'user-plus',
        ];
    }

    public function toBroadcast(object $notifiable): BroadcastMessage
    {
        return new BroadcastMessage([
            'title' => 'Novo usuário cadastrado',
            'body' => '<p>O usuário "<strong>'.e($this->user->name).'</strong>" foi criado.</p>',
            'link' => route('users.show', $this->user),
            'icon' => 'user-plus',
        ]);
    }
}
