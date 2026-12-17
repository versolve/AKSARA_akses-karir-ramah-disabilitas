import { useState, type ReactNode } from 'react';
import { AdminHeader } from '@/components/admin/admin-header';
import { AdminSidebar } from '@/components/admin/admin-sidebar';
import type { BreadcrumbItem } from '@/types';

export default function AdminLayout({
    children,
}: {
    breadcrumbs?: BreadcrumbItem[];
    children: ReactNode;
}) {
    const [desktopCollapsed, setDesktopCollapsed] = useState<boolean>(() => {
        if (typeof window !== 'undefined') {
            return localStorage.getItem('admin_sidebar_collapsed') === 'true';
        }
        return false;
    });
    const [mobileOpen, setMobileOpen] = useState(false);

    const toggleSidebar = (): void => {
        if (typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches) {
            setDesktopCollapsed((prev) => {
                const next = !prev;
                try {
                    localStorage.setItem('admin_sidebar_collapsed', String(next));
                } catch {
                    // ignore storage quota / sandbox restrictions
                }
                return next;
            });
        } else {
            setMobileOpen((open) => !open);
        }
    };

    return (
        <div className="isolate flex h-dvh min-w-full overflow-hidden bg-[#EBF0F7] text-[#111827] dark:bg-[#0A0F1A] dark:text-[#F9FAFB]">
            {/* Desktop Sidebar: full height top-to-bottom */}
            <aside
                className={`sticky top-0 hidden h-screen shrink-0 overflow-hidden border-r border-slate-800/80 dark:border-[#2B3750] bg-[#0F172A] dark:bg-[#05080F] transition-[width] duration-200 lg:block ${
                    desktopCollapsed ? 'w-[72px]' : 'w-64'
                }`}
            >
                <AdminSidebar collapsed={desktopCollapsed} onToggle={toggleSidebar} />
            </aside>

            {mobileOpen && (
                <button
                    type="button"
                    className="fixed inset-0 z-40 bg-slate-950/45 lg:hidden"
                    onClick={() => setMobileOpen(false)}
                    aria-label="Tutup menu admin"
                />
            )}
            <aside
                className={`fixed inset-y-0 left-0 z-50 w-[min(84vw,280px)] bg-[#0F172A] dark:bg-[#05080F] shadow-2xl transition-transform duration-200 lg:hidden ${
                    mobileOpen ? 'translate-x-0' : '-translate-x-full'
                }`}
                aria-hidden={!mobileOpen}
            >
                <AdminSidebar mobile onClose={() => setMobileOpen(false)} />
            </aside>

            {/* Right Column: Topbar + Content seamlessly after Sidebar */}
            <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
                <AdminHeader
                    onMenuClick={toggleSidebar}
                    menuExpanded={mobileOpen}
                />
                <main id="main-content" data-portal="admin" data-swipe-refresh className="custom-scrollbar min-w-0 flex-1 overflow-y-auto overflow-x-clip">
                    <div
                        className={`pointer-events-none fixed inset-x-0 bottom-0 top-[72px] -z-10 overflow-hidden transition-[left] duration-200 ${
                            desktopCollapsed ? 'lg:left-[72px]' : 'lg:left-64'
                        }`}
                        aria-hidden="true"
                    >
                        <div className="absolute -left-24 -top-24 h-[340px] w-[340px] rounded-full bg-[#2563EB]/[0.15] blur-[90px] dark:bg-[#3B82F6]/[0.16]" />
                        <div className="absolute -bottom-24 -right-24 h-[380px] w-[380px] rounded-full bg-[#1D4ED8]/[0.15] blur-[100px] dark:bg-[#2563EB]/[0.16]" />
                    </div>
                    {children}
                </main>
            </div>
        </div>
    );
}
