import { Link, router, usePage } from '@inertiajs/react';
import { AccessibilityToolbar } from '@/components/accessibility/AccessibilityToolbar';
import { PasswordSetupNotice } from '@/components/auth/PasswordSetupNotice';
import { BrandLogo } from '@/components/BrandLogo';
import {
    Bell,
    Bookmark,
    Briefcase,
    Building2,
    ChartBar,
    CheckCheck,
    ChevronDown,
    FileText,
    LayoutGrid,
    LogOut,
    Mail,
    Menu,
    MessageSquare,
    Search,
    Settings,
    ShieldCheck,
    Sparkles,
    User,
    Users,
    X,
} from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useInitials } from '@/hooks/use-initials';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { useState, type ReactElement } from 'react';

interface SeekerNotificationItem {
    id: string;
    title: string;
    company_name: string;
    company_logo?: string;
    message: string;
    status?: string;
    link: string;
    created_at: string;
    time_ago: string;
    is_read: boolean;
}

const seekerNavigation = [
    { title: 'Beranda', shortTitle: 'Beranda', href: '/app/dashboard', icon: LayoutGrid },
    { title: 'Cari Kerja', shortTitle: 'Cari Kerja', href: '/jobs', icon: Search },
    { title: 'AI Career Assistant', shortTitle: 'Asisten AI', href: '/app/ai-assistant', icon: Sparkles },
    { title: 'Lamaran Saya', shortTitle: 'Lamaran', href: '/app/applications', icon: FileText },
];

const seekerMobileNavigation = [
    ...seekerNavigation,
    { shortTitle: 'Pesan', href: '/messages', icon: Mail },
];

export function SeekerBottomNav(): ReactElement {
    const { currentUrl } = useCurrentUrl();

    return (
        <nav
            aria-label="Navigasi utama pelamar"
            className="pointer-events-none fixed inset-x-0 bottom-0 z-30 h-[var(--seeker-nav-height)] px-3 pt-6 pb-[calc(0.5rem_+_env(safe-area-inset-bottom,0px))] md:hidden"
        >
            <div className="relative isolate grid h-full grid-cols-5 grid-rows-1 gap-1 px-1.5 py-1 [--seeker-ai-size:clamp(2.75rem,15vw,3.5rem)] [--seeker-ai-lift:1.25rem]">
                <div aria-hidden="true" className="seeker-nav-surface absolute inset-0 -z-10 rounded-3xl border border-slate-600 backdrop-blur-sm contrast-more:border-sky-400 [body.high-contrast_&]:border-sky-400">
                    <div className="absolute inset-0 rounded-[inherit] bg-brand-sidebar opacity-90 contrast-more:opacity-100 [body.high-contrast_&]:opacity-100" />
                </div>
                {seekerMobileNavigation.map(({ shortTitle, href, icon: Icon }) => {
                    const currentPage = currentUrl === href;
                    const active = currentPage || currentUrl.startsWith(`${href}/`);
                    const ariaCurrent = currentPage ? 'page' : active ? 'location' : undefined;

                    if (href === '/app/ai-assistant') {
                        return (
                            <Link
                                key={href}
                                href={href}
                                aria-label={shortTitle}
                                aria-current={ariaCurrent}
                                data-keep-light
                                className={`pointer-events-auto relative z-10 grid size-(--seeker-ai-size) -translate-y-(--seeker-ai-lift) place-items-center self-center justify-self-center rounded-full bg-white p-2 shadow-sm shadow-slate-950/35 inset-ring-2 transition forced-colors:border-2 forced-colors:border-[ButtonText] ${active
                                    ? 'inset-ring-[#1E40AF] dark:inset-ring-[#93C5FD]'
                                    : 'inset-ring-[#2563EB] hover:inset-ring-[#1E40AF] dark:inset-ring-[#60A5FA] dark:hover:inset-ring-[#93C5FD]'}`}
                            >
                                <img src="/images/logos/logo_prosera_ai.svg" alt="" className="size-full object-contain" />
                            </Link>
                        );
                    }

                    return (
                        <Link
                            key={href}
                            href={href}
                            aria-current={ariaCurrent}
                            className={`group pointer-events-auto flex min-h-11 min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-center text-xs leading-none wrap-anywhere transition-colors focus-visible:ring-2 focus-visible:ring-sky-200 focus-visible:ring-inset ${active
                                ? 'font-bold text-white'
                                : 'font-medium text-slate-200 hover:text-white'}`}
                        >
                            <span aria-hidden="true" className={`grid size-8 shrink-0 place-items-center rounded-full transition-colors ${active
                                ? 'bg-brand-cta ring-1 ring-white/25'
                                : 'group-hover:bg-white/10'}`}>
                                <Icon className="size-5" />
                            </span>
                            {shortTitle}
                        </Link>
                    );
                })}
            </div>
        </nav>
    );
}

