import { createInertiaApp, router } from '@inertiajs/react';
import { MotionConfig } from 'motion/react';
import { GlobalNavigationProgress } from '@/components/GlobalNavigationProgress';
import { SwipeToRefresh } from '@/components/SwipeToRefresh';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { initializeTheme } from '@/hooks/use-appearance';
import AppLayout from '@/layouts/app-layout';
import AuthLayout from '@/layouts/auth-layout';
import SettingsLayout from '@/layouts/settings/layout';

const appName = import.meta.env.VITE_APP_NAME || 'Laravel';

function getMimeTypeForUrl(url: string): string | null {
    const cleanPath = url.split('?')[0]?.toLowerCase() || '';
    if (cleanPath.endsWith('.svg')) return 'image/svg+xml';
    if (cleanPath.endsWith('.png')) return 'image/png';
    if (cleanPath.endsWith('.jpg') || cleanPath.endsWith('.jpeg')) return 'image/jpeg';
    if (cleanPath.endsWith('.webp')) return 'image/webp';
    if (cleanPath.endsWith('.ico')) return 'image/x-icon';
    return null;
}

function syncBrowserFavicon(props: unknown): void {
    if (typeof document === 'undefined' || !props || typeof props !== 'object') return;
    const branding = (props as { branding?: { favicon_url?: string } }).branding;
    const faviconUrl = branding?.favicon_url;
    if (!faviconUrl) return;

    const mime = getMimeTypeForUrl(faviconUrl);
    const ids = ['dynamic-favicon', 'dynamic-shortcut-icon', 'dynamic-apple-icon'];

    ids.forEach((id) => {
        const el = document.getElementById(id) as HTMLLinkElement | null;
        if (!el) return;
        if (el.getAttribute('href') !== faviconUrl) {
            el.setAttribute('href', faviconUrl);
        }
        if (id === 'dynamic-favicon') {
            if (mime) {
                el.setAttribute('type', mime);
            } else {
                el.removeAttribute('type');
            }
        }
    });
}

router.on('navigate', (event) => syncBrowserFavicon(event.detail.page.props));
router.on('success', (event) => syncBrowserFavicon(event.detail.page.props));

void createInertiaApp({
    title: (title) => (title ? `${title} - ${appName}` : appName),
    layout: (name) => {
        switch (true) {
            case name === 'welcome':
                return null;
            case name.startsWith('auth/'):
                return AuthLayout;
            case name.startsWith('settings/'):
                return [AppLayout, SettingsLayout];
            default:
                // Pages in Prosera explicitly declare <AppLayout> in their JSX,
                // so we return null here to prevent duplicate nested sidebars.
                return null;
        }
    },
    strictMode: true,
    withApp(app) {
        return (
            <MotionConfig reducedMotion="user">
                <TooltipProvider delayDuration={0}>
                    <GlobalNavigationProgress />
                    <SwipeToRefresh />
                    {app}
                    <Toaster />
                </TooltipProvider>
            </MotionConfig>
        );
    },
    progress: {
        color: '#00BFD1',
        showSpinner: false,
        delay: 120,
    },
});

// This will set light / dark mode on load...
initializeTheme();
