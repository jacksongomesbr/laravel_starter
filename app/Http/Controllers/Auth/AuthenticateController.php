<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Auth;

class AuthenticateController extends Controller
{
    public function __invoke(LoginRequest $request): RedirectResponse
    {
        if (! Auth::attempt(
            $request->only('name', 'password'),
            $request->boolean('remember')
        )) {
            return redirect()->route('login')->withErrors([
                'name' => __('auth.failed'),
            ]);
        }

        $request->session()->regenerate();

        if (! $request->user()->is_active) {
            Auth::logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();

            return redirect()->route('login')->withErrors([
                'name' => 'Esta conta está desativada.',
            ]);
        }

        return redirect()->intended(route('home'));
    }
}
