<?php

namespace App\Http\Middleware;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    protected $rootView = 'app';

    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'flash' => [
                'success' => $request->session()->get('success'),
                'error' => $request->session()->get('error'),
            ],
            'auth' => [
                'user' => $request->user()?->load('userProfile'),
                'unread_count' => $request->user()
                    ? Cache::remember("unread_count:{$request->user()->id}", 30, fn () => $request->user()->unreadNotifications()->count())
                    : 0,
            ],
            'app' => [
                'name' => config('app.name'),
            ],
        ];
    }
}
