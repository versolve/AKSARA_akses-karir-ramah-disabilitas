<?php

namespace App\Notifications;

use App\Models\Application;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class ApplicationStatusChanged extends Notification
{
    use Queueable;

    public function __construct(
        public Application $application,
        public string $newStatus,
        public ?string $notes = null,
        public ?string $emailNote = null,
        public bool $sendEmail = true
    ) {}

    public function via(object $notifiable): array
    {
        $channels = ['database'];
        if ($this->sendEmail && \App\Models\EmailAutomation::isActive('application_status')) {
            $channels[] = 'mail';
        }
        return $channels;
    }

    public function toMail(object $notifiable): MailMessage
    {
        $companyName = $this->application->vacancy?->companyProfile?->company_name ?? 'Perusahaan';
        $vacancyTitle = $this->application->vacancy?->title ?? 'Posisi Pekerjaan';

        $statusLabels = [
            'submitted' => 'Terkirim',
            'reviewed' => 'Sedang Ditinjau',
            'under_review' => 'Sedang Ditinjau',
            'interview' => 'Tahap Wawancara',
            'accepted' => 'Diterima Bekerja',
            'rejected' => 'Belum Sesuai',
        ];

        $statusText = $statusLabels[$this->newStatus] ?? ucfirst($this->newStatus);

        $subject = \App\Models\EmailAutomation::getSubject('application_status', [
            'user_name' => $notifiable->name ?? 'Pelamar',
            'job_title' => $vacancyTitle,
            'company_name' => $companyName,
            'status_text' => $statusText,
            'app_name' => config('app.name', 'Profabel'),
        ], "Pembaruan Status Lamaran: {$vacancyTitle} di {$companyName}");

        \App\Models\EmailLog::log($notifiable->email, $subject, 'application_status', $notifiable->name ?? null);

        return (new MailMessage)
            ->subject($subject)
            ->view('emails.application-status', [
                'user' => $notifiable,
                'application' => $this->application,
                'vacancyTitle' => $vacancyTitle,
                'companyName' => $companyName,
                'statusText' => $statusText,
                'statusKey' => $this->newStatus,
                'notes' => $this->notes,
                'emailNote' => $this->emailNote,
                'actionUrl' => url('/app/applications'),
            ]);
    }

    public function toArray(object $notifiable): array
    {
        $companyProfile = $this->application->vacancy?->companyProfile;
        $companyName = $companyProfile?->company_name ?? 'Perusahaan';
        $companyLogo = $companyProfile?->logo_url;
        $vacancyTitle = $this->application->vacancy?->title ?? 'Posisi Pekerjaan';

        return [
            'application_id' => $this->application->id,
            'vacancy_title' => $vacancyTitle,
            'company_name' => $companyName,
            'company_logo' => $companyLogo,
            'status' => $this->newStatus,
            'notes' => $this->notes,
            'link' => '/app/applications',
            'created_at' => now()->toIso8601String(),
        ];
    }
}
