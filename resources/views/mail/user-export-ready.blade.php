<p>Sua exportação CSV de usuários está pronta.</p>

<p>
    Linhas exportadas: {{ $export->row_count }}<br>
    Solicitada em: {{ $export->created_at->toDateTimeString() }}<br>
    Concluída em: {{ $export->completed_at?->toDateTimeString() }}<br>
    Disponível até: {{ $export->expires_at?->toDateTimeString() }}
</p>

<p>
    Baixe o arquivo CSV pelo link abaixo. Você precisa estar autenticado para acessar a exportação.
</p>

<p>
    <a href="{{ route('users.exports.download', $export) }}">Baixar CSV</a>
</p>
