<?php

namespace Database\Seeders;

use App\Models\User;
use App\Models\UserProfile;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        DB::transaction(function () {
            $user = User::updateOrCreate(
                ['name' => 'test@example.com'],
                [
                    'password' => bcrypt('password'),
                    'is_admin' => true,
                ]
            );

            UserProfile::updateOrCreate(
                ['id' => $user->id],
                [
                    'display_name' => 'Test User',
                    'email' => 'test@example.com',
                ]
            );
        });
    }
}
