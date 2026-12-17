import { usePage } from '@inertiajs/react';
import AdminLayout from '@/layouts/admin-layout';
import AppHeaderLayout from '@/layouts/app/app-header-layout';
import CompanyLayout from '@/layouts/company-layout';
import { AccessibilityToolbar } from '@/components/accessibility/AccessibilityToolbar';
import type { BreadcrumbItem } from '@/types';
import type { ReactNode } from 'react';

export default function AppLayout({
    breadcrumbs = [],
    children,
}: {
    breadcrumbs?: BreadcrumbItem[];
    children: ReactNode;
}) {
    const page = usePage();
    const user = (page.props.auth as { user?: { role?: string } } | undefined)?.user;
    const isMessagesPage = page.url.startsWith('/messages');
    const showSeekerBottomNav = user?.role === 'pelamar';
    const layout = user?.role === 'admin' ? (
        <AdminLayout breadcrumbs={breadcrumbs}>{children}</AdminLayout>
    ) : user?.role === 'perusahaan' ? (
        <CompanyLayout breadcrumbs={breadcrumbs}>{children}</CompanyLayout>
    ) : (
        <AppHeaderLayout
            breadcrumbs={breadcrumbs}
            showSeekerBottomNav={showSeekerBottomNav}
            isMessagesPage={isMessagesPage}
        >
            {children}
        </AppHeaderLayout>
    );

    return (
        <div className={`h-dvh overflow-hidden bg-[#F4F5F7] font-sans text-[#111827] dark:bg-[#0A0F1A] dark:text-[#F9FAFB] ${showSeekerBottomNav ? 'max-md:[--seeker-nav-height:calc(6rem_+_env(safe-area-inset-bottom,0px))]' : ''}`}>
            {layout}
            {user?.role !== 'perusahaan' && user?.role !== 'admin' && !isMessagesPage && <AccessibilityToolbar />}
        </div>
    );
}
