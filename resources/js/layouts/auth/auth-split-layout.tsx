import { AccessibilityToolbar } from '@/components/accessibility/AccessibilityToolbar';
import { BrandLogo } from '@/components/BrandLogo';
import { Link, usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';

interface AuthBannerData {
    id: number;
    title: string;
    subtitle: string | null;
    image_url: string | null;
    image_position: string;
    image_scale: number;
    bg_gradient: string;
    text_color: 'dark' | 'light';
}

interface AuthSplitLayoutProps {
    children: ReactNode;
}

export default function AuthSplitLayout({ children }: AuthSplitLayoutProps) {
    const { authBanner } = usePage<{ authBanner?: AuthBannerData | null }>().props;
    const hasCustomImage = Boolean(authBanner?.image_url);
    const imgScale = authBanner?.image_scale && authBanner.image_scale > 100 ? authBanner.image_scale / 100 : 1;

    return (
        <div className="flex min-h-screen w-full flex-col lg:flex-row bg-white font-sans selection:bg-[#00BFD1]/20 selection:text-[#023D87]">
            {/* Left Column: Dark Navy / Admin-configurable branding panel (Visible on Desktop lg+) */}
            <div
                data-banner-root="true"
                className="relative hidden lg:flex lg:w-1/2 bg-[#023D87] items-center justify-center p-12 select-none sticky top-0 h-screen overflow-hidden"
            >
                {hasCustomImage && authBanner?.image_url && (
                    <img
                        src={authBanner.image_url}
                        alt={authBanner.title || 'Prosera'}
                        style={{
                            objectPosition: authBanner.image_position || '50% 50%',
                            transform: imgScale > 1 ? `scale(${imgScale})` : undefined,
                            transformOrigin: authBanner.image_position || '50% 50%',
                        }}
                        className="absolute inset-0 h-full w-full object-cover"
                    />
                )}
                <div
                    className={`absolute inset-0 ${
                        hasCustomImage
                            ? 'bg-gradient-to-br from-[#023D87]/82 via-[#023D87]/65 to-[#01285C]/85'
                            : 'bg-gradient-to-br from-[#023D87] via-[#023D87] to-[#01285C]'
                    }`}
                />
                <div className="relative z-10 max-w-md w-full flex flex-col items-center justify-center text-center">
                    <Link href="/" aria-label="Kembali ke beranda Prosera">
                        <BrandLogo
                            surface="dark"
                            alt="Prosera - Profesi Setara, Portal Karier Inklusif"
                            className="w-full max-w-[380px] object-contain drop-shadow-md"
                        />
                    </Link>
                </div>
            </div>

            {/* Mobile Header Banner: Dark Navy / Custom Image on mobile only */}
            <div
                data-banner-root="true"
                className="relative flex lg:hidden w-full bg-[#023D87] items-center justify-center py-8 px-6 overflow-hidden"
            >
                {hasCustomImage && authBanner?.image_url && (
                    <img
                        src={authBanner.image_url}
                        alt={authBanner.title || 'Prosera'}
                        style={{
                            objectPosition: authBanner.image_position || '50% 50%',
                        }}
                        className="absolute inset-0 h-full w-full object-cover"
                    />
                )}
                <div className="absolute inset-0 bg-[#023D87]/75" />
                <Link href="/" className="relative z-10" aria-label="Kembali ke beranda Prosera">
                    <BrandLogo
                        surface="dark"
                        alt="Prosera"
                        className="h-10 max-w-[220px] object-contain drop-shadow-sm"
                    />
                </Link>
            </div>

            {/* Right Column: Form Content */}
            <div className="flex flex-1 flex-col justify-center px-6 py-10 sm:px-12 md:px-16 lg:px-14 xl:px-20 bg-white overflow-y-auto">
                <div className="mx-auto w-full max-w-lg">
                    {children}
                </div>
            </div>

            {/* Global Floating Accessibility Toolbar */}
            <AccessibilityToolbar />
        </div>
    );
}
