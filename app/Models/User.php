<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

#[Fillable(['name', 'password', 'is_admin', 'is_active', 'password_setup_required', 'password_changed_at'])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable;

    protected function casts(): array
    {
        return [
            'password' => 'hashed',
            'is_active' => 'boolean',
            'password_setup_required' => 'boolean',
            'password_changed_at' => 'datetime',
        ];
    }

    public function userProfile(): HasOne
    {
        return $this->hasOne(UserProfile::class, 'id');
    }

    public function userExports(): HasMany
    {
        return $this->hasMany(UserExport::class);
    }

    public function userImports(): HasMany
    {
        return $this->hasMany(UserImport::class);
    }
}
