<?php

namespace Tests\Feature;

use App\Jobs\FinalizeUserExport;
use App\Mail\UserExportReady;
use App\Models\User;
use App\Models\UserExport;
use App\Models\UserProfile;
use App\Notifications\UserExportCompleted;
use App\Notifications\UserExportFailed;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class UserExportTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_request_users_csv_export_by_email(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        UserProfile::factory()->create([
            'id' => $admin->id,
            'email' => 'admin@example.com',
        ]);

        User::factory()
            ->count(2)
            ->create()
            ->each(fn (User $user) => UserProfile::factory()->create(['id' => $user->id]));

        Mail::fake();
        Notification::fake();
        Storage::fake('local');

        $response = $this->actingAs($admin)
            ->post(route('users.exports.store'));

        $response->assertRedirect();
        $response->assertSessionHas('success');

        $export = UserExport::query()->firstOrFail();

        $this->assertSame($admin->id, $export->user_id);
        $this->assertSame('completed', $export->status);
        $this->assertSame(3, $export->row_count);
        $this->assertNotNull($export->batch_id);
        $this->assertNotNull($export->file_size);
        $this->assertNotNull($export->expires_at);

        Storage::disk('local')->assertExists($export->file_path);
        Mail::assertSent(
            UserExportReady::class,
            fn (UserExportReady $mail) => $mail->hasTo('admin@example.com')
                && $mail->attachments() === []
        );
        Notification::assertSentTo($admin, UserExportCompleted::class);
    }

    public function test_users_csv_export_is_utf8_with_spreadsheet_bom(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        UserProfile::factory()->create([
            'id' => $admin->id,
            'email' => 'admin@example.com',
            'display_name' => 'Administração',
        ]);

        $user = User::factory()->create([
            'name' => 'joao-ação',
            'is_admin' => false,
            'is_active' => false,
            'password_setup_required' => true,
            'password_changed_at' => Carbon::parse('2026-05-20 15:00:00', 'UTC'),
            'created_at' => Carbon::parse('2026-05-18 10:00:00', 'UTC'),
            'updated_at' => Carbon::parse('2026-05-21 11:00:00', 'UTC'),
        ]);
        UserProfile::factory()->create([
            'id' => $user->id,
            'email' => 'joao@example.com',
            'display_name' => 'João Ação',
            'identification_document' => '12345678900',
            'phone_number' => '+55 11 99999-0000',
            'avatar_url' => 'https://example.com/avatar.png',
            'email_verified_at' => Carbon::parse('2026-05-19 12:00:00', 'UTC'),
            'phone_number_verified_at' => Carbon::parse('2026-05-19 13:00:00', 'UTC'),
            'created_at' => Carbon::parse('2026-05-18 10:05:00', 'UTC'),
            'updated_at' => Carbon::parse('2026-05-21 11:05:00', 'UTC'),
        ]);

        Mail::fake();
        Notification::fake();
        Storage::fake('local');

        $this->actingAs($admin)
            ->post(route('users.exports.store'))
            ->assertRedirect();

        $export = UserExport::query()->firstOrFail();
        $contents = Storage::disk('local')->get($export->file_path);

        $this->assertStringStartsWith("\xEF\xBB\xBF", $contents);
        $lines = array_values(array_filter(explode("\n", trim($contents))));
        $header = str_getcsv(substr($lines[0], 3));
        $rows = array_map(str_getcsv(...), array_slice($lines, 1));
        $row = collect($rows)->firstWhere(1, 'joao-ação');

        $this->assertSame([
            'ID',
            'Nome da conta',
            'Nome de exibição',
            'Email',
            'Documento de identificação',
            'Telefone',
            'URL do avatar',
            'Administrador',
            'Status da conta',
            'Setup de senha pendente',
            'Email verificado em',
            'Telefone verificado em',
            'Senha alterada em',
            'Criado em',
            'Atualizado em',
            'Perfil criado em',
            'Perfil atualizado em',
        ], $header);
        $this->assertStringContainsString('João Ação', $contents);
        $this->assertStringContainsString('não', $contents);
        $this->assertSame('joao-ação', $row[1]);
        $this->assertSame('João Ação', $row[2]);
        $this->assertSame('joao@example.com', $row[3]);
        $this->assertSame('12345678900', $row[4]);
        $this->assertSame('+55 11 99999-0000', $row[5]);
        $this->assertSame('https://example.com/avatar.png', $row[6]);
        $this->assertSame('não', $row[7]);
        $this->assertSame('inativa', $row[8]);
        $this->assertSame('sim', $row[9]);
        $this->assertSame('2026-05-19T12:00:00.000000Z', $row[10]);
        $this->assertSame('2026-05-19T13:00:00.000000Z', $row[11]);
        $this->assertSame('2026-05-20T15:00:00.000000Z', $row[12]);
        $this->assertSame('2026-05-18T10:00:00.000000Z', $row[13]);
        $this->assertSame('2026-05-21T11:00:00.000000Z', $row[14]);
        $this->assertSame('2026-05-18T10:05:00.000000Z', $row[15]);
        $this->assertSame('2026-05-21T11:05:00.000000Z', $row[16]);
        $this->assertTrue(mb_check_encoding($contents, 'UTF-8'));
    }

    public function test_admin_can_download_own_completed_users_csv_export(): void
    {
        Storage::fake('local');

        $admin = User::factory()->create(['is_admin' => true]);
        $path = 'user-exports/1/users-export-1.csv';
        Storage::disk('local')->put($path, "\xEF\xBB\xBFID,Nome\n1,João\n");

        $export = UserExport::query()->create([
            'user_id' => $admin->id,
            'status' => 'completed',
            'row_count' => 1,
            'file_disk' => 'local',
            'file_path' => $path,
            'file_size' => Storage::disk('local')->size($path),
            'completed_at' => now(),
            'expires_at' => now()->addDays(7),
        ]);

        $response = $this->actingAs($admin)
            ->get(route('users.exports.download', $export));

        $response->assertOk();
        $response->assertHeader('content-type', 'text/csv; charset=UTF-8');
        $this->assertStringContainsString('João', $response->streamedContent());
    }

    public function test_admin_cannot_download_another_admins_users_csv_export(): void
    {
        Storage::fake('local');

        $owner = User::factory()->create(['is_admin' => true]);
        $otherAdmin = User::factory()->create(['is_admin' => true]);
        $path = 'user-exports/1/users-export-1.csv';
        Storage::disk('local')->put($path, "ID\n1\n");

        $export = UserExport::query()->create([
            'user_id' => $owner->id,
            'status' => 'completed',
            'file_disk' => 'local',
            'file_path' => $path,
            'completed_at' => now(),
            'expires_at' => now()->addDays(7),
        ]);

        $this->actingAs($otherAdmin)
            ->get(route('users.exports.download', $export))
            ->assertNotFound();
    }

    public function test_expired_users_csv_export_cannot_be_downloaded(): void
    {
        Storage::fake('local');

        $admin = User::factory()->create(['is_admin' => true]);
        $path = 'user-exports/1/users-export-1.csv';
        Storage::disk('local')->put($path, "ID\n1\n");

        $export = UserExport::query()->create([
            'user_id' => $admin->id,
            'status' => 'completed',
            'file_disk' => 'local',
            'file_path' => $path,
            'completed_at' => now()->subDays(8),
            'expires_at' => now()->subDay(),
        ]);

        $this->actingAs($admin)
            ->get(route('users.exports.download', $export))
            ->assertStatus(410);
    }

    public function test_non_admin_cannot_request_users_csv_export(): void
    {
        $user = User::factory()->create(['is_admin' => false]);

        $response = $this->actingAs($user)
            ->post(route('users.exports.store'));

        $response->assertForbidden();
        $this->assertDatabaseCount('user_exports', 0);
    }

    public function test_completed_export_notification_uses_singular_row_copy(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $export = UserExport::query()->create([
            'user_id' => $admin->id,
            'status' => 'completed',
            'row_count' => 1,
        ]);

        $payload = (new UserExportCompleted($export))->toArray($admin);

        $this->assertStringContainsString('1 linha', $payload['body']);
        $this->assertStringNotContainsString('1 linhas', $payload['body']);
        $this->assertStringContainsString('download', $payload['body']);
    }

    public function test_export_fails_when_a_chunk_file_is_missing(): void
    {
        Storage::fake('local');
        Notification::fake();
        Mail::fake();

        $admin = User::factory()->create(['is_admin' => true]);
        UserProfile::factory()->create([
            'id' => $admin->id,
            'email' => 'admin@example.com',
        ]);

        $export = UserExport::query()->create([
            'user_id' => $admin->id,
            'status' => 'pending',
            'part_count' => 2,
        ]);

        // Only write chunk 1 — chunk 2 is missing
        Storage::disk('local')->put(
            "user-exports/{$export->id}/parts/1.csv",
            "1,user-one\n"
        );

        $job = new FinalizeUserExport($export->id);

        try {
            $job->handle();
            $this->fail('Expected RuntimeException for missing chunk.');
        } catch (\RuntimeException $e) {
            $job->failed($e);
        }

        $export->refresh();

        $this->assertSame('failed', $export->status);
        $this->assertStringContainsString('chunk 2', $export->error_message);

        Notification::assertSentTo($admin, UserExportFailed::class);
        Mail::assertNothingSent();
    }
}
