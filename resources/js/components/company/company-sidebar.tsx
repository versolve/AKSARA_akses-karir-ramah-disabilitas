import { Link, usePage } from '@inertiajs/react';
import { BrandLogo } from '@/components/BrandLogo';
import {
    BarChart3,
    Briefcase,
    Building2,
    FileSpreadsheet,
    FileText,
    LayoutDashboard,
    MessageSquare,
    PanelLeftClose,
    PanelLeftOpen,
    ShieldCheck,
    Users,
    X,
} from 'lucide-react';
import type { ReactElement } from 'react';
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from '@/components/ui/tooltip';

interface CompanyNavItem {
    title: string;
    href: string;
    icon: typeof LayoutDashboard;
    matchPrefix?: string;
}

export function CompanySidebar({
    mobile = false,
    collapsed = false,
    onToggle,
    onClose,
}: {
    mobile?: boolean;
    collapsed?: boolean;
    onToggle?: () => void;
    onClose?: () => void;
}): ReactElement {
    const page = usePage();
    const currentPath = new URL(
        page.url,
        typeof window !== 'undefined' ? window.location.origin : 'http://localhost'
    ).pathname;

    const navItems: CompanyNavItem[] = [
        {
            title: 'Dashboard',
            href: '/company/dashboard',
            icon: LayoutDashboard,
            matchPrefix: '/company/dashboard',
        },
        {
            title: 'Lowongan Perusahaan',
            href: '/company/vacancies',
            icon: Briefcase,
            matchPrefix: '/company/vacancies',
        },
        {
            title: 'Lamaran Masuk',
            href: '/company/applications',
            icon: FileText,
            matchPrefix: '/company/applications',
        },
        {
            title: 'Database Kandidat',
            href: '/company/candidates',
            icon: Users,
            matchPrefix: '/company/candidates',
        },
        {
            title: 'Business Intelligence',
            href: '/company/bi',
            icon: BarChart3,
            matchPrefix: '/company/bi',
        },
        {
            title: 'Pesan',
            href: '/messages',
            icon: MessageSquare,
            matchPrefix: '/messages',
        },
        {
            title: 'Laporan',
            href: '/company/reports',
            icon: FileSpreadsheet,
            matchPrefix: '/company/reports',
        },
        {
            title: 'Profil Perusahaan',
            href: '/company/profile',
            icon: Building2,
            matchPrefix: '/company/profile',
        },
        {
            title: 'Verifikasi Akun',
            href: '/company/verification',
            icon: ShieldCheck,
            matchPrefix: '/company/verification',
        },
    ];

    const isItemActive = (item: CompanyNavItem): boolean => {
        if (item.href === '/company/dashboard' && currentPath === '/company/dashboard') {
            return true;
        }
        if (item.href === '/company/vacancies' && (currentPath.startsWith('/company/vacancies') || currentPath.startsWith('/jobs'))) {
            return true;
        }
        if (item.matchPrefix && item.href !== '/company/dashboard') {
            return currentPath.startsWith(item.matchPrefix);
        }
        return currentPath === item.href;
    };

    return (
        <TooltipProvider delayDuration={150}>
            <div className="bg-brand-sidebar flex h-full w-full flex-col text-white select-none">
                {/* Sidebar Header (aligned with 72px Topbar) */}
                <div
                    className={`flex items-center border-b border-white/12 h-[72px] shrink-0 transition-all duration-200 ${
                        collapsed ? 'justify-center px-2' : 'justify-between px-5'
                    }`}
                >
                    {!collapsed && (
                        <Link href="/company/dashboard" className="flex items-center">
                            <BrandLogo surface="dark" className="h-8 w-auto object-contain" />
                        </Link>
                    )}

                    {/* Toggle button on desktop: to the right of header when expanded, centered when collapsed */}
                    {!mobile && onToggle && (
                        <button
                            type="button"
                            onClick={onToggle}
                            className={`flex h-8 w-8 items-center justify-center rounded-lg text-slate-300 hover:bg-white/12 hover:text-white transition ${
                                collapsed ? 'text-white' : ''
                            }`}
                            title={collapsed ? 'Perluas sidebar' : 'Minimize sidebar'}
                            aria-label={collapsed ? 'Perluas sidebar' : 'Minimize sidebar'}
                        >
                            {collapsed ? (
                                <PanelLeftOpen className="h-4 w-4" />
                            ) : (
                                <PanelLeftClose className="h-4 w-4" />
                            )}
                        </button>
                    )}

                    {/* Close button on mobile */}
                    {mobile && onClose && (
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-200 hover:bg-white/12 hover:text-white"
                            aria-label="Tutup menu perusahaan"
                        >
                            <X className="h-5 w-5" />
                        </button>
                    )}
                </div>

                {/* Role Pill */}
                {!collapsed && (
                    <div className="px-5 pt-3.5 pb-1">
                        <span className="inline-flex items-center rounded-full bg-white/12 border border-white/25 px-3 py-0.5 text-[11px] font-bold text-white">
                            Perusahaan
                        </span>
                    </div>
                )}

                {/* Nav items */}
                <nav
                    className={`scroll-fade-y flex-1 space-y-1.5 overflow-y-auto py-4 ${
                        collapsed ? 'px-2' : 'px-3.5'
                    }`}
                    aria-label="Menu navigasi perusahaan"
                >
                    {navItems.map((item) => {
                        const active = isItemActive(item);
                        const Icon = item.icon;

                        if (collapsed) {
                            return (
                                <Tooltip key={item.title}>
                                    <TooltipTrigger asChild>
                                        <Link
                                            href={item.href}
                                            prefetch
                                            onClick={onClose}
                                            aria-label={item.title}
                                            className={`flex h-11 w-11 mx-auto items-center justify-center rounded-xl transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA] ${
                                                active
                                                    ? 'bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] text-white shadow-md ring-1 ring-white/25 font-bold'
                                                    : 'text-slate-200 hover:bg-white/10 hover:text-white'
                                            }`}
                                        >
                                            <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                                        </Link>
                                    </TooltipTrigger>
                                    <TooltipContent
                                        side="right"
                                        sideOffset={12}
                                        className="z-[9999] rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white shadow-xl border border-white/15"
                                    >
                                        {item.title}
                                    </TooltipContent>
                                </Tooltip>
                            );
                        }

                        return (
                            <Link
                                key={item.title}
                                href={item.href}
                                prefetch
                                onClick={onClose}
                                className={`flex min-h-11 items-center gap-3 rounded-xl px-3.5 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA] ${
                                    active
                                        ? 'bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] font-bold text-white shadow-md ring-1 ring-white/25'
                                        : 'text-slate-200 hover:bg-white/10 hover:text-white'
                                }`}
                            >
                                <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                                <span className="truncate">{item.title}</span>
                            </Link>
                        );
                    })}
                </nav>
            </div>
        </TooltipProvider>
    );
}
