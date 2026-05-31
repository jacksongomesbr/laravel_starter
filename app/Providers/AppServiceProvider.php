<?php

namespace App\Providers;

use App\Listeners\SendNewUserNotification;
use App\Models\User;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\RateLimiter;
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

        RateLimiter::for('login', function (Request $request) {
            return Limit::perMinute(5)
                ->by($request->string('name').'|'.$request->ip())
                ->response(fn () => redirect()->route('login')->withErrors([
                    'name' => 'Muitas tentativas de login. Aguarde um minuto.',
                ]));
        });

        RateLimiter::for('register.account-name', function (Request $request) {
            return Limit::perMinute(30)->by($request->ip());
        });

        RateLimiter::for('register.setup-link', function (Request $request) {
            return Limit::perMinute(5)->by($request->ip());
        });

        RateLimiter::for('register.store', function (Request $request) {
            return Limit::perMinute(10)->by($request->ip());
        });
    }
}