export function AppHeader({
    isWelcome = false,
    showSeekerBottomNav = false,
}: {
    isWelcome?: boolean;
    showSeekerBottomNav?: boolean;
} = {}): ReactElement {
    const page = usePage();
    const { auth } = page.props as any;
    const user = auth?.user;
    const userRole = user?.role;
    const seekerNotifications = ((page.props as any).seekerNotifications || []) as SeekerNotificationItem[];
    const seekerUnreadCount = Number((page.props as any).seekerUnreadNotificationsCount || 0);
    const currentUrl = page.url;
    const isWelcomePage = isWelcome || currentUrl === '/' || currentUrl.startsWith('/?');
    const isMessagesPage = currentUrl.startsWith('/messages');
    const getInitials = useInitials();

    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

    const handleSelectSeekerNotif = (notif: SeekerNotificationItem): void => {
        if (!notif.is_read) {
            router.post(`/app/notifications/${notif.id}/read`, {}, { preserveScroll: true });
        }
        router.visit(`/app/notifications?id=${notif.id}`);
    };

    const handleMarkAllSeekerRead = (e: React.MouseEvent): void => {
        e.preventDefault();
        e.stopPropagation();
        router.post('/app/notifications/read-all', {}, { preserveScroll: true });
    };

    // Navigation links per role
    let navLinks: Array<{ title: string; href: string; icon?: any }> = [];

    if (userRole === 'pelamar') {
        navLinks = seekerNavigation;
    } else if (userRole === 'perusahaan') {
        navLinks = isWelcomePage
            ? [{ title: 'Dashboard', href: '/company/dashboard', icon: LayoutGrid }]
            : [
                  { title: 'Beranda', href: '/company/dashboard', icon: LayoutGrid },
                  { title: 'Katalog Lowongan', href: '/jobs', icon: Search },
                  { title: 'Kelola Lowongan', href: '/company/vacancies', icon: Briefcase },
                  { title: 'Pelamar Masuk', href: '/company/applications', icon: Users },
                  { title: 'Profil Perusahaan', href: '/company/profile', icon: Building2 },
              ];
    } else if (userRole === 'admin') {
        navLinks = isWelcomePage
            ? [{ title: 'Dashboard', href: '/admin/dashboard', icon: LayoutGrid }]
            : [
                  { title: 'Dashboard', href: '/admin/dashboard', icon: LayoutGrid },
                  { title: 'Kelola Pengguna', href: '/admin/users', icon: Users },
                  { title: 'Verifikasi Perusahaan', href: '/admin/companies/verification', icon: ShieldCheck },
                  { title: 'Kelola Lowongan', href: '/admin/vacancies', icon: Briefcase },
                  { title: 'Laporan & Statistik', href: '/admin/reports', icon: ChartBar },
                  { title: 'Katalog Lowongan', href: '/jobs', icon: Search },
              ];
    } else {
        navLinks = [
            { title: 'Beranda', href: '/', icon: LayoutGrid },
            { title: 'Cari Kerja', href: '/jobs', icon: Search },
            { title: 'AI Career Assistant', href: '/app/ai-assistant', icon: Sparkles },
        ];
    }

    const isActive = (href: string): boolean => {
        if (href === '/') return currentUrl === '/';
        if (href === '/app/dashboard') {
            return currentUrl === '/app/dashboard' || currentUrl === '/';
        }
        return currentUrl.startsWith(href);
    };

    return (
        <header className="sticky top-0 z-40 w-full shrink-0 border-b border-[#D1D5DB] bg-white/95 backdrop-blur-md dark:border-[#2B3750] dark:bg-[#0A0F1A]/95">
            <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
                {/* Left: Logo */}
                <div className={`flex items-center gap-6 ${showSeekerBottomNav ? 'min-w-0 md:shrink-0' : 'shrink-0'}`}>
                    <Link href="/" className="flex min-w-0 items-center gap-2">
                        <BrandLogo
                            surface="auto"
                            alt="Prosera - Profesi Setara, Portal Karier Inklusif"
                            className="h-8 sm:h-9 w-auto object-contain"
                        />
                    </Link>
                </div>

                {/* Middle: Desktop Navigation Links */}
                <nav className="hidden md:flex items-center gap-8 h-16">
                    {navLinks.map((link) => {
                        const active = isActive(link.href);
                        return (
                            <Link
                                key={link.href}
                                href={link.href}
                                className={`inline-flex items-center text-sm transition select-none ${
                                    active
                                        ? 'font-bold text-[#1D4ED8] border-b-2 border-[#1D4ED8] h-16 pt-0.5 dark:text-[#60A5FA] dark:border-[#60A5FA]'
                                        : 'font-medium text-[#4B5563] hover:text-[#111827] h-16 pt-0.5 border-b-2 border-transparent dark:text-slate-300 dark:hover:text-white'
                                }`}
                            >
                                {link.title}
                            </Link>
                        );
                    })}
                </nav>

                {/* Right: User Profile & Quick Actions */}
                <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
                    {user ? (
                        <>
                            {/* Notification Bell Dropdown (Matches Admin & Company mini list) */}
                            <DropdownMenu modal={false}>
                                <DropdownMenuTrigger asChild>
                                    <button
                                        type="button"
                                        className="relative flex h-10 w-10 items-center justify-center rounded-full text-[#4B5563] hover:bg-slate-100 hover:text-[#111827] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white"
                                        aria-label="Buka notifikasi"
                                    >
                                        <Bell className="h-5 w-5" />
                                        {seekerUnreadCount > 0 && (
                                            <span className="absolute top-1.5 right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white shadow-sm ring-2 ring-white">
                                                {seekerUnreadCount > 9 ? '9+' : seekerUnreadCount}
                                            </span>
                                        )}
                                    </button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent
                                    align="end"
                                    sideOffset={8}
                                    className="w-80 sm:w-96 rounded-2xl border border-[#D1D5DB] dark:border-[#2B3750] p-0 shadow-2xl z-50 bg-white dark:bg-[#131B2E]"
                                >
                                    {/* Header */}
                                    <div className="flex items-center justify-between border-b border-slate-100 dark:border-[#2B3750] px-4 py-3">
                                        <div className="flex items-center gap-2">
                                            <span className="font-bold text-sm text-[#111827] dark:text-white">Notifikasi</span>
                                            {seekerUnreadCount > 0 && (
                                                <span className="rounded-full bg-[#EEF2FF] dark:bg-[#172554] px-2 py-0.5 text-[10px] font-bold text-[#1D4ED8] dark:text-[#60A5FA]">
                                                    {seekerUnreadCount} Baru
                                                </span>
                                            )}
                                        </div>
                                        {seekerUnreadCount > 0 && (
                                            <button
                                                type="button"
                                                onClick={handleMarkAllSeekerRead}
                                                className="flex items-center gap-1 text-[11px] font-bold text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer"
                                            >
                                                <CheckCheck className="h-3.5 w-3.5" />
                                                Tandai dibaca
                                            </button>
                                        )}
                                    </div>

                                    {/* Mini List */}
                                    <div className="max-h-80 overflow-y-auto divide-y divide-slate-50 dark:divide-white/5">
                                        {seekerNotifications.length === 0 ? (
                                            <div className="py-8 text-center text-slate-400">
                                                <Bell className="mx-auto h-7 w-7 text-slate-300 dark:text-slate-600 stroke-[1.5]" />
                                                <p className="mt-2 text-xs font-medium">Tidak ada notifikasi baru</p>
                                            </div>
                                        ) : (
                                            seekerNotifications.map((notif) => {
                                                const companyInitials = (notif.company_name || 'MB').substring(0, 2).toUpperCase();
                                                const isInterview = notif.status === 'interview';
                                                const isHired = notif.status === 'hired';
                                                const isRejected = notif.status === 'rejected';

                                                const iconBg = isInterview
                                                    ? 'bg-[#F0FDF4] border-[#DCFCE7] text-[#16A36B] dark:bg-emerald-950/40 dark:border-emerald-900/40 dark:text-emerald-400'
                                                    : isHired
                                                    ? 'bg-[#EBF5FA] border-[#D0E5F0] text-[#123B5D] dark:bg-blue-950/40 dark:border-blue-900/40 dark:text-[#38BDF8]'
                                                    : isRejected
                                                    ? 'bg-[#FEE2E2] border-rose-200 text-[#B91C1C] dark:bg-rose-950/40 dark:border-rose-900/40 dark:text-rose-400'
                                                    : 'bg-[#EBF5FA] border-[#D0E5F0] text-[#1674D1] dark:bg-blue-950/40 dark:border-blue-900/40 dark:text-[#38BDF8]';

                                                return (
                                                    <div
                                                        key={notif.id}
                                                        onClick={() => handleSelectSeekerNotif(notif)}
                                                        className={`flex cursor-pointer items-start gap-3 p-3.5 transition hover:bg-slate-50 dark:hover:bg-white/5 ${
                                                            notif.is_read ? 'opacity-75' : 'bg-blue-50/25 dark:bg-[#0B1E48]/40'
                                                        }`}
                                                    >
                                                        <div
                                                            className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border text-xs font-extrabold overflow-hidden ${iconBg}`}
                                                        >
                                                            {notif.company_logo ? (
                                                                <>
                                                                    <img
                                                                        src={notif.company_logo}
                                                                        alt={notif.company_name}
                                                                        className="h-full w-full object-cover object-center"
                                                                        onError={(e) => {
                                                                            (e.currentTarget as HTMLElement).style.display = 'none';
                                                                            (e.currentTarget.nextElementSibling as HTMLElement)?.classList.remove('hidden');
                                                                        }}
                                                                    />
                                                                    <span className="hidden flex h-full w-full items-center justify-center">
                                                                        {companyInitials}
                                                                    </span>
                                                                </>
                                                            ) : isRejected ? (
                                                                <X className="h-4 w-4 stroke-[2.5]" />
                                                            ) : isInterview || isHired ? (
                                                                companyInitials
                                                            ) : (
                                                                <MessageSquare className="h-4 w-4" />
                                                            )}
                                                        </div>
                                                        <div className="min-w-0 flex-1">
                                                            <div className="flex items-center justify-between gap-1">
                                                                <p
                                                                    className={`text-xs truncate ${
                                                                        notif.is_read
                                                                            ? 'font-medium text-slate-700 dark:text-slate-300'
                                                                            : 'font-bold text-[#102B4B] dark:text-white'
                                                                    }`}
                                                                >
                                                                    {notif.title}
                                                                </p>
                                                                {!notif.is_read && (
                                                                    <span className="h-2 w-2 shrink-0 rounded-full bg-[#1674D1] dark:bg-[#38BDF8]" />
                                                                )}
                                                            </div>
                                                            <p className="text-[11px] font-semibold text-[#102B4B] dark:text-slate-200 truncate mt-0.5">
                                                                {notif.company_name}
                                                            </p>
                                                            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1 leading-snug">
                                                                {notif.message}
                                                            </p>
                                                            <span className="mt-1 block text-[10px] text-slate-400">
                                                                {notif.time_ago}
                                                            </span>
                                                        </div>
                                                    </div>
                                                );
                                            })
                                        )}
                                    </div>

                                    {/* Footer */}
                                    <Link
                                        href="/app/notifications"
                                        className="block border-t border-slate-100 dark:border-white/10 bg-slate-50/70 dark:bg-[#050E2E] p-3 text-center text-xs font-bold text-[#1674D1] dark:text-[#38BDF8] transition hover:bg-blue-50/50 dark:hover:bg-white/5 rounded-b-2xl"
                                    >
                                        Lihat Semua Notifikasi
                                    </Link>
                                </DropdownMenuContent>
                            </DropdownMenu>

                            {/* Messages Icon */}
                            <Link
                                href="/messages"
                                className={`${showSeekerBottomNav ? 'hidden md:flex' : 'flex'} h-10 w-10 items-center justify-center rounded-full text-[#64748B] hover:bg-slate-100 hover:text-[#123B5D] transition dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white`}
                                aria-label="Buka percakapan pesan"
                            >
                                <Mail className="h-5 w-5" />
                            </Link>

                            {/* Move accessibility controls into header on chat pages so floating FAB never covers the Send button */}
                            {isMessagesPage && <AccessibilityToolbar variant="header" showMovedNotice />}

                            {/* User Avatar & Info Dropdown */}
                            <div className="relative">
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <button
                                        type="button"
                                        className="flex items-center gap-1.5 sm:gap-2.5 p-1 sm:pl-2 sm:pr-2.5 rounded-full hover:bg-slate-50 transition border border-transparent hover:border-[#E2E8F0] min-h-[44px] dark:hover:bg-white/10 dark:hover:border-white/15"
                                        aria-label="Buka menu akun"
                                    >
                                        <Avatar className="h-8 w-8 overflow-hidden rounded-full border border-slate-200 bg-white dark:border-white/20">
                                            {user.avatar || (user as any).company_profile?.logo_url ? (
                                                <AvatarImage
                                                    src={user.avatar || (user as any).company_profile?.logo_url}
                                                    alt={user.name}
                                                    className="h-full w-full object-cover object-center"
                                                />
                                            ) : null}
                                            <AvatarFallback className="bg-[#0F172A] dark:bg-[#2563EB] text-white text-xs font-bold">
                                                {getInitials(user.name)}
                                            </AvatarFallback>
                                        </Avatar>

                                        <div className={`hidden flex-col text-left ${showSeekerBottomNav ? 'md:flex' : 'sm:flex'}`}>
                                            <span className="text-xs font-bold text-[#102B4B] dark:text-white leading-tight">
                                                {user.name}
                                            </span>
                                            <span className="text-[10px] text-[#64748B] dark:text-slate-400 capitalize leading-tight">
                                                {userRole === 'pelamar' ? 'Pelamar' : userRole === 'perusahaan' ? 'Perusahaan' : 'Admin'}
                                            </span>
                                        </div>

                                        <ChevronDown className={`hidden size-3.5 text-slate-400 ${showSeekerBottomNav ? 'md:block' : 'sm:block'}`} />
                                    </button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent className="w-64 max-w-[calc(100vw-2rem)] rounded-xl shadow-lg border border-[#E2E8F0] p-1.5" align="end">
                                    <DropdownMenuLabel className="p-2 min-w-0">
                                        <div className="truncate font-bold text-xs text-[#102B4B] dark:text-slate-100" title={user.name}>
                                            {user.name}
                                        </div>
                                        <div className="truncate text-[11px] font-normal text-slate-500 dark:text-slate-400" title={user.email}>
                                            {user.email}
                                        </div>
                                    </DropdownMenuLabel>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuGroup>
                                        {userRole === 'pelamar' && (
                                            <>
                                                <DropdownMenuItem asChild>
                                                    <Link href="/app/profile" className="cursor-pointer text-xs flex items-center gap-2 py-2">
                                                        <User className="h-4 w-4 text-slate-500" />
                                                        Profil Saya
                                                    </Link>
                                                </DropdownMenuItem>
                                                <DropdownMenuItem asChild>
                                                    <Link href="/app/favorites" className="cursor-pointer text-xs flex items-center gap-2 py-2">
                                                        <Bookmark className="h-4 w-4 text-slate-500" />
                                                        Lowongan Favorit
                                                    </Link>
                                                </DropdownMenuItem>
                                            </>
                                        )}
                                        {userRole === 'perusahaan' && (
                                            <DropdownMenuItem asChild>
                                                <Link href="/company/profile" className="cursor-pointer text-xs flex items-center gap-2 py-2">
                                                    <Building2 className="h-4 w-4 text-slate-500" />
                                                    Profil Perusahaan
                                                </Link>
                                            </DropdownMenuItem>
                                        )}
                                        <DropdownMenuItem asChild>
                                            <Link href="/settings/profile" className="cursor-pointer text-xs flex items-center gap-2 py-2">
                                                <Settings className="h-4 w-4 text-slate-500" />
                                                Pengaturan Akun
                                            </Link>
                                        </DropdownMenuItem>
                                    </DropdownMenuGroup>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem asChild>
                                        <Link
                                            href="/logout"
                                            method="post"
                                            as="button"
                                            className="w-full cursor-pointer text-xs flex items-center gap-2 py-2 text-rose-600 hover:text-rose-700"
                                        >
                                            <LogOut className="h-4 w-4" />
                                            Keluar (Logout)
                                        </Link>
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                            <PasswordSetupNotice />
                            </div>
                        </>
                    ) : (
                        <div className="flex items-center gap-2.5">
                            <Link
                                href="/login"
                                className="rounded-xl border border-[#D1D5DB] bg-white px-5 py-2 text-xs sm:text-sm font-semibold text-[#111827] hover:bg-slate-50 transition min-h-[40px] flex items-center dark:border-[#2B3750] dark:bg-transparent dark:text-white dark:hover:bg-white/10"
                            >
                                Masuk
                            </Link>
                            <Link
                                href="/register"
                                className="rounded-xl bg-brand-cta px-5 py-2 text-xs sm:text-sm font-bold text-white shadow-sm transition min-h-[40px] flex items-center"
                            >
                                Daftar
                            </Link>
                        </div>
                    )}

                    {/* Mobile Hamburger Button */}
                    {!showSeekerBottomNav && (
                        <button
                            type="button"
                            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                            className="flex md:hidden h-10 w-10 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10"
                            aria-label="Buka menu navigasi"
                        >
                            {isMobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
                        </button>
                    )}
                </div>
            </div>

            {/* Mobile Drawer Navigation */}
            {!showSeekerBottomNav && isMobileMenuOpen && (
                <div className="md:hidden border-t border-[#D1D5DB] bg-white px-4 py-4 space-y-2 dark:border-[#2B3750] dark:bg-[#0A0F1A]">
                    {navLinks.map((link) => {
                        const active = isActive(link.href);
                        return (
                            <Link
                                key={link.href}
                                href={link.href}
                                onClick={() => setIsMobileMenuOpen(false)}
                                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition ${
                                    active
                                        ? 'bg-[#EEF2FF] text-[#1D4ED8] dark:bg-[#172554] dark:text-[#60A5FA]'
                                        : 'text-[#4B5563] hover:bg-slate-50 hover:text-[#111827] dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white'
                                }`}
                            >
                                {link.icon && <link.icon className="h-4 w-4" />}
                                <span>{link.title}</span>
                            </Link>
                        );
                    })}
                </div>
            )}
        </header>
    );
}
