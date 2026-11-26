@php
    $es = $emailSettings ?? \App\Models\EmailTemplateSetting::getSettings();
    $isGradient = ($es->header_bg_type ?? 'gradient') === 'gradient';
    $headerBg = $isGradient
        ? 'background: linear-gradient(135deg, ' . ($es->header_bg_color ?? '#102B4B') . ' 0%, ' . ($es->header_bg_gradient_end ?? '#1769E0') . ' 100%); background-color: ' . ($es->header_bg_color ?? '#102B4B') . ';'
        : 'background-color: ' . ($es->header_bg_color ?? '#102B4B') . ';';
    $headerPadding = match($es->header_padding ?? 'normal') {
        'compact' => '20px 20px',
        'spacious' => '42px 28px',
        default => '32px 24px',
    };
@endphp

<!-- Dynamic Email Header -->
<div class="header" style="{{ $headerBg }} padding: {{ $headerPadding }}; text-align: center; border-radius: 16px 16px 0 0;">
    @if(in_array($es->header_logo_type ?? 'text', ['image', 'both']) && !empty($es->header_logo_url))
        <div style="margin-bottom: 8px;">
            <img src="{{ str_starts_with($es->header_logo_url, 'http') ? $es->header_logo_url : url($es->header_logo_url) }}" alt="{{ $es->header_logo_text ?? 'Profabel' }}" style="max-height: 40px; max-width: 180px; display: inline-block;" />
        </div>
    @endif

    @if(in_array($es->header_logo_type ?? 'text', ['text', 'both']))
        <h1 class="logo-text" style="color: {{ $es->header_text_color ?? '#FFFFFF' }}; font-size: 26px; font-weight: 800; letter-spacing: -0.5px; margin: 0; line-height: 1.2;">
            {{ $es->header_logo_text ?? 'Profabel' }}
        </h1>
    @endif

    @if(!empty($es->header_logo_subtitle))
        <div class="logo-sub" style="color: {{ $es->header_subtitle_color ?? '#93C5FD' }}; font-size: 13px; font-weight: 500; margin-top: 5px; letter-spacing: 0.2px;">
            {{ $es->header_logo_subtitle }}
        </div>
    @endif
</div>
