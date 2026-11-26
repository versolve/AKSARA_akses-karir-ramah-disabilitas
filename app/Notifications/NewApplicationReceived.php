<?php

namespace App\Notifications;

use App\Models\Application;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class NewApplicationReceived extends Notification
{
    use Queueable;

    public function __construct(
        public Application $application
    ) {}

    public function via(object $notifiable): array
    {
        $channels = ['database'];
        if (\App\Models\EmailAutomation::isActive('new_application')) {
            $channels[] = 'mail';
        }
        return $channels;
    }

    public function toMail(object $notifiable): MailMessage
    {
        $applicantName = $this->application->jobSeekerProfile?->user?->name ?? 'Pelamar';
        $vacancyTitle = $this->application->vacancy?->title ?? 'Posisi Pekerjaan';

        $subject = \App\Models\EmailAutomation::getSubject('new_application', [
            'applicant_name' => $applicantName,
            'job_title' => $vacancyTitle,
            'company_name' => $notifiable->companyProfile?->company_name ?? 'Perusahaan',
            'app_name' => config('app.name', 'Profabel'),
        ], "Lamaran Baru Masuk: {$applicantName} - {$vacancyTitle}");

        \App\Models\EmailLog::log($notifiable->email, $subject, 'new_application', $notifiable->name ?? null);

        return (new MailMessage)
            ->subject($subject)
            ->view('emails.new-application', [
                'user' => $notifiable,
                'application' => $this->application,
                'applicantName' => $applicantName,
                'vacancyTitle' => $vacancyTitle,
                'actionUrl' => url('/company/applications'),
            ]);
    }

    public function toArray(object $notifiable): array
    {
        $applicantName = $this->application->jobSeekerProfile?->user?->name ?? 'Pelamar';
        $vacancyTitle = $this->application->vacancy?->title ?? 'Posisi Pekerjaan';

        return [
            'application_id' => $this->application->id,
            'title' => 'Lamaran Masuk Baru',
            'message' => "{$applicantName} telah mengirim lamaran untuk posisi {$vacancyTitle}.",
            'category' => 'application',
            'applicant_name' => $applicantName,
            'vacancy_title' => $vacancyTitle,
            'link' => '/company/applications',
            'created_at' => now()->toIso8601String(),
        ];
    }
}
