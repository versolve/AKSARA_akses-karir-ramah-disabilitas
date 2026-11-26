<?php

namespace App\Notifications;

use App\Models\Vacancy;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class VacancyDeadlineReminderNotification extends Notification
{
    use Queueable;

    public function __construct(
        public Vacancy $vacancy,
        public int $daysLeft = 2
    ) {}

    public function via(object $notifiable): array
    {
        $channels = ['database'];
        if (\App\Models\EmailAutomation::isActive('vacancy_deadline_reminder')) {
            $channels[] = 'mail';
        }
        return $channels;
    }

    public function toMail(object $notifiable): MailMessage
    {
        $companyName = $this->vacancy->companyProfile?->company_name ?? 'Perusahaan Mitra';

        $subject = \App\Models\EmailAutomation::getSubject('vacancy_deadline_reminder', [
            'applicant_name' => $notifiable->name ?? 'Pencari Kerja',
            'vacancy_title' => $this->vacancy->title,
            'company_name' => $companyName,
            'days_left' => (string) $this->daysLeft,
        ], "[Pengingat Profabel] Segera Berakhir: Lowongan {$this->vacancy->title} di {$companyName}");

        \App\Models\EmailLog::log(
            'vacancy_deadline_reminder',
            $notifiable->email ?? null,
            $subject,
            'sent',
            [
                'vacancy_id' => $this->vacancy->id,
                'days_left' => $this->daysLeft,
            ]
        );

        return (new MailMessage)
            ->subject($subject)
            ->view('emails.vacancy-deadline-reminder', [
                'user' => $notifiable,
                'vacancy' => $this->vacancy,
                'companyName' => $companyName,
                'daysLeft' => $this->daysLeft,
                'actionUrl' => url("/jobs/{$this->vacancy->slug}"),
            ]);
    }

    public function toArray(object $notifiable): array
    {
        $companyName = $this->vacancy->companyProfile?->company_name ?? 'Perusahaan Mitra';

        return [
            'type' => 'vacancy_deadline_reminder',
            'title' => 'Batas Akhir Lowongan Segera Ditutup',
            'message' => "Lowongan {$this->vacancy->title} di {$companyName} yang Anda simpan akan ditutup dalam {$this->daysLeft} hari lagi.",
            'category' => 'job_alert',
            'link' => "/jobs/{$this->vacancy->slug}",
            'vacancy_id' => $this->vacancy->id,
            'vacancy_title' => $this->vacancy->title,
            'company_name' => $companyName,
            'days_left' => $this->daysLeft,
            'deadline' => $this->vacancy->deadline ? $this->vacancy->deadline->toDateString() : null,
            'created_at' => now()->toIso8601String(),
        ];
    }
}
