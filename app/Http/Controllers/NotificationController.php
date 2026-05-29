<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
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
        $notificationsQuery = (clone $baseQuery)
            ->when($status === 'unread', fn ($query) => $query->whereNull('read_at'))
            ->when($status === 'read', fn ($query) => $query->whereNotNull('read_at'))
            ->when($type !== 'all', fn ($query) => $this->applyTypeFilter($query, $type));

        $notifications = $this->visibleNotifications($request->user())
            ->when($status === 'unread', fn ($query) => $query->whereNull('read_at'))
            ->when($status === 'read', fn ($query) => $query->whereNotNull('read_at'))
            ->when($type !== 'all', fn ($query) => $this->applyTypeFilter($query, $type))
            ->latest()
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('Notifications/Index', [
            'notifications' => $notifications->through(fn ($n) => $this->format($n)),
            'summary' => [
                'total' => (clone $baseQuery)->count(),
                'filtered' => $notificationsQuery->count(),
                'unread' => (clone $baseQuery)->whereNull('read_at')->count(),
                'read' => (clone $baseQuery)->whereNotNull('read_at')->count(),
                'metrics' => $this->summaryMetrics($baseQuery, $request->user()->is_admin),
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
        }

        if (request()->expectsJson()) {
            return response()->json(['read' => true]);
        }

        return redirect()->back();
    }

    public function markAllAsRead(): RedirectResponse
    {
        $this->visibleNotifications(Auth::user())
            ->whereNull('read_at')
            ->get()
            ->markAsRead();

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

    private function summaryMetrics($baseQuery, bool $isAdmin): array
    {
        $metrics = [
            ['label' => 'Total', 'value' => (clone $baseQuery)->count(), 'tone' => 'primary'],
            [
                'label' => 'Não lidas',
                'value' => (clone $baseQuery)->whereNull('read_at')->count(),
                'tone' => (clone $baseQuery)->whereNull('read_at')->exists() ? 'danger' : 'neutral',
            ],
        ];

        if ($isAdmin) {
            $metrics[] = [
                'label' => 'Exportações',
                'value' => (clone $baseQuery)->where(function ($query): void {
                    $query->where('type', 'like', '%UserExportCompleted')
                        ->orWhere('type', 'like', '%UserExportFailed');
                })->count(),
                'tone' => 'success',
            ];
            $metrics[] = [
                'label' => 'Importações',
                'value' => (clone $baseQuery)->where(function ($query): void {
                    $query->where('type', 'like', '%UserImportCompleted')
                        ->orWhere('type', 'like', '%UserImportFailed');
                })->count(),
                'tone' => 'primary',
            ];
            $metrics[] = [
                'label' => 'Usuários',
                'value' => (clone $baseQuery)->where('type', 'like', '%NewUserRegistered')->count(),
                'tone' => 'neutral',
            ];
        }

        return $metrics;
    }
}
