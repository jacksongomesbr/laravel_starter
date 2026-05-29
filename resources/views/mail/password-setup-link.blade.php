<p>Olá, {{ $user->userProfile?->display_name ?? $user->name }}.</p>

<p>Recebemos seu cadastro. Use o link abaixo para definir sua senha e ativar o acesso:</p>

<p>
    <a href="{{ $setupUrl }}">Definir minha senha</a>
</p>

<p>Este link expira em {{ config('auth.passwords.users.expire') }} minutos. Se você não solicitou este cadastro, ignore este email.</p>
