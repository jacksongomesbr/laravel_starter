<?php

namespace App\Providers;

use App\Listeners\SendNewUserNotification;
use App\Models\User;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        Event::listen(
            'eloquent.created: '.User::class,
            SendNewUserNotification::class,
        );
    }
}
