<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;
use Inertia\Inertia;
use Inertia\Response;

class NotificationController extends Controller
{
    public function index(Request $request): Response
    {
        $status = $request->string('status')->toString();
        $type = $request->string('type')->toString();
        $typeFilters = $this->typeFilters($request->user()->is_admin);
        $allowedTypes = array_column($typeFilters, 'value');

        if (! in_array($status, ['all', 'unread', 'read'], true)) {
            $status = 'all';
        }

        if (! in_array($type, $allowedTypes, true)) {
            $type = 'all';
        }

        $baseQuery = $this->visibleNotifications($request->user());
        $filteredQuery = (clone $baseQuery)
            ->when($status === 'unread', fn ($query) => $query->whereNull('read_at'))
            ->when($status === 'read', fn ($query) => $query->whereNotNull('read_at'))
            ->when($type !== 'all', fn ($query) => $this->applyTypeFilter($query, $type));

        $notifications = (clone $filteredQuery)
            ->latest()
            ->paginate(15)
            ->withQueryString();

        $counts = $this->aggregateCounts($baseQuery, $request->user()->is_admin);

        return Inertia::render('Notifications/Index', [
            'notifications' => $notifications->through(fn ($n) => $this->format($n)),
            'summary' => [
                'total' => $counts['total'],
                'filtered' => $filteredQuery->count(),
                'unread' => $counts['unread'],
                'read' => $counts['read'],
                'metrics' => $this->summaryMetrics($counts, $request->user()->is_admin),
            ],
            'typeFilters' => $typeFilters,
            'filters' => [
                'status' => $status,
                'type' => $type,
            ],
        ]);
    }

    public function dropdown(): array
    {
        $notifications = $this->visibleNotifications(Auth::user())
            ->latest()
            ->take(5)
            ->get()
            ->map(fn ($n) => $this->format($n));

        return [
            'notifications' => $notifications,
            'unread_count' => $this->unreadCount(),
        ];
    }

    public function markAsRead(string $id): RedirectResponse|JsonResponse
    {
        $notification = $this->visibleNotifications(Auth::user())->findOrFail($id);

        if ($notification->read_at === null) {
            $notification->markAsRead();
            Cache::forget("unread_count:{$notification->notifiable_id}");
        }

        if (request()->expectsJson()) {
            return response()->json(['read' => true]);
        }

        return redirect()->back();
    }

    public function markAllAsRead(): RedirectResponse
    {
        $user = Auth::user();

        $this->visibleNotifications($user)
            ->whereNull('read_at')
            ->get()
            ->markAsRead();

        Cache::forget("unread_count:{$user->id}");

        return redirect()->back();
    }

    public function unreadCount(): int
    {
        return $this->visibleNotifications(Auth::user())->whereNull('read_at')->count();
    }

    private function format($notification): array
    {
        return [
            'id' => $notification->id,
            'type' => class_basename($notification->type),
            'data' => $notification->data,
            'read_at' => $notification->read_at?->toISOString(),
            'created_at' => $notification->created_at->toISOString(),
        ];
    }

    private function applyTypeFilter($query, string $type)
    {
        return match ($type) {
            'users' => $query->where('type', 'like', '%NewUserRegistered'),
            'exports' => $query->where(function ($query): void {
                $query->where('type', 'like', '%UserExportCompleted')
                    ->orWhere('type', 'like', '%UserExportFailed');
            }),
            'imports' => $query->where(function ($query): void {
                $query->where('type', 'like', '%UserImportCompleted')
                    ->orWhere('type', 'like', '%UserImportFailed');
            }),
            'failed' => $query->where(function ($query): void {
                $query->where('type', 'like', '%UserExportFailed')
                    ->orWhere('type', 'like', '%UserImportFailed');
            }),
            default => $query,
        };
    }

    private function visibleNotifications($user)
    {
        return $user->notifications()
            ->when(! $user->is_admin, fn ($query) => $this->excludePrivilegedTypes($query));
    }

    private function excludePrivilegedTypes($query)
    {
        return $query
            ->where('type', 'not like', '%NewUserRegistered')
            ->where('type', 'not like', '%UserExportCompleted')
            ->where('type', 'not like', '%UserExportFailed')
            ->where('type', 'not like', '%UserImportCompleted')
            ->where('type', 'not like', '%UserImportFailed');
    }

    private function typeFilters(bool $isAdmin): array
    {
        $filters = [
            ['label' => 'Todos os tipos', 'value' => 'all'],
        ];

        if ($isAdmin) {
            $filters = [
                ...$filters,
                ['label' => 'Usuários', 'value' => 'users'],
                ['label' => 'Exportações', 'value' => 'exports'],
                ['label' => 'Importações', 'value' => 'imports'],
                ['label' => 'Falhas', 'value' => 'failed'],
            ];
        }

        return $filters;
    }

    private function aggregateCounts($baseQuery, bool $isAdmin): array
    {
        $row = (clone $baseQuery)
            ->selectRaw("
                COUNT(*) as total,
                SUM(CASE WHEN read_at IS NULL THEN 1 ELSE 0 END) as unread,
                SUM(CASE WHEN read_at IS NOT NULL THEN 1 ELSE 0 END) as read,
                SUM(CASE WHEN type LIKE '%UserExportCompleted' OR type LIKE '%UserExportFailed' THEN 1 ELSE 0 END) as exports,
                SUM(CASE WHEN type LIKE '%UserImportCompleted' OR type LIKE '%UserImportFailed' THEN 1 ELSE 0 END) as imports,
                SUM(CASE WHEN type LIKE '%NewUserRegistered' THEN 1 ELSE 0 END) as users
            ")
            ->first();

        return [
            'total' => (int) ($row->total ?? 0),
            'unread' => (int) ($row->unread ?? 0),
            'read' => (int) ($row->read ?? 0),
            'exports' => (int) ($row->exports ?? 0),
            'imports' => (int) ($row->imports ?? 0),
            'users' => (int) ($row->users ?? 0),
        ];
    }

    private function summaryMetrics(array $counts, bool $isAdmin): array
    {
        $metrics = [
            ['label' => 'Total', 'value' => $counts['total'], 'tone' => 'primary'],
            [
                'label' => 'Não lidas',
                'value' => $counts['unread'],
                'tone' => $counts['unread'] > 0 ? 'danger' : 'neutral',
            ],
        ];

        if ($isAdmin) {
            $metrics[] = ['label' => 'Exportações', 'value' => $counts['exports'], 'tone' => 'success'];
            $metrics[] = ['label' => 'Importações', 'value' => $counts['imports'], 'tone' => 'primary'];
            $metrics[] = ['label' => 'Usuários', 'value' => $counts['users'], 'tone' => 'neutral'];
        }

        return $metrics;
    }
}
