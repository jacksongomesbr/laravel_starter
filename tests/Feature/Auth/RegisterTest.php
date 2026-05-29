<?php

namespace Tests\Feature\Auth;

use App\Mail\PasswordSetupLink;
use App\Models\User;
use App\Models\UserProfile;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class RegisterTest extends TestCase
{
    use RefreshDatabase;

    public function test_register_page_renders(): void
    {
        $response = $this->get('/register');

        $response->assertStatus(200);
    }

    public function test_account_name_availability_returns_available_for_unused_name(): void
    {
        $response = $this->getJson(route('register.account-name', [
            'name' => 'new-account',
        ]));

        $response
            ->assertOk()
            ->assertJson([
                'available' => true,
                'name' => 'new-account',
            ]);
    }

    public function test_account_name_availability_rejects_existing_name(): void
    {
        User::factory()->create(['name' => 'existing-account']);

        $response = $this->getJson(route('register.account-name', [
            'name' => 'existing-account',
        ]));

        $response
            ->assertUnprocessable()
            ->assertJsonValidationErrors('name');
    }

    public function test_account_name_availability_reports_pending_setup_account(): void
    {
        User::factory()->create([
            'name' => 'pending-account',
            'password_setup_required' => true,
        ]);

        $response = $this->getJson(route('register.account-name', [
            'name' => 'pending-account',
        ]));

        $response
            ->assertStatus(409)
            ->assertJson([
                'available' => false,
                'pending' => true,
            ]);
    }

    public function test_registration_creates_pending_account_and_sends_password_setup_link(): void
    {
        Mail::fake();

        $response = $this->post(route('register.store'), [
            'name' => 'new-account',
            'display_name' => 'New User',
            'email' => 'new-user@example.com',
        ]);

        $response
            ->assertRedirect(route('register'))
            ->assertSessionHas('registration_email', 'new-user@example.com')
            ->assertSessionHas('success', 'Enviamos um link para definir sua senha.');

        $this->assertDatabaseHas('users', [
            'name' => 'new-account',
            'password_setup_required' => true,
        ]);
        $this->assertDatabaseHas('user_profiles', [
            'display_name' => 'New User',
            'email' => 'new-user@example.com',
        ]);
        $this->assertDatabaseHas('password_reset_tokens', [
            'email' => 'new-user@example.com',
        ]);

        Mail::assertSent(PasswordSetupLink::class, function (PasswordSetupLink $mail): bool {
            return $mail->hasTo('new-user@example.com')
                && str_contains($mail->setupUrl, '/register/setup-password/');
        });
    }

    public function test_resend_setup_link_uses_pending_account_email_match(): void
    {
        Mail::fake();

        $user = User::factory()->create([
            'name' => 'pending-resend',
            'password_setup_required' => true,
        ]);
        UserProfile::factory()->create([
            'id' => $user->id,
            'email' => 'pending-resend@example.com',
        ]);

        $response = $this->postJson(route('register.setup-link'), [
            'name' => 'pending-resend',
            'email' => 'pending-resend@example.com',
        ]);

        $response
            ->assertOk()
            ->assertJson(['sent' => true]);

        Mail::assertSent(PasswordSetupLink::class);
    }

    public function test_pending_account_cannot_be_claimed_with_different_email(): void
    {
        Mail::fake();

        $user = User::factory()->create([
            'name' => 'pending-victim',
            'password_setup_required' => true,
        ]);
        UserProfile::factory()->create([
            'id' => $user->id,
            'display_name' => 'Original User',
            'email' => 'victim@example.com',
        ]);

        $response = $this->post(route('register.store'), [
            'name' => 'pending-victim',
            'display_name' => 'Attacker User',
            'email' => 'attacker@example.com',
        ]);

        $response
            ->assertRedirect()
            ->assertSessionHasErrors('name');

        $this->assertDatabaseHas('user_profiles', [
            'id' => $user->id,
            'display_name' => 'Original User',
            'email' => 'victim@example.com',
        ]);
        $this->assertDatabaseMissing('user_profiles', [
            'email' => 'attacker@example.com',
        ]);

        Mail::assertNothingSent();
    }

    public function test_pending_registration_email_can_be_corrected_in_same_session(): void
    {
        Mail::fake();

        $user = User::factory()->create([
            'name' => 'mistyped-email',
            'password_setup_required' => true,
        ]);
        UserProfile::factory()->create([
            'id' => $user->id,
            'email' => 'wrong@example.com',
        ]);
        DB::table('password_reset_tokens')->insert([
            'email' => 'wrong@example.com',
            'token' => Hash::make('old-token'),
            'created_at' => now(),
        ]);

        $response = $this
            ->withSession(['pending_registration_user_id' => $user->id])
            ->postJson(route('register.email'), [
                'email' => 'correct@example.com',
            ]);

        $response
            ->assertOk()
            ->assertJson([
                'updated' => true,
                'email' => 'correct@example.com',
            ]);

        $this->assertDatabaseHas('user_profiles', [
            'id' => $user->id,
            'email' => 'correct@example.com',
        ]);
        $this->assertDatabaseMissing('password_reset_tokens', [
            'email' => 'wrong@example.com',
        ]);
        $this->assertDatabaseHas('password_reset_tokens', [
            'email' => 'correct@example.com',
        ]);

        Mail::assertSent(PasswordSetupLink::class, fn (PasswordSetupLink $mail): bool => $mail->hasTo('correct@example.com'));
    }

    public function test_pending_registration_email_correction_requires_same_session(): void
    {
        $response = $this->postJson(route('register.email'), [
            'email' => 'correct@example.com',
        ]);

        $response->assertForbidden();
    }

    public function test_password_setup_sets_password_and_clears_pending_state(): void
    {
        $user = User::factory()->create([
            'name' => 'setup-account',
            'password_setup_required' => true,
        ]);
        UserProfile::factory()->create([
            'id' => $user->id,
            'email' => 'setup-account@example.com',
        ]);

        DB::table('password_reset_tokens')->insert([
            'email' => 'setup-account@example.com',
            'token' => Hash::make('valid-token'),
            'created_at' => now(),
        ]);

        $response = $this->post(route('register.password.complete'), [
            'email' => 'setup-account@example.com',
            'token' => 'valid-token',
            'password' => 'new-password-123',
            'password_confirmation' => 'new-password-123',
        ]);

        $response
            ->assertRedirect(route('login'))
            ->assertSessionHas('success', 'Senha definida com sucesso. Faça login para continuar.');

        $user->refresh();

        $this->assertFalse($user->password_setup_required);
        $this->assertNotNull($user->password_changed_at);
        $this->assertTrue(Hash::check('new-password-123', $user->password));
        $this->assertDatabaseMissing('password_reset_tokens', [
            'email' => 'setup-account@example.com',
        ]);
    }
}
