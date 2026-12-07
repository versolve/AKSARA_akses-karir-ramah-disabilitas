import { AppContent } from '@/components/app-content';
import { AppHeader } from '@/components/app-header';
import { AppShell } from '@/components/app-shell';
import type { AppLayoutProps } from '@/types';

export default function AppHeaderLayout({
    children,
    breadcrumbs,
}: AppLayoutProps) {
    return (
        <AppShell variant="header">
            <AppHeader />
            <div className="custom-scrollbar min-h-0 flex-1 overflow-y-auto overflow-x-clip">
                <AppContent variant="header">{children}</AppContent>
            </div>
        </AppShell>
    );
}
