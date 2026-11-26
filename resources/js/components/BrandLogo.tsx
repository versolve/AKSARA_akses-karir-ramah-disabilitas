import { usePage } from '@inertiajs/react';
import type { ReactElement } from 'react';

export interface BrandingSharedProps {
    app_name?: string;
    logo_light_url?: string;
    logo_dark_url?: string;
    favicon_url?: string;
}

interface BrandLogoProps {
    /**
     * - `'dark'`: selalu tampilkan logo versi mode gelap/latar gelap (navbar navy, auth split panel).
     * - `'light'`: selalu tampilkan logo versi mode terang/latar terang.
     * - `'auto'`: otomatis berganti antara logo terang & gelap mengikuti kelas `.dark`.
     */
    surface?: 'light' | 'dark' | 'auto';
    className?: string;
    alt?: string;
}

export function BrandLogo({
    surface = 'dark',
    className = 'h-8 w-auto object-contain',
    alt,
}: BrandLogoProps): ReactElement {
    const { branding } = usePage<{ branding?: BrandingSharedProps }>().props;
    const label = alt || branding?.app_name || 'Profabel';
    const lightSrc = branding?.logo_light_url || '/images/logos/logo_biru.svg';
    const darkSrc = branding?.logo_dark_url || '/images/logos/logo_putih.svg';

    if (surface === 'light') {
        return <img src={lightSrc} alt={label} className={className} />;
    }

    if (surface === 'dark') {
        return <img src={darkSrc} alt={label} className={className} />;
    }

    return (
        <>
            <img src={lightSrc} alt={label} className={`${className} dark:hidden`} />
            <img src={darkSrc} alt={label} className={`${className} hidden dark:block`} />
        </>
    );
}
