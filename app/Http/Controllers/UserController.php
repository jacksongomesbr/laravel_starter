<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreUserRequest;
use App\Http\Requests\UpdateUserRequest;
use App\Models\User;
use App\Models\UserProfile;
use App\Services\PasswordSetupLinkService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class UserController extends Controller
{
    public function __construct(
        private readonly PasswordSetupLinkService $passwordSetupLinks,
    ) {}

    public function index(): Response
    {
        $users = User::query()
            ->with('userProfile')
            ->when(request('search'), function ($query, $search): void {
                $query->where('name', 'like', "%{$search}%")
                    ->orWhereHas('userProfile', function ($q) use ($search): void {
                        $q->where('email', 'like', "%{$search}%");
                    });
            })
            ->latest()
            ->paginate(10)
            ->withQueryString();

        return Inertia::render('Users/Index', [
            'users' => $users,
            'filters' => request()->only('search'),
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('Users/Create');
    }

    public function store(StoreUserRequest $request): RedirectResponse
    {
        $generated = $request->boolean('generate_password');

        $password = $generated
            ? Str::random(16)
            : $request->password;

        $user = DB::transaction(function () use ($request, $password) {
            $user = User::create([
                'name' => $request->name,
                'password' => Hash::make($password),
                'is_admin' => $request->boolean('is_admin'),
                'is_active' => true,
            ]);

            $profile = new UserProfile([
                'display_name' => $request->display_name,
                'email' => $request->email,
                'identification_document' => $request->identification_document,
                'phone_number' => $request->phone_number,
                'avatar_url' => $request->avatar_url,
            ]);
            $profile->id = $user->id;
            $profile->save();

            return $user;
        });

        $redirect = redirect()->route('users.show', $user)
            ->with('success', 'Usuário criado.');

        if ($generated) {
            $redirect->with('generated_password', $password);
        }

        return $redirect;
    }

    public function show(User $user): Response
    {
        $user->load('userProfile');

        return Inertia::render('Users/Show', [
            'user' => $this->formatUser($user),
            'generated_password' => session('generated_password'),
        ]);
    }

    public function edit(User $user): Response
    {
        $user->load('userProfile');

        return Inertia::render('Users/Edit', [
            'user' => $this->formatUser($user),
            'generated_password' => session('generated_password'),
        ]);
    }

    public function update(UpdateUserRequest $request, User $user): RedirectResponse
    {
        DB::transaction(function () use ($request, $user) {
            $user->update([
                'name' => $request->name,
                'is_admin' => $request->boolean('is_admin'),
            ]);

            if ($request->filled('password')) {
                $user->update([
                    'password' => Hash::make($request->password),
                    'password_setup_required' => false,
                    'password_changed_at' => now(),
                ]);
            }

            $user->userProfile()->updateOrCreate(
                ['id' => $user->id],
                [
                    'display_name' => $request->display_name,
                    'email' => $request->email,
                    'identification_document' => $request->identification_document,
                    'phone_number' => $request->phone_number,
                    'avatar_url' => $request->avatar_url,
                ]
            );
        });

        return redirect()->route('users.edit', $user)
            ->with('success', 'Usuário atualizado.');
    }

    public function updateStatus(User $user): RedirectResponse
    {
        if ($user->is(auth()->user())) {
            return redirect()->route('users.show', $user)
                ->with('error', 'Você não pode desativar a própria conta.');
        }

        if ($user->is_admin && $user->is_active && User::query()->where('is_admin', true)->where('is_active', true)->count() <= 1) {
            return redirect()->route('users.show', $user)
                ->with('error', 'Não é possível desativar o único administrador ativo do sistema.');
        }

        $user->update([
            'is_active' => ! $user->is_active,
        ]);

        return redirect()->route('users.show', $user)
            ->with('success', $user->is_active ? 'Usuário ativado.' : 'Usuário desativado.');
    }

    public function sendPasswordSetupLink(User $user): RedirectResponse
    {
        $user->load('userProfile');

        if (! $user->password_setup_required || ! $user->userProfile?->email) {
            return redirect()->route('users.show', $user)
                ->with('error', 'Este usuário não possui configuração de senha pendente.');
        }

        $this->passwordSetupLinks->send($user);

        return redirect()->route('users.show', $user)
            ->with('success', 'Link de definição de senha reenviado.');
    }

    public function destroy(User $user): RedirectResponse
    {
        if ($user->is(auth()->user())) {
            return redirect()->route('users.show', $user)
                ->with('error', 'Você não pode excluir a própria conta.');
        }

        if ($user->is_admin && User::query()->where('is_admin', true)->count() <= 1) {
            return redirect()->route('users.show', $user)
                ->with('error', 'Não é possível excluir o único administrador do sistema.');
        }

        $user->delete();

        return redirect()->route('users.index')
            ->with('success', 'Usuário excluído.');
    }

    private function formatUser(User $user): array
    {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'is_admin' => $user->is_admin,
            'is_active' => $user->is_active,
            'password_setup_required' => $user->password_setup_required,
            'password_changed_at' => $user->password_changed_at,
            'created_at' => $user->created_at,
            'updated_at' => $user->updated_at,
            'profile' => $user->userProfile ? [
                'display_name' => $user->userProfile->display_name,
                'email' => $user->userProfile->email,
                'identification_document' => $user->userProfile->identification_document,
                'phone_number' => $user->userProfile->phone_number,
                'avatar_url' => $user->userProfile->avatar_url,
            ] : null,
        ];
    }
}
