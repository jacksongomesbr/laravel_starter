<?php

namespace Tests\Feature;

use App\Http\Controllers\NotificationController;
use App\Models\User;
use App\Notifications\NewUserRegistered;
use App\Notifications\UserExportCompleted;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Tests\TestCase;

class NotificationRoutesTest extends TestCase
{
    use RefreshDatabase;

    public function test_non_admin_cannot_view_or_filter_privileged_notification_types(): void
    {
        $user = User::factory()->create(['is_admin' => false]);

        $this->createNotification($user, 'App\\Notifications\\SystemNotice', 'Aviso pessoal');
        $this->createNotification($user, NewUserRegistered::class, 'Usuário privilegiado');
        $this->createNotification($user, UserExportCompleted::class, 'Exportação privilegiada');

        $response = $this->actingAs($user)->get(route('notifications.index', [
            'type' => 'users',
        ]));

        $response->assertOk();

        $this->assertSame('all', $response->inertiaProps('filters.type'));
        $this->assertSame([
            ['label' => 'Todos os tipos', 'value' => 'all'],
        ], $response->inertiaProps('typeFilters'));
        $this->assertSame(1, $response->inertiaProps('summary.total'));
        $this->assertSame(1, $response->inertiaProps('summary.filtered'));
        $this->assertSame('Aviso pessoal', $response->inertiaProps('notifications.data.0.data.title'));
        $this->assertNull($response->inertiaProps('notifications.data.1'));
    }

    public function test_admin_can_view_privileged_notification_type_filters(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        DB::table('notifications')->delete();

        $this->createNotification($admin, NewUserRegistered::class, 'Usuário privilegiado');
        $this->createNotification($admin, UserExportCompleted::class, 'Exportação privilegiada');

        $response = $this->actingAs($admin)->get(route('notifications.index', [
            'type' => 'users',
        ]));

        $response->assertOk();

        $this->assertSame('users', $response->inertiaProps('filters.type'));
        $this->assertContains(
            ['label' => 'Usuários', 'value' => 'users'],
            $response->inertiaProps('typeFilters')
        );
        $this->assertSame(2, $response->inertiaProps('summary.total'));
        $this->assertSame(1, $response->inertiaProps('summary.filtered'));
    }

    public function test_non_admin_unread_count_excludes_privileged_notifications(): void
    {
        $user = User::factory()->create(['is_admin' => false]);

        $this->createNotification($user, 'App\\Notifications\\SystemNotice', 'Aviso pessoal');
        $this->createNotification($user, NewUserRegistered::class, 'Usuário privilegiado');

        $this->actingAs($user);

        $this->assertSame(1, app(NotificationController::class)->unreadCount());
    }

    public function test_notification_summary_aggregate_counts_are_accurate(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        DB::table('notifications')->delete();

        $this->createNotification($admin, NewUserRegistered::class, 'Novo usuário 1');
        $this->createNotification($admin, NewUserRegistered::class, 'Novo usuário 2');
        $this->createNotification($admin, UserExportCompleted::class, 'Exportação');
        $this->createNotification($admin, 'App\\Notifications\\UserImportCompleted', 'Importação');
        $this->createNotification($admin, 'App\\Notifications\\UserImportFailed', 'Falha');

        DB::table('notifications')
            ->where('type', NewUserRegistered::class)
            ->orderBy('created_at')
            ->limit(1)
            ->update(['read_at' => now()]);

        $response = $this->actingAs($admin)->get(route('notifications.index'));

        $response->assertOk();

        $summary = $response->inertiaProps('summary');

        $this->assertSame(5, $summary['total']);
        $this->assertSame(4, $summary['unread']);
        $this->assertSame(1, $summary['read']);

        $metrics = collect($summary['metrics'])->keyBy('label');

        $this->assertSame(5, $metrics['Total']['value']);
        $this->assertSame(4, $metrics['Não lidas']['value']);
        $this->assertSame('danger', $metrics['Não lidas']['tone']);
        $this->assertSame(1, $metrics['Exportações']['value']);
        $this->assertSame(2, $metrics['Importações']['value']);
        $this->assertSame(2, $metrics['Usuários']['value']);
    }

    private function createNotification(User $user, string $type, string $title): void
    {
        DB::table('notifications')->insert([
            'id' => (string) Str::uuid(),
            'type' => $type,
            'notifiable_type' => User::class,
            'notifiable_id' => $user->id,
            'data' => json_encode([
                'title' => $title,
                'body' => '<p>'.$title.'</p>',
                'icon' => 'bell',
            ]),
            'read_at' => null,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }
}
