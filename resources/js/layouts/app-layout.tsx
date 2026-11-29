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
    const layout = user?.role === 'admin' ? (
        <AdminLayout breadcrumbs={breadcrumbs}>{children}</AdminLayout>
    ) : user?.role === 'perusahaan' ? (
        <CompanyLayout breadcrumbs={breadcrumbs}>{children}</CompanyLayout>
    ) : (
        <AppHeaderLayout breadcrumbs={breadcrumbs}>{children}</AppHeaderLayout>
    );

    return (
        <div className="min-h-screen bg-[#F4F8FC] font-sans text-[#023D87] dark:bg-[#020B3C] dark:text-[#F8FAFC]">
            {layout}
            {user?.role !== 'perusahaan' && user?.role !== 'admin' && !isMessagesPage && <AccessibilityToolbar />}
        </div>
    );
}
