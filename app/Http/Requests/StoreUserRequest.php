<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rules\Password;

class StoreUserRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255', 'unique:users,name'],
            'display_name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:user_profiles,email'],
            'password' => ['exclude_if:generate_password,true', 'required', 'string', Password::defaults()],
            'generate_password' => ['boolean'],
            'is_admin' => ['boolean'],
            'identification_document' => ['nullable', 'string', 'max:255'],
            'phone_number' => ['nullable', 'string', 'max:255'],
            'avatar_url' => ['nullable', 'string', 'url', 'max:255', 'regex:/^https?:\/\//'],
        ];
    }
}
