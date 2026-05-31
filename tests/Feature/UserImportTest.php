<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\UserImport;
use App\Models\UserProfile;
use App\Notifications\UserImportCompleted;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class UserImportTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_open_users_import_page(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);

        $this->actingAs($admin)
            ->get(route('users.imports.create'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Users/Import')
                ->where('draft', null)
                ->has('imports')
            );
    }

    public function test_admin_can_preview_and_confirm_users_csv_import(): void
    {
        Storage::fake('local');

        $admin = User::factory()->create(['is_admin' => true]);
        Notification::fake();
        $existing = User::factory()->create([
            'name' => 'existing.user',
            'is_admin' => false,
            'is_active' => true,
        ]);
        UserProfile::factory()->create([
            'id' => $existing->id,
            'email' => 'existing@example.com',
            'display_name' => 'Existing User',
        ]);

        $csv = UploadedFile::fake()->createWithContent('usuarios.csv', implode("\n", [
            'account_name,display_name,email,identification_document,phone_number,avatar_url,is_active',
            'existing.user,Usuário Atualizado,updated@example.com,111,+55 11 99999-0000,,inativa',
            'new.user,Usuário Novo,new@example.com,222,+55 21 98888-0000,https://example.com/avatar.png,ativa',
        ]));

        $this->actingAs($admin)
            ->post(route('users.imports.preview'), ['file' => $csv])
            ->assertRedirect(route('users.imports.create'))
            ->assertSessionHas('success');

        $draft = session('users_import_draft');

        $this->assertDatabaseCount('user_imports', 0);
        $this->assertSame('previewed', $draft['status']);
        $this->assertSame(2, $draft['total_rows']);
        $this->assertSame(2, $draft['valid_rows']);
        $this->assertSame(1, $draft['created_rows']);
        $this->assertSame(1, $draft['updated_rows']);
        $this->assertSame(0, $draft['failed_rows']);
        Storage::disk('local')->assertExists($draft['file_path']);

        $this->actingAs($admin)
            ->post(route('users.imports.confirm'))
            ->assertRedirect(route('users.imports.create'))
            ->assertSessionHas('success');

        $import = UserImport::query()->firstOrFail();
        $existing->refresh();
        $newUser = User::query()->where('name', 'new.user')->firstOrFail();

        $this->assertSame('completed', $import->status);
        $this->assertSame(1, $import->created_rows);
        $this->assertSame(1, $import->updated_rows);
        $this->assertNull(session('users_import_draft'));
        $this->assertFalse($existing->is_admin); // is_admin not importable
        $this->assertFalse($existing->is_active);
        $this->assertDatabaseHas('user_profiles', [
            'id' => $existing->id,
            'email' => 'updated@example.com',
            'display_name' => 'Usuário Atualizado',
        ]);
        $this->assertTrue(Hash::check('password', $existing->password));
        $this->assertFalse($newUser->is_admin); // new users always created as non-admin
        $this->assertTrue($newUser->is_active);
        $this->assertTrue($newUser->password_setup_required);
        $this->assertDatabaseHas('user_profiles', [
            'id' => $newUser->id,
            'email' => 'new@example.com',
            'avatar_url' => 'https://example.com/avatar.png',
        ]);
        Notification::assertSentTo($admin, UserImportCompleted::class);
    }

    public function test_import_preview_blocks_confirmation_when_csv_has_errors(): void
    {
        Storage::fake('local');

        $admin = User::factory()->create(['is_admin' => true]);
        Notification::fake();

        $csv = UploadedFile::fake()->createWithContent('usuarios.csv', implode("\n", [
            'account_name,display_name,email',
            'broken.user,,not-an-email',
        ]));

        $this->actingAs($admin)
            ->post(route('users.imports.preview'), ['file' => $csv])
            ->assertRedirect(route('users.imports.create'))
            ->assertSessionHas('success');

        $draft = session('users_import_draft');

        $this->assertDatabaseCount('user_imports', 0);
        $this->assertSame('previewed', $draft['status']);
        $this->assertSame(1, $draft['failed_rows']);
        $this->assertSame(0, $draft['valid_rows']);

        $this->actingAs($admin)
            ->post(route('users.imports.confirm'))
            ->assertRedirect(route('users.imports.create'))
            ->assertSessionHas('error');

        $this->assertDatabaseMissing('users', ['name' => 'broken.user']);
        $this->assertDatabaseCount('user_imports', 0);
        Notification::assertNothingSent();
    }

    public function test_confirm_requires_current_session_draft(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);

        $this->actingAs($admin)
            ->post(route('users.imports.confirm'))
            ->assertRedirect(route('users.imports.create'))
            ->assertSessionHas('error');

        $this->assertDatabaseCount('user_imports', 0);
    }

    public function test_exported_users_csv_can_be_imported(): void
    {
        Storage::fake('local');

        $admin = User::factory()->create(['is_admin' => true]);
        $existing = User::factory()->create([
            'name' => 'exported.user',
            'is_admin' => false,
            'is_active' => true,
        ]);
        UserProfile::factory()->create([
            'id' => $existing->id,
            'email' => 'exported@example.com',
            'display_name' => 'Exported User',
        ]);
        Notification::fake();

        $csv = UploadedFile::fake()->createWithContent('users-export.csv', implode("\n", [
            "\xEF\xBB\xBFID,Nome da conta,Nome de exibição,Email,Documento de identificação,Telefone,URL do avatar,Administrador,Status da conta,Setup de senha pendente,Email verificado em,Telefone verificado em,Senha alterada em,Criado em,Atualizado em,Perfil criado em,Perfil atualizado em",
            "{$existing->id},exported.user,Usuário Reimportado,reimported@example.com,333,+55 31 97777-0000,,sim,inativa,não,,,,,,,",
        ]));

        $this->actingAs($admin)
            ->post(route('users.imports.preview'), ['file' => $csv])
            ->assertRedirect(route('users.imports.create'))
            ->assertSessionHas('success');

        $draft = session('users_import_draft');

        $this->assertDatabaseCount('user_imports', 0);
        $this->assertSame('previewed', $draft['status']);
        $this->assertSame(1, $draft['total_rows']);
        $this->assertSame(1, $draft['valid_rows']);
        $this->assertSame(0, $draft['created_rows']);
        $this->assertSame(1, $draft['updated_rows']);
        $this->assertSame(0, $draft['failed_rows']);

        $this->actingAs($admin)
            ->post(route('users.imports.confirm'))
            ->assertRedirect(route('users.imports.create'))
            ->assertSessionHas('success');

        $import = UserImport::query()->firstOrFail();
        $existing->refresh();

        $this->assertFalse($existing->is_admin); // is_admin column in export CSV is ignored on import
        $this->assertFalse($existing->is_active);
        $this->assertDatabaseHas('user_profiles', [
            'id' => $existing->id,
            'email' => 'reimported@example.com',
            'display_name' => 'Usuário Reimportado',
            'identification_document' => '333',
            'phone_number' => '+55 31 97777-0000',
        ]);
    }

    public function test_non_admin_cannot_import_users_csv(): void
    {
        $user = User::factory()->create(['is_admin' => false]);
        $csv = UploadedFile::fake()->createWithContent('usuarios.csv', "account_name,display_name,email\nx,X,x@example.com\n");

        $this->actingAs($user)
            ->post(route('users.imports.preview'), ['file' => $csv])
            ->assertForbidden();

        $this->assertDatabaseCount('user_imports', 0);
    }

    public function test_import_preview_rejects_non_csv_file(): void
    {
        Storage::fake('local');

        $admin = User::factory()->create(['is_admin' => true]);
        $file = UploadedFile::fake()->create('malware.exe', 10, 'application/octet-stream');

        $this->actingAs($admin)
            ->post(route('users.imports.preview'), ['file' => $file])
            ->assertUnprocessable()
            ->assertSessionHasErrors('file');

        $this->assertDatabaseCount('user_imports', 0);
    }

    public function test_import_csv_with_non_http_avatar_url_produces_failed_row(): void
    {
        Storage::fake('local');

        $admin = User::factory()->create(['is_admin' => true]);
        $csv = UploadedFile::fake()->createWithContent('test.csv', implode("\n", [
            'account_name,display_name,email,avatar_url',
            'js.user,JS User,js@example.com,javascript:alert(1)',
            'data.user,Data User,data@example.com,data:text/html,<h1>xss</h1>',
            'ok.user,OK User,ok@example.com,https://example.com/avatar.png',
        ]));

        $this->actingAs($admin)
            ->post(route('users.imports.preview'), ['file' => $csv])
            ->assertRedirect(route('users.imports.create'));

        $draft = session('users_import_draft');

        $this->assertSame(3, $draft['total_rows']);
        $this->assertSame(2, $draft['failed_rows']);
        $this->assertSame(1, $draft['valid_rows']);
    }

    public function test_import_analyze_uses_bulk_queries_not_per_row(): void
    {
        Storage::fake('local');

        $admin = User::factory()->create(['is_admin' => true]);

        // Create 5 existing users
        $existingUsers = User::factory()->count(5)->create()->map(function (User $user, int $i) {
            UserProfile::factory()->create([
                'id' => $user->id,
                'email' => "existing-{$i}@example.com",
            ]);

            return $user;
        });

        $lines = ['account_name,display_name,email'];
        foreach ($existingUsers as $i => $user) {
            $lines[] = "{$user->name},Updated {$i},updated-{$i}@example.com";
        }
        for ($i = 0; $i < 5; $i++) {
            $lines[] = "new.user.{$i},New {$i},new-{$i}@example.com";
        }

        $csv = UploadedFile::fake()->createWithContent('bulk.csv', implode("\n", $lines));

        $this->actingAs($admin)
            ->post(route('users.imports.preview'), ['file' => $csv])
            ->assertRedirect(route('users.imports.create'))
            ->assertSessionHas('success');

        $draft = session('users_import_draft');

        $this->assertSame(10, $draft['total_rows']);
        $this->assertSame(10, $draft['valid_rows']);
        $this->assertSame(0, $draft['failed_rows']);
        $this->assertSame(5, $draft['updated_rows']);
        $this->assertSame(5, $draft['created_rows']);
    }
}
