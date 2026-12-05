<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Address;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class CompanyCandidateMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public string $candidateName,
        public string $companyName,
        public string $vacancyTitle,
        public string $emailSubject,
        public string $messageBody,
        public ?string $companyReplyToEmail = null,
        public ?string $applicationUrl = null,
    ) {}

    public function envelope(): Envelope
    {
        $fromAddress = (string) config('mail.from.address', 'noreply@prosera.id');
        $fromName = "{$this->companyName} via Prosera";

        $replyTo = [];
        if ($this->companyReplyToEmail) {
            $replyTo[] = new Address($this->companyReplyToEmail, $this->companyName);
        }

        return new Envelope(
            from: new Address($fromAddress, $fromName),
            replyTo: $replyTo,
            subject: "[{$this->companyName}] {$this->emailSubject}",
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.company-candidate-email',
            with: [
                'candidateName' => $this->candidateName,
                'companyName' => $this->companyName,
                'vacancyTitle' => $this->vacancyTitle,
                'emailSubject' => $this->emailSubject,
                'messageBody' => $this->messageBody,
                'applicationUrl' => $this->applicationUrl ?? url('/app/applications'),
            ],
        );
    }
}
