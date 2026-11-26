<?php

namespace App\Notifications;

use App\Models\Application;
use App\Models\Message;
use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class NewChatMessageReceived extends Notification
{
    use Queueable;

    public function __construct(
        public Application $application,
        public Message $chatMessage,
        public User $sender
    ) {}

    public function via(object $notifiable): array
    {
        $channels = ['database'];
        if (\App\Models\EmailAutomation::isActive('new_message')) {
            $channels[] = 'mail';
        }
        return $channels;
    }

    public function toMail(object $notifiable): MailMessage
    {
        $senderName = $this->sender->name ?? 'Pengguna Profabel';
        $vacancyTitle = $this->application->vacancy?->title ?? 'Lamaran Pekerjaan';

        $subject = \App\Models\EmailAutomation::getSubject('new_message', [
            'user_name' => $notifiable->name ?? 'Pengguna',
            'sender_name' => $senderName,
            'context_title' => $vacancyTitle,
            'app_name' => config('app.name', 'Profabel'),
        ], "Pesan Baru dari {$senderName} - Profabel");

        \App\Models\EmailLog::log($notifiable->email, $subject, 'new_message', $notifiable->name ?? null);

        return (new MailMessage)
            ->subject($subject)
            ->view('emails.new-message', [
                'recipient' => $notifiable,
                'sender' => $this->sender,
                'application' => $this->application,
                'chatMessage' => $this->chatMessage,
                'vacancyTitle' => $vacancyTitle,
                'actionUrl' => url("/messages?application_id={$this->application->id}"),
            ]);
    }

    public function toArray(object $notifiable): array
    {
        $senderName = $this->sender->name ?? 'Pengguna Profabel';
        $vacancyTitle = $this->application->vacancy?->title ?? 'Lamaran Pekerjaan';

        return [
            'application_id' => $this->application->id,
            'title' => 'Pesan Baru Diterima',
            'message' => "Anda menerima pesan baru dari {$senderName} terkait lowongan {$vacancyTitle}.",
            'category' => 'message',
            'sender_id' => $this->sender->id,
            'sender_name' => $senderName,
            'preview' => \Illuminate\Support\Str::limit($this->chatMessage->body, 100),
            'link' => "/messages?application_id={$this->application->id}",
            'created_at' => now()->toIso8601String(),
        ];
    }
}
