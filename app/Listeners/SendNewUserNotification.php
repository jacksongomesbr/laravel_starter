<?php

namespace App\Listeners;

use App\Models\User;
use App\Notifications\NewUserRegistered;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Support\Facades\Notification;

class SendNewUserNotification implements ShouldQueue
{
    public function handle(User $user): void
    {
        User::where('is_admin', true)
            ->chunkById(100, fn ($admins) => Notification::send($admins, new NewUserRegistered($user)));
    }
}
