<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class EmailLog extends Model
{
    use HasFactory;

    protected $fillable = [
        'automation_key',
        'recipient_email',
        'recipient_name',
        'subject',
        'status',
        'error_message',
        'sent_at',
    ];

    protected $casts = [
        'sent_at' => 'datetime',
    ];

    public static function log(
        string $recipientEmail,
        string $subject,
        ?string $automationKey = null,
        ?string $recipientName = null,
        string $status = 'sent',
        ?string $errorMessage = null
    ): static {
        try {
            return static::create([
                'automation_key' => $automationKey,
                'recipient_email' => $recipientEmail,
                'recipient_name' => $recipientName,
                'subject' => $subject,
                'status' => $status,
                'error_message' => $errorMessage,
                'sent_at' => now(),
            ]);
        } catch (\Throwable $e) {
            // Silently fallback if logging fails
            return new static();
        }
    }
}
