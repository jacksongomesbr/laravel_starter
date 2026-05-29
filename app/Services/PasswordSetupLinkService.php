<?php

namespace App\Services;

use App\Mail\PasswordSetupLink;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;

class PasswordSetupLinkService
{
    public function send(User $user): void
    {
        $user->loadMissing('userProfile');

        $token = str()->random(64);
        $email = $user->userProfile->email;

        DB::table('password_reset_tokens')->updateOrInsert(
            ['email' => $email],
            [
                'token' => Hash::make($token),
                'created_at' => now(),
            ]
        );

        $setupUrl = route('register.password.setup', [
            'token' => $token,
            'email' => $email,
        ]);

        Mail::to($email)->send(new PasswordSetupLink($user, $setupUrl));
    }
}
