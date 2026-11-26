<?php

namespace App\Notifications;

use App\Models\Vacancy;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class NewVacancyPublishedNotification extends Notification
{
    use Queueable;

    public function __construct(
        public Vacancy $vacancy
    ) {}

    public function via(object $notifiable): array
    {
        $channels = ['database'];
        if (\App\Models\EmailAutomation::isActive('new_vacancy_alert')) {
            $channels[] = 'mail';
        }
        return $channels;
    }

    public function toMail(object $notifiable): MailMessage
    {
        $companyName = $this->vacancy->companyProfile?->company_name ?? 'Perusahaan Mitra';

        $subject = \App\Models\EmailAutomation::getSubject('new_vacancy_alert', [
            'user_name' => $notifiable->name ?? 'Talenta',
            'job_title' => $this->vacancy->title,
            'company_name' => $companyName,
            'location' => $this->vacancy->location ?? 'Indonesia',
            'app_name' => config('app.name', 'Profabel'),
        ], "[Lowongan Baru] {$this->vacancy->title} di {$companyName} - Rekomendasi Profabel");

        \App\Models\EmailLog::log($notifiable->email, $subject, 'new_vacancy_alert', $notifiable->name ?? null);

        return (new MailMessage)
            ->subject($subject)
            ->view('emails.new-vacancy-alert', [
                'user' => $notifiable,
                'vacancy' => $this->vacancy,
                'companyName' => $companyName,
                'actionUrl' => url("/jobs/{$this->vacancy->slug}"),
            ]);
    }

    public function toArray(object $notifiable): array
    {
        $companyName = $this->vacancy->companyProfile?->company_name ?? 'Perusahaan Mitra';

        return [
            'type' => 'new_vacancy_published',
            'title' => 'Lowongan Baru Tersedia',
            'message' => "{$companyName} membuka lowongan baru: {$this->vacancy->title}.",
            'category' => 'job_alert',
            'link' => "/jobs/{$this->vacancy->slug}",
            'vacancy_id' => $this->vacancy->id,
            'vacancy_title' => $this->vacancy->title,
            'company_name' => $companyName,
            'created_at' => now()->toIso8601String(),
        ];
    }
}
