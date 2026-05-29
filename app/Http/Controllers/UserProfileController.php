<?php

namespace App\Http\Controllers;

use App\Http\Requests\ChangePasswordRequest;
use App\Http\Requests\UpdateUserProfileRequest;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Hash;
use Inertia\Inertia;
use Inertia\Response;

class UserProfileController extends Controller
{
    public function edit(): Response
    {
        $user = request()->user()->load('userProfile');

        return Inertia::render('Profile/Edit', [
            'profile' => $user->userProfile,
        ]);
    }

    public function update(UpdateUserProfileRequest $request): RedirectResponse
    {
        $user = $request->user();

        $user->userProfile()->updateOrCreate(
            ['id' => $user->id],
            $request->only([
                'display_name',
                'identification_document',
                'phone_number',
                'avatar_url',
            ])
        );

        return redirect()->route('profile.edit')
            ->with('success', 'Perfil atualizado.');
    }

    public function updatePassword(ChangePasswordRequest $request): RedirectResponse
    {
        $request->user()->update([
            'password' => Hash::make($request->password),
        ]);

        return redirect()->route('profile.edit')
            ->with('success', 'Senha alterada.');
    }
}
