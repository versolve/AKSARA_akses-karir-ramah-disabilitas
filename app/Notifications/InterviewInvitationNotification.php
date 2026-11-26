<?php

namespace App\Notifications;

use App\Models\Application;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class InterviewInvitationNotification extends Notification
{
    use Queueable;

    public function __construct(
        public Application $application,
        public ?string $interviewNotes = null,
        public ?string $emailNote = null,
        public bool $sendEmail = true
    ) {}

    public function via(object $notifiable): array
    {
        $channels = ['database'];
        if ($this->sendEmail && \App\Models\EmailAutomation::isActive('interview_invitation')) {
            $channels[] = 'mail';
        }
        return $channels;
    }

    public function toMail(object $notifiable): MailMessage
    {
        $vacancyTitle = $this->application->vacancy?->title ?? 'Posisi Pekerjaan';
        $companyName = $this->application->vacancy?->companyProfile?->company_name ?? 'Perusahaan';

        $subject = \App\Models\EmailAutomation::getSubject('interview_invitation', [
            'user_name' => $notifiable->name ?? 'Pelamar',
            'job_title' => $vacancyTitle,
            'company_name' => $companyName,
            'app_name' => config('app.name', 'Profabel'),
        ], "Undangan Wawancara Kerja: {$vacancyTitle} di {$companyName}");

        \App\Models\EmailLog::log($notifiable->email, $subject, 'interview_invitation', $notifiable->name ?? null);

        return (new MailMessage)
            ->subject($subject)
            ->view('emails.interview-invitation', [
                'user' => $notifiable,
                'application' => $this->application,
                'vacancyTitle' => $vacancyTitle,
                'companyName' => $companyName,
                'interviewNotes' => $this->interviewNotes,
                'emailNote' => $this->emailNote,
                'actionUrl' => url('/app/applications'),
            ]);
    }

    public function toArray(object $notifiable): array
    {
        $vacancyTitle = $this->application->vacancy?->title ?? 'Posisi Pekerjaan';
        $companyProfile = $this->application->vacancy?->companyProfile;
        $companyName = $companyProfile?->company_name ?? 'Perusahaan';
        $companyLogo = $companyProfile?->logo_url;

        return [
            'application_id' => $this->application->id,
            'title' => 'Undangan Wawancara Kerja',
            'message' => "Selamat! Anda diundang untuk mengikuti wawancara kerja untuk posisi {$vacancyTitle} di {$companyName}.",
            'category' => 'interview',
            'vacancy_title' => $vacancyTitle,
            'company_name' => $companyName,
            'company_logo' => $companyLogo,
            'notes' => $this->interviewNotes,
            'link' => '/app/applications',
            'created_at' => now()->toIso8601String(),
        ];
    }
}
