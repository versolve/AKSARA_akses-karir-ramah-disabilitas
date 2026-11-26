@php
    $es = $emailSettings ?? \App\Models\EmailTemplateSetting::getSettings();
    $year = date('Y');
    $copyrightText = str_replace('{{year}}', $year, $es->footer_copyright ?? '© ' . $year . ' Profabel. Seluruh hak cipta dilindungi.');
    $socials = is_array($es->footer_social_links) ? $es->footer_social_links : [];
@endphp

<!-- Dynamic Email Footer -->
<div class="footer" style="background-color: {{ $es->footer_bg_color ?? '#FAFAFA' }}; color: {{ $es->footer_text_color ?? '#94A3B8' }}; border-top: 1px solid #E2E8F0; padding: 24px 28px; text-align: center; font-size: 12px; border-radius: 0 0 16px 16px;">
    @if(!empty($es->footer_disclaimer))
        <p style="margin: 0 0 6px 0; font-size: 12px; color: {{ $es->footer_text_color ?? '#94A3B8' }}; line-height: 1.5;">
            {{ $es->footer_disclaimer }}
        </p>
    @endif

    @if(!empty($es->footer_help_text))
        <p style="margin: 0 0 10px 0; font-size: 11px; color: {{ $es->footer_text_color ?? '#94A3B8' }}; line-height: 1.5;">
            {{ $es->footer_help_text }}
        </p>
    @endif

    @if(!empty($es->footer_support_email) || !empty($es->footer_support_phone))
        <p style="margin: 0 0 10px 0; font-size: 11px; color: #64748B;">
            @if(!empty($es->footer_support_email))
                <span>Bantuan: <a href="mailto:{{ $es->footer_support_email }}" style="color: #1769E0; text-decoration: none; font-weight: 600;">{{ $es->footer_support_email }}</a></span>
            @endif
            @if(!empty($es->footer_support_email) && !empty($es->footer_support_phone))
                <span style="margin: 0 6px; color: #CBD5E1;">•</span>
            @endif
            @if(!empty($es->footer_support_phone))
                <span>Telp: <strong style="color: #475569;">{{ $es->footer_support_phone }}</strong></span>
            @endif
        </p>
    @endif

    @if(!empty($es->footer_address))
        <p style="margin: 0 0 10px 0; font-size: 11px; color: #94A3B8;">
            📍 {{ $es->footer_address }}
        </p>
    @endif

    @if(count($socials) > 0)
        <div style="margin: 12px 0 10px 0;">
            @foreach($socials as $soc)
                @if(!empty($soc['url']))
                    <a href="{{ $soc['url'] }}" target="_blank" style="display: inline-block; margin: 0 6px; font-size: 11px; color: #1769E0; text-decoration: none; font-weight: 600; text-transform: capitalize;">
                        {{ $soc['platform'] ?? 'Link' }}
                    </a>
                @endif
            @endforeach
        </div>
    @endif

    <p style="margin: 8px 0 0 0; font-size: 11px; color: #94A3B8;">
        {{ $copyrightText }}
    </p>
</div>
