<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\RegisterRequest;
use App\Models\User;
use App\Models\UserProfile;
use App\Services\PasswordSetupLinkService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class RegisterController extends Controller
{
    public function __construct(
        private readonly PasswordSetupLinkService $passwordSetupLinks,
    ) {}

    public function create(): Response
    {
        return Inertia::render('Auth/Register', [
            'registrationEmail' => session('registration_email') ?? session('pending_registration_email'),
            'registeredAccountName' => session('registered_account_name') ?? session('pending_registration_account_name'),
            'canCorrectRegistrationEmail' => (bool) session('pending_registration_user_id'),
        ]);
    }

    public function checkAccountName(Request $request): JsonResponse
    {
        $validated = $request->validate(['name' => ['required', 'string', 'max:255']]);
        $user = User::query()->where('name', $validated['name'])->first();

        if ($user?->password_setup_required) {
            return response()->json([
                'available' => false,
                'pending' => true,
                'message' => 'Esta conta já foi iniciada. Reenvie o link de definição de senha para continuar.',
            ], 409);
        }

        if ($user) {
            throw ValidationException::withMessages([
                'name' => 'Este nome da conta já está em uso.',
            ]);
        }

        return response()->json([
            'available' => true,
            'name' => $validated['name'],
        ]);
    }

    public function store(RegisterRequest $request): RedirectResponse
    {
        $existingUser = User::query()
            ->with('userProfile')
            ->where('name', $request->name)
            ->first();

        if ($existingUser?->password_setup_required && $existingUser->userProfile?->email === $request->email) {
            $this->passwordSetupLinks->send($existingUser);
            $request->session()->put([
                'pending_registration_user_id' => $existingUser->id,
                'pending_registration_email' => $request->email,
                'pending_registration_account_name' => $request->name,
            ]);

            return redirect()->route('register')
                ->with('registration_email', $request->email)
                ->with('registered_account_name', $request->name)
                ->with('success', 'Reenviamos o link para definir sua senha.');
        }

        if ($existingUser) {
            throw ValidationException::withMessages([
                'name' => 'Este nome da conta já está em uso.',
            ]);
        }

        if (UserProfile::query()->where('email', $request->email)->exists()) {
            throw ValidationException::withMessages([
                'email' => 'Este email já está em uso.',
            ]);
        }

        $user = DB::transaction(function () use ($request) {
            $user = User::create([
                'name' => $request->name,
                'password' => Hash::make(str()->random(64)),
                'password_setup_required' => true,
            ]);

            $profile = new UserProfile([
                'display_name' => $request->display_name,
                'email' => $request->email,
            ]);
            $profile->id = $user->id;
            $profile->save();

            return $user->load('userProfile');
        });

        $this->passwordSetupLinks->send($user);
        $request->session()->put([
            'pending_registration_user_id' => $user->id,
            'pending_registration_email' => $request->email,
            'pending_registration_account_name' => $request->name,
        ]);

        return redirect()->route('register')
            ->with('registration_email', $request->email)
            ->with('registered_account_name', $request->name)
            ->with('success', 'Enviamos um link para definir sua senha.');
    }

    public function correctRegistrationEmail(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'string', 'email', 'max:255', 'unique:user_profiles,email'],
        ]);

        $userId = $request->session()->get('pending_registration_user_id');
        $user = $userId
            ? User::query()->with('userProfile')->find($userId)
            : null;

        if (! $user?->password_setup_required) {
            abort(403);
        }

        DB::transaction(function () use ($user, $validated): void {
            DB::table('password_reset_tokens')->where('email', $user->userProfile->email)->delete();

            $user->userProfile()->update([
                'email' => $validated['email'],
            ]);

            $user->load('userProfile');
        });

        $this->passwordSetupLinks->send($user);

        $request->session()->put([
            'pending_registration_user_id' => $user->id,
            'pending_registration_email' => $validated['email'],
            'pending_registration_account_name' => $user->name,
        ]);

        return response()->json([
            'updated' => true,
            'email' => $validated['email'],
            'message' => 'Atualizamos o email e enviamos um novo link para definir sua senha.',
        ]);
    }

    public function resendSetupLink(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255'],
        ]);

        $user = User::query()
            ->with('userProfile')
            ->where('name', $validated['name'])
            ->first();

        if ($user?->password_setup_required && $user->userProfile?->email === $validated['email']) {
            $this->passwordSetupLinks->send($user);
        }

        return response()->json([
            'sent' => true,
            'message' => 'Se os dados estiverem corretos, enviaremos um novo link para definir sua senha.',
        ]);
    }

    public function setupPassword(string $token, Request $request): Response
    {
        $email = $request->query('email');
        $record = $email ? $this->validTokenRecord($email, $token) : null;

        return Inertia::render('Auth/SetupPassword', [
            'email' => $record ? $email : null,
            'token' => $record ? $token : null,
            'expired' => ! $record,
        ]);
    }

    public function completePasswordSetup(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'string', 'email'],
            'token' => ['required', 'string'],
            'password' => ['required', 'string', 'confirmed', Password::defaults()],
        ]);

        $record = $this->validTokenRecord($validated['email'], $validated['token']);

        if (! $record) {
            throw ValidationException::withMessages([
                'token' => 'Este link expirou. Solicite um novo link de definição de senha.',
            ]);
        }

        $user = User::query()
            ->whereHas('userProfile', fn ($query) => $query->where('email', $validated['email']))
            ->firstOrFail();

        $user->update([
            'password' => $validated['password'],
            'password_setup_required' => false,
            'password_changed_at' => now(),
        ]);

        DB::table('password_reset_tokens')->where('email', $validated['email'])->delete();

        return redirect()->route('login')
            ->with('success', 'Senha definida com sucesso. Faça login para continuar.');
    }

    private function validTokenRecord(string $email, string $token): ?object
    {
        $record = DB::table('password_reset_tokens')->where('email', $email)->first();

        if (! $record || ! Hash::check($token, $record->token)) {
            return null;
        }

        $expiresAt = Carbon::parse($record->created_at)
            ->addMinutes(config('auth.passwords.users.expire'));

        return $expiresAt->isFuture() ? $record : null;
    }
}
