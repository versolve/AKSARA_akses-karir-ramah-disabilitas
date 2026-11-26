<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class EmailAutomation extends Model
{
    use HasFactory;

    protected $fillable = [
        'key',
        'name',
        'category',
        'recipient_type',
        'trigger_event',
        'subject',
        'is_active',
        'variables',
        'view_path',
    ];

    protected $casts = [
        'is_active' => 'boolean',
        'variables' => 'array',
    ];

    /**
     * Check if an email automation is active.
     */
    public static function isActive(string $key): bool
    {
        try {
            $automation = static::where('key', $key)->first();
            return $automation ? (bool) $automation->is_active : true;
        } catch (\Throwable $e) {
            return true;
        }
    }

    /**
     * Get rendered subject by replacing placeholders with variable values.
     */
    public static function getSubject(string $key, array $variables = [], ?string $defaultSubject = null): string
    {
        try {
            $automation = static::where('key', $key)->first();
            $raw = ($automation && !empty($automation->subject)) ? $automation->subject : ($defaultSubject ?? 'Pemberitahuan Profabel');

            return static::replacePlaceholders($raw, $variables);
        } catch (\Throwable $e) {
            return $defaultSubject ?? 'Pemberitahuan Profabel';
        }
    }

    /**
     * Replace {{variable_name}} in raw text.
     */
    public static function replacePlaceholders(string $text, array $variables = []): string
    {
        $app = config('app.name', 'Profabel');
        $variables['app_name'] = $variables['app_name'] ?? $app;

        foreach ($variables as $key => $val) {
            if (is_scalar($val) || (is_object($val) && method_exists($val, '__toString'))) {
                $text = str_replace('{{' . $key . '}}', (string) $val, $text);
                $text = str_replace('{{ ' . $key . ' }}', (string) $val, $text);
            }
        }

        return $text;
    }

    /**
     * Render the subject for this specific instance.
     */
    public function renderSubject(array $variables = []): string
    {
        return static::replacePlaceholders($this->subject, $variables);
    }
}
