<?php

namespace Tests\Feature;

use App\Mail\PasswordSetupLink;
use App\Models\User;
use App\Models\UserProfile;
use App\Notifications\NewUserRegistered;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class UserRoutesTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_view_user_detail_page(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $user = User::factory()->create([
            'name' => 'observed-account',
            'is_active' => true,
        ]);
        UserProfile::factory()->create([
            'id' => $user->id,
            'display_name' => 'Observed User',
            'email' => 'observed@example.com',
        ]);

        $response = $this->actingAs($admin)->get(route('users.show', $user));

        $response->assertOk();
    }

    public function test_user_create_redirects_to_user_detail_page(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);

        $response = $this->actingAs($admin)->post(route('users.store'), [
            'name' => 'created-account',
            'display_name' => 'Created User',
            'email' => 'created@example.com',
            'password' => 'new-password-123',
            'is_admin' => false,
            'identification_document' => '',
            'phone_number' => '',
            'avatar_url' => '',
        ]);

        $user = User::query()->where('name', 'created-account')->firstOrFail();

        $response
            ->assertRedirect(route('users.show', $user))
            ->assertSessionHas('success', 'Usuário criado.');
    }

    public function test_user_update_redirects_back_to_edit_page(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $user = User::factory()->create([
            'name' => 'original-account',
            'is_admin' => false,
        ]);
        UserProfile::factory()->create([
            'id' => $user->id,
            'display_name' => 'Original User',
            'email' => 'original@example.com',
        ]);
        $originalPassword = $user->password;

        $response = $this->actingAs($admin)->put(route('users.update', $user), [
            'name' => 'updated-account',
            'display_name' => 'Updated User',
            'email' => 'updated@example.com',
            'password' => '',
            'is_admin' => false,
            'identification_document' => '',
            'phone_number' => '',
            'avatar_url' => '',
        ]);

        $response
            ->assertRedirect(route('users.edit', $user))
            ->assertSessionHas('success', 'Usuário atualizado.');

        $this->assertDatabaseHas('users', [
            'id' => $user->id,
            'name' => 'updated-account',
        ]);
        $this->assertDatabaseHas('user_profiles', [
            'id' => $user->id,
            'display_name' => 'Updated User',
            'email' => 'updated@example.com',
        ]);
        $this->assertSame($originalPassword, $user->fresh()->password);
    }

    public function test_admin_can_change_user_password_from_edit_page(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $user = User::factory()->create([
            'name' => 'password-account',
            'password' => 'old-password',
            'password_setup_required' => true,
            'is_admin' => false,
        ]);
        UserProfile::factory()->create([
            'id' => $user->id,
            'display_name' => 'Password User',
            'email' => 'password-user@example.com',
        ]);

        $response = $this->actingAs($admin)->put(route('users.update', $user), [
            'name' => 'password-account',
            'display_name' => 'Password User',
            'email' => 'password-user@example.com',
            'password' => 'new-password-123',
            'password_confirmation' => 'new-password-123',
            'is_admin' => false,
            'identification_document' => '',
            'phone_number' => '',
            'avatar_url' => '',
        ]);

        $response
            ->assertRedirect(route('users.edit', $user))
            ->assertSessionHas('success', 'Usuário atualizado.');

        $user->refresh();

        $this->assertTrue(Hash::check('new-password-123', $user->password));
        $this->assertFalse($user->password_setup_required);
        $this->assertNotNull($user->password_changed_at);
    }

    public function test_admin_can_resend_password_setup_link_for_pending_user(): void
    {
        Mail::fake();

        $admin = User::factory()->create(['is_admin' => true]);
        $user = User::factory()->create([
            'name' => 'pending-admin',
            'password_setup_required' => true,
            'is_admin' => false,
        ]);
        UserProfile::factory()->create([
            'id' => $user->id,
            'display_name' => 'Pending User',
            'email' => 'pending-admin@example.com',
        ]);

        $response = $this->actingAs($admin)->post(route('users.password-setup-link', $user));

        $response
            ->assertRedirect(route('users.show', $user))
            ->assertSessionHas('success', 'Link de definição de senha reenviado.');

        $this->assertDatabaseHas('password_reset_tokens', [
            'email' => 'pending-admin@example.com',
        ]);

        Mail::assertSent(PasswordSetupLink::class, fn (PasswordSetupLink $mail): bool => $mail->hasTo('pending-admin@example.com'));
    }

    public function test_admin_can_disable_and_enable_user_from_detail_page(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $user = User::factory()->create([
            'is_active' => true,
        ]);

        $this->actingAs($admin)
            ->patch(route('users.status', $user))
            ->assertRedirect(route('users.show', $user))
            ->assertSessionHas('success', 'Usuário desativado.');

        $this->assertFalse($user->fresh()->is_active);

        $this->actingAs($admin)
            ->patch(route('users.status', $user))
            ->assertRedirect(route('users.show', $user))
            ->assertSessionHas('success', 'Usuário ativado.');

        $this->assertTrue($user->fresh()->is_active);
    }

    public function test_admin_cannot_disable_own_user_account(): void
    {
        $admin = User::factory()->create([
            'is_admin' => true,
            'is_active' => true,
        ]);

        $this->actingAs($admin)
            ->patch(route('users.status', $admin))
            ->assertRedirect(route('users.show', $admin))
            ->assertSessionHas('error', 'Você não pode desativar a própria conta.');

        $this->assertTrue($admin->fresh()->is_active);
    }

    public function test_new_user_notification_links_to_user_detail_page(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $user = User::factory()->create();

        $payload = (new NewUserRegistered($user))->toArray($admin);
        $broadcastPayload = (new NewUserRegistered($user))->toBroadcast($admin)->data;

        $this->assertSame(route('users.show', $user), $payload['link']);
        $this->assertSame(route('users.show', $user), $broadcastPayload['link']);
    }
}
