import { AppContent } from '@/components/app-content';
import { AppHeader, SeekerBottomNav } from '@/components/app-header';
import { AppShell } from '@/components/app-shell';
import type { AppLayoutProps } from '@/types';

export default function AppHeaderLayout({
    children,
    showSeekerBottomNav,
    isMessagesPage,
}: AppLayoutProps & { showSeekerBottomNav: boolean; isMessagesPage: boolean }) {
    return (
        <AppShell variant="header">
            <AppHeader showSeekerBottomNav={showSeekerBottomNav} />
            <div
                data-swipe-refresh
                className={`custom-scrollbar min-h-0 flex-1 overflow-y-auto overflow-x-clip ${showSeekerBottomNav && !isMessagesPage
                    ? 'max-md:pb-[calc(var(--seeker-nav-height)_+_1rem)] max-md:scroll-pb-[calc(var(--seeker-nav-height)_+_1rem)]'
                    : ''}`}
            >
                <AppContent variant="header">{children}</AppContent>
            </div>
            {showSeekerBottomNav && <SeekerBottomNav />}
        </AppShell>
    );
}
