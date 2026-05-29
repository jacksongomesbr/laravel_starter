<?php

namespace App\Mail;

use App\Models\UserExport;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class UserExportReady extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public UserExport $export,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Sua exportação CSV de usuários está pronta',
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'mail.user-export-ready',
        );
    }

    public function attachments(): array
    {
        return [];
    }
}
