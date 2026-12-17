<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Throwable;

class EmailTemplateSetting extends Model
{
    use HasFactory;

    protected $fillable = [
        'header_logo_type',
        'header_logo_text',
        'header_logo_subtitle',
        'header_logo_url',
        'header_bg_type',
        'header_bg_color',
        'header_bg_gradient_end',
        'header_text_color',
        'header_subtitle_color',
        'header_padding',
        'footer_disclaimer',
        'footer_help_text',
        'footer_support_email',
        'footer_support_phone',
        'footer_address',
        'footer_copyright',
        'footer_social_links',
        'footer_bg_color',
        'footer_text_color',
    ];

    protected $casts = [
        'footer_social_links' => 'array',
    ];

    public static function current(): static
    {
        return static::query()->oldest('id')->firstOrCreate([], static::defaultValues());
    }

    /**
     * Read the active branding for email templates.
     */
    public static function getSettings(): static
    {
        try {
            return static::current();
        } catch (Throwable $exception) {
            report($exception);

            return (new static)->fill(static::defaultValues());
        }
    }

    /**
     * Default values for email template settings.
     */
    public static function defaultValues(): array
    {
        return [
            'header_logo_type' => 'text',
            'header_logo_text' => 'Prosera',
            'header_logo_subtitle' => 'Profesi Setara — Portal Karier Inklusif',
            'header_logo_url' => '/images/logos/logo_biru.svg',
            'header_bg_type' => 'gradient',
            'header_bg_color' => '#102B4B',
            'header_bg_gradient_end' => '#1769E0',
            'header_text_color' => '#FFFFFF',
            'header_subtitle_color' => '#93C5FD',
            'header_padding' => 'normal',
            'footer_disclaimer' => 'Email ini dikirim secara otomatis oleh sistem Prosera.',
            'footer_help_text' => 'Jika Anda tidak merasa melakukan tindakan ini atau butuh bantuan lebih lanjut, silakan hubungi tim dukungan kami.',
            'footer_support_email' => 'support@prosera.org',
            'footer_support_phone' => '+62 21 1234 5678',
            'footer_address' => 'Bandung, Jawa Barat, Indonesia',
            'footer_copyright' => '© {{year}} Prosera. Seluruh hak cipta dilindungi.',
            'footer_social_links' => [
                ['platform' => 'website', 'url' => 'https://prosera.org'],
                ['platform' => 'instagram', 'url' => 'https://instagram.com/prosera.id'],
                ['platform' => 'linkedin', 'url' => 'https://linkedin.com/company/prosera'],
            ],
            'footer_bg_color' => '#FAFAFA',
            'footer_text_color' => '#94A3B8',
        ];
    }

    /**
     * Reset to system default branding.
     */
    public static function resetToDefaults(): static
    {
        $setting = static::current();
        $setting->update(static::defaultValues());

        return $setting;
    }
}
