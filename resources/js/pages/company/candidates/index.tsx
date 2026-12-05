import { useState, type ReactElement } from 'react';
import CompanyLayout from '@/layouts/company-layout';
import { Head, Link, router } from '@inertiajs/react';
import { TableRowsSkeleton } from '@/components/ui/page-skeletons';
import { useNavigationLoading } from '@/hooks/use-navigation-loading';
import {
    Accessibility,
    ArrowRight,
    Award,
    Brain,
    Briefcase,
    CheckCircle2,
    Download,
    Ear,
    ExternalLink,
    Eye,
    EyeOff,
    FileText,
    Globe2,
    GraduationCap,
    Info,
    Layers,
    Linkedin,
    Mail,
    MapPin,
    MoreHorizontal,
    Phone,
    Search,
    Sparkles,
    User,
    UserCheck,
    Users,
    X,
} from 'lucide-react';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface ApplicationHistoryItem {
    id: number;
    vacancy_title: string;
    status_label: string;
    status_color: string;
    applied_at: string;
}

interface CandidateItem {
    id: number;
    profile_id: number;
    name: string;
    avatar: string | null;
    initials: string;
    color: string;
    education: string;
    current_job_title: string;
    applied_position: string;
    applications_count: number;
    applications_history: ApplicationHistoryItem[];
    skills: string[];
    skills_more_count: number;
    disability_type: string;
    is_disabled: boolean;
    status: string;
    status_label: string;
    status_color: string;
    email?: string;
    phone?: string;
    domicile?: string;
    bio?: string;
    linkedin_url?: string | null;
    portfolio_url?: string | null;
    cv_url?: string | null;
    all_skills?: string[];
    applied_at?: string;
    notes?: string;
}

interface StatsData {
    total_candidates: number;
    disability_talents: number;
    disability_pct: number;
    cv_received: number;
    cv_pct: number;
    potential_talents: number;
    potential_pct: number;
    diversity: {
        netra: number;
        netra_pct: number;
        rungu: number;
        rungu_pct: number;
        fisik: number;
        fisik_pct: number;
        other_disability: number;
        other_disability_pct: number;
        non_disability: number;
        non_disability_pct: number;
    };
}

interface RecentTalentItem {
    id: number;
    name: string;
    role: string;
    applications_count: number;
    time: string;
    disability_type: string;
}

interface PaginationLink {
    url: string | null;
    label: string;
    active: boolean;
}

interface Props {
    candidates: CandidateItem[];
    stats: StatsData;
    vacancies: Array<{ id: number; title: string }>;
    availableSkills?: string[];
    recentTalents?: RecentTalentItem[];
    filters: {
        search?: string;
        vacancy?: string;
        skill?: string;
        status?: string;
        disability?: string;
    };
    pagination: {
        current_page: number;
        last_page: number;
        total: number;
        from: number;
        to: number;
        links: PaginationLink[];
    };
}

export default function CandidatesIndex({
    candidates,
    stats,
    vacancies,
    availableSkills = [],
    recentTalents = [],
    filters,
    pagination,
}: Props): ReactElement {
    const [search, setSearch] = useState<string>(filters.search || '');
    const [vacancyFilter, setVacancyFilter] = useState<string>(filters.vacancy || 'all');
    const [skillFilter, setSkillFilter] = useState<string>(filters.skill || 'all');
    const [statusFilter, setStatusFilter] = useState<string>(filters.status || 'all');
    const [disabilityFilter, setDisabilityFilter] = useState<string>(filters.disability || 'all');
    const [quickViewCandidate, setQuickViewCandidate] = useState<CandidateItem | null>(null);
    const isFilteringCandidates = useNavigationLoading({ pathPrefix: '/company/candidates' });

    const buildQuery = (overrides: Record<string, string | number | undefined> = {}) => ({
        search: search || undefined,
        vacancy: vacancyFilter !== 'all' ? vacancyFilter : undefined,
        skill: skillFilter !== 'all' ? skillFilter : undefined,
        status: statusFilter !== 'all' ? statusFilter : undefined,
        disability: disabilityFilter !== 'all' ? disabilityFilter : undefined,
        ...overrides,
    });

    const handleSearchSubmit = (e?: React.FormEvent): void => {
        if (e) e.preventDefault();
        router.get('/company/candidates', buildQuery(), {
            preserveState: true,
            preserveScroll: true,
        });
    };

    const handleFilterChange = (type: string, value: string): void => {
        if (type === 'vacancy') setVacancyFilter(value);
        if (type === 'skill') setSkillFilter(value);
        if (type === 'status') setStatusFilter(value);
        if (type === 'disability') setDisabilityFilter(value);

        router.get(
            '/company/candidates',
            buildQuery({ [type]: value !== 'all' ? value : undefined }),
            { preserveState: true, preserveScroll: true }
        );
    };

    const resetFilters = (): void => {
        setSearch('');
        setVacancyFilter('all');
        setSkillFilter('all');
        setStatusFilter('all');
        setDisabilityFilter('all');
        router.get('/company/candidates', {}, { preserveState: true, preserveScroll: true });
    };

    const renderAccessibilityIcon = (disabilityStr: string): ReactElement => {
        const lower = disabilityStr.toLowerCase();
        if (lower.includes('kursi roda') || lower.includes('fisik') || lower.includes('daksa')) {
            return <Accessibility className="h-3.5 w-3.5 text-[#1769E0] dark:text-[#38BDF8] shrink-0" />;
        }
        if (lower.includes('rungu') || lower.includes('telinga') || lower.includes('wicara')) {
            return <Ear className="h-3.5 w-3.5 text-cyan-700 dark:text-cyan-300 shrink-0" />;
        }
        if (lower.includes('netra') || lower.includes('mata') || lower.includes('vision') || lower.includes('buta')) {
            return <EyeOff className="h-3.5 w-3.5 text-amber-600 dark:text-amber-300 shrink-0" />;
        }
        if (lower.includes('neuro') || lower.includes('autis') || lower.includes('adhd') || lower.includes('mental') || lower.includes('intelektual')) {
            return <Brain className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-300 shrink-0" />;
        }
        return <User className="h-3.5 w-3.5 text-slate-400 dark:text-slate-300 shrink-0" />;
    };

    // Donut chart segments for Talent Diversity
    const circumference = 2 * Math.PI * 38;
    const totalCount = stats.total_candidates;
    const div = stats.diversity;

    const fisikDash = totalCount > 0 ? (div.fisik / totalCount) * circumference : 0;
    const runguDash = totalCount > 0 ? (div.rungu / totalCount) * circumference : 0;
    const netraDash = totalCount > 0 ? (div.netra / totalCount) * circumference : 0;
    const otherDash = totalCount > 0 ? (div.other_disability / totalCount) * circumference : 0;
    const nonDisDash = totalCount > 0 ? (div.non_disability / totalCount) * circumference : 0;

    const fisikOffset = 0;
    const runguOffset = -fisikDash;
    const netraOffset = -(fisikDash + runguDash);
    const otherOffset = -(fisikDash + runguDash + netraDash);
    const nonDisOffset = -(fisikDash + runguDash + netraDash + otherDash);

    const hasActiveFilters = Boolean(
        search || vacancyFilter !== 'all' || skillFilter !== 'all' || statusFilter !== 'all' || disabilityFilter !== 'all'
    );

    return (
        <CompanyLayout>
            <Head title="Database Kandidat (Talent Pool) - Prosera Perusahaan" />

            <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 space-y-6">
                {/* Header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 dark:bg-blue-950/50 border border-blue-100 dark:border-blue-900/40 px-2.5 py-0.5 text-[11px] font-bold text-[#1769E0] dark:text-[#38BDF8] mb-2">
                            <Sparkles className="h-3 w-3" />
                            <span>Talent Pool Perusahaan</span>
                        </div>
                        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#102B4B] dark:text-white">
                            Database Kandidat
                        </h1>
                        <p className="mt-1 text-xs sm:text-sm text-slate-500 font-medium dark:text-slate-300">
                            Profil unik talenta yang pernah melamar di perusahaan Anda. Saring berdasarkan keahlian, aksesibilitas, dan riwayat lamaran.
                        </p>
                    </div>

                    <Link
                        href="/company/applications"
                        className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#071336] px-4 text-xs font-bold text-[#102B4B] dark:text-white shadow-xs hover:bg-slate-50 dark:hover:bg-white/10 transition shrink-0"
                    >
                        <Layers className="h-4 w-4 text-[#1769E0] dark:text-[#38BDF8]" />
                        <span>Kelola Proses Lamaran Masuk</span>
                        <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                    </Link>
                </div>

                {/* 4 Talent Pool KPI Cards */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition hover:shadow-md dark:border-white/10 dark:bg-[#071336]">
                        <div className="flex items-center justify-between">
                            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-[#1769E0] dark:bg-blue-950/60 dark:text-[#38BDF8]">
                                <Users className="h-6 w-6" />
                            </div>
                            <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-[#1769E0] dark:bg-blue-950/50 dark:text-[#38BDF8]">
                                Profil Unik
                            </span>
                        </div>
                        <div className="mt-4">
                            <p className="text-xs font-semibold text-slate-500 dark:text-slate-300">Total Talenta Unik</p>
                            <p className="mt-1 text-2xl font-black text-[#102B4B] dark:text-white">
                                {stats.total_candidates.toLocaleString('id-ID')}
                            </p>
                            <p className="mt-1 text-[11px] text-slate-400 font-medium">
                                Individu terdaftar di talent pool
                            </p>
                        </div>
                    </div>

                    <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition hover:shadow-md dark:border-white/10 dark:bg-[#071336]">
                        <div className="flex items-center justify-between">
                            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E0F9FB] text-[#023D87] dark:bg-cyan-950/50 dark:text-cyan-300">
                                <Accessibility className="h-6 w-6" />
                            </div>
                            <span className="rounded-full bg-[#E0F9FB] px-2.5 py-0.5 text-[11px] font-bold text-[#023D87] dark:bg-cyan-950/50 dark:text-cyan-300">
                                {stats.disability_pct}% Pool
                            </span>
                        </div>
                        <div className="mt-4">
                            <p className="text-xs font-semibold text-slate-500 dark:text-slate-300">Talenta Disabilitas</p>
                            <p className="mt-1 text-2xl font-black text-[#102B4B] dark:text-white">
                                {stats.disability_talents.toLocaleString('id-ID')}
                            </p>
                            <p className="mt-1 text-[11px] text-slate-400 font-medium">
                                Profil dengan ragam disabilitas
                            </p>
                        </div>
                    </div>

                    <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition hover:shadow-md dark:border-white/10 dark:bg-[#071336]">
                        <div className="flex items-center justify-between">
                            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
                                <FileText className="h-6 w-6" />
                            </div>
                            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
                                {stats.cv_pct}% Siap
                            </span>
                        </div>
                        <div className="mt-4">
                            <p className="text-xs font-semibold text-slate-500 dark:text-slate-300">CV & Portofolio Siap</p>
                            <p className="mt-1 text-2xl font-black text-[#102B4B] dark:text-white">
                                {stats.cv_received.toLocaleString('id-ID')}
                            </p>
                            <p className="mt-1 text-[11px] text-slate-400 font-medium">
                                Berkas CV atau portofolio tersedia
                            </p>
                        </div>
                    </div>

                    <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition hover:shadow-md dark:border-white/10 dark:bg-[#071336]">
                        <div className="flex items-center justify-between">
                            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400">
                                <Award className="h-6 w-6" />
                            </div>
                            <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-700 dark:bg-amber-950/50 dark:text-amber-400">
                                {stats.potential_pct}% Pool
                            </span>
                        </div>
                        <div className="mt-4">
                            <p className="text-xs font-semibold text-slate-500 dark:text-slate-300">Potensial / Lulus Seleksi</p>
                            <p className="mt-1 text-2xl font-black text-[#102B4B] dark:text-white">
                                {stats.potential_talents.toLocaleString('id-ID')}
                            </p>
                            <p className="mt-1 text-[11px] text-slate-400 font-medium">
                                Pernah mencapai wawancara atau diterima
                            </p>
                        </div>
                    </div>
                </div>

                {/* Main Content Layout */}
                <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
                    {/* Left Column: Unique Talents Table */}
                    <div className="xl:col-span-8 space-y-4">
                        {/* Search and Talent Pool Filters */}
                        <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#071336] space-y-3">
                            <div className="flex flex-col gap-3 md:flex-row md:items-center">
                                <form onSubmit={handleSearchSubmit} className="relative flex-1">
                                    <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                    <input
                                        type="text"
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                        onKeyDown={(e) => e.key === 'Enter' && handleSearchSubmit()}
                                        placeholder="Cari nama talenta, domisili, pendidikan, atau keahlian..."
                                        className="h-10 w-full rounded-xl border border-slate-200 pl-10 pr-4 text-xs font-medium text-slate-800 placeholder-slate-400 focus:border-[#1769E0] focus:outline-none focus:ring-1 focus:ring-[#1769E0] dark:border-white/10 dark:bg-[#050E2E] dark:text-white dark:placeholder:text-slate-400"
                                    />
                                </form>

                                <button
                                    type="button"
                                    onClick={() => handleSearchSubmit()}
                                    className="h-10 rounded-xl bg-[#1769E0] px-4 text-xs font-bold text-white hover:bg-[#1258c2] transition shrink-0 cursor-pointer"
                                >
                                    Cari Talenta
                                </button>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                                {/* Filter Keahlian (Talent Pool specific) */}
                                <select
                                    value={skillFilter}
                                    onChange={(e) => handleFilterChange('skill', e.target.value)}
                                    className="h-9 max-w-[175px] truncate rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-xs font-semibold text-slate-700 focus:border-[#1769E0] focus:outline-none dark:border-white/10 dark:bg-[#050E2E] dark:text-slate-200"
                                >
                                    <option value="all">Semua Keahlian</option>
                                    {availableSkills.map((sk) => (
                                        <option key={sk} value={sk}>
                                            Skill: {sk}
                                        </option>
                                    ))}
                                </select>

                                {/* Filter Disabilitas */}
                                <select
                                    value={disabilityFilter}
                                    onChange={(e) => handleFilterChange('disability', e.target.value)}
                                    className="h-9 max-w-[190px] truncate rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-xs font-semibold text-slate-700 focus:border-[#1769E0] focus:outline-none dark:border-white/10 dark:bg-[#050E2E] dark:text-slate-200"
                                >
                                    <option value="all">Semua Profil Disabilitas</option>
                                    <option value="fisik">Disabilitas Fisik (Kursi Roda)</option>
                                    <option value="rungu">Tunarungu / Wicara</option>
                                    <option value="netra">Tunanetra (Low Vision / Buta)</option>
                                    <option value="intelektual">Disabilitas Intelektual</option>
                                    <option value="mental">Neurodivergent / Mental</option>
                                    <option value="non_disability">Non-Disabilitas</option>
                                </select>

                                {/* Filter Riwayat Seleksi */}
                                <select
                                    value={statusFilter}
                                    onChange={(e) => handleFilterChange('status', e.target.value)}
                                    className="h-9 max-w-[190px] truncate rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-xs font-semibold text-slate-700 focus:border-[#1769E0] focus:outline-none dark:border-white/10 dark:bg-[#050E2E] dark:text-slate-200"
                                >
                                    <option value="all">Semua Riwayat Seleksi</option>
                                    <option value="lulus_seleksi">Pernah Lulus Seleksi</option>
                                    <option value="dalam_proses">Sedang Diproses</option>
                                    <option value="seleksi_admin">Baru Melamar</option>
                                    <option value="ditolak">Silver Medalist (Pernah Ditolak)</option>
                                </select>

                                {/* Filter Lowongan yang Pernah Dilamar */}
                                <select
                                    value={vacancyFilter}
                                    onChange={(e) => handleFilterChange('vacancy', e.target.value)}
                                    className="h-9 max-w-[190px] truncate rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-xs font-semibold text-slate-700 focus:border-[#1769E0] focus:outline-none dark:border-white/10 dark:bg-[#050E2E] dark:text-slate-200"
                                >
                                    <option value="all">Semua Posisi Dilamar</option>
                                    {vacancies.map((v) => (
                                        <option key={v.id} value={v.id}>
                                            {v.title}
                                        </option>
                                    ))}
                                </select>

                                {hasActiveFilters && (
                                    <button
                                        type="button"
                                        onClick={resetFilters}
                                        className="inline-flex h-9 items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition dark:border-white/10 dark:bg-[#050E2E] dark:text-slate-300"
                                        title="Reset Filter"
                                    >
                                        <X className="h-3.5 w-3.5" />
                                        <span>Reset</span>
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* Talent Pool Table */}
                        <div className="rounded-2xl border border-slate-100 bg-white shadow-sm overflow-hidden dark:border-white/10 dark:bg-[#071336]">
                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr className="border-b border-slate-100 bg-slate-50/60 text-xs font-semibold text-slate-500 dark:border-white/10 dark:bg-[#050E2E] dark:text-slate-200">
                                            <th className="py-3.5 pl-4 pr-2.5">Talenta</th>
                                            <th className="py-3.5 px-2.5">Keahlian Utama</th>
                                            <th className="py-3.5 px-2.5">Profil Aksesibilitas</th>
                                            <th className="py-3.5 px-2.5">Riwayat di Perusahaan</th>
                                            <th className="py-3.5 pl-2.5 pr-4 w-[88px] text-center">Aksi</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 text-xs dark:divide-white/10">
                                        {isFilteringCandidates ? (
                                            <TableRowsSkeleton rows={5} cols={5} hasAvatar />
                                        ) : candidates.length > 0 ? (
                                            candidates.map((c) => (
                                                <tr
                                                    key={c.profile_id}
                                                    className="transition hover:bg-slate-50/70 dark:hover:bg-[#0E2254]"
                                                >
                                                    {/* Talenta */}
                                                    <td className="py-4 pl-4 pr-2.5">
                                                        <div className="flex items-center gap-3">
                                                            <div className="relative h-10 w-10 shrink-0 rounded-full overflow-hidden border border-slate-200 shadow-sm">
                                                                {c.avatar ? (
                                                                    <img
                                                                        src={c.avatar}
                                                                        alt={c.name}
                                                                        loading="lazy"
                                                                        decoding="async"
                                                                        className="h-full w-full object-cover"
                                                                        onError={(e) => {
                                                                            (e.target as HTMLElement).style.display = 'none';
                                                                            const fallback = (e.target as HTMLElement).parentElement?.querySelector('.table-avatar-fallback') as HTMLElement;
                                                                            if (fallback) fallback.style.display = 'flex';
                                                                        }}
                                                                    />
                                                                ) : null}
                                                                <div
                                                                    className={`table-avatar-fallback ${c.avatar ? 'hidden' : 'flex'} h-full w-full items-center justify-center text-xs font-black shadow-sm ${c.color}`}
                                                                >
                                                                    {c.initials}
                                                                </div>
                                                            </div>
                                                            <div className="min-w-0">
                                                                <Link
                                                                    href={`/company/candidates/${c.id}`}
                                                                    className="font-bold text-[#102B4B] hover:text-[#1769E0] hover:underline dark:text-white dark:hover:text-[#38BDF8] block truncate max-w-[175px]"
                                                                    title={c.name}
                                                                >
                                                                    {c.name}
                                                                </Link>
                                                                <p className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-300">
                                                                    <GraduationCap className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                                                                    <span className="truncate max-w-[165px]" title={c.education}>
                                                                        {c.education}
                                                                    </span>
                                                                </p>
                                                                {c.domicile && c.domicile !== '-' && (
                                                                    <p className="mt-0.5 flex items-center gap-1 text-[10px] text-slate-400">
                                                                        <MapPin className="h-3 w-3 shrink-0" />
                                                                        <span className="truncate max-w-[165px]">{c.domicile}</span>
                                                                    </p>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </td>

                                                    {/* Keahlian Utama */}
                                                    <td className="py-4 px-2.5">
                                                        {c.skills.length > 0 ? (
                                                            <div className="flex flex-wrap items-center gap-1">
                                                                {c.skills.map((skill, sIdx) => (
                                                                    <span
                                                                        key={sIdx}
                                                                        className="rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-[#1769E0] dark:bg-blue-950/60 dark:text-[#38BDF8]"
                                                                    >
                                                                        {skill}
                                                                    </span>
                                                                ))}
                                                                {c.skills_more_count > 0 && (
                                                                    <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                                                        +{c.skills_more_count}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        ) : (
                                                            <span className="text-[11px] text-slate-400 italic">Belum diisi</span>
                                                        )}
                                                    </td>

                                                    {/* Profil Aksesibilitas */}
                                                    <td className="py-4 px-2.5">
                                                        <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-700 dark:text-slate-200">
                                                            {renderAccessibilityIcon(c.disability_type)}
                                                            <span className="truncate max-w-[140px]" title={c.disability_type}>
                                                                {c.disability_type}
                                                            </span>
                                                        </div>
                                                    </td>

                                                    {/* Riwayat di Perusahaan */}
                                                    <td className="py-4 px-2.5">
                                                        <div className="space-y-1">
                                                            <div className="flex items-center gap-1.5 flex-wrap">
                                                                <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 dark:bg-white/10 px-2 py-0.5 text-[10px] font-extrabold text-slate-700 dark:text-slate-200">
                                                                    <Briefcase className="h-3 w-3 text-slate-500" />
                                                                    {c.applications_count} Lamaran
                                                                </span>
                                                                <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold ${c.status_color}`}>
                                                                    {c.status_label}
                                                                </span>
                                                            </div>
                                                            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[190px]" title={c.applied_position}>
                                                                Terbaru: <strong className="text-slate-700 dark:text-slate-200">{c.applied_position}</strong>
                                                            </p>
                                                        </div>
                                                    </td>

                                                    {/* Aksi */}
                                                    <td className="py-4 pl-2.5 pr-4 text-center">
                                                        <div className="inline-flex items-center justify-center gap-1">
                                                            <button
                                                                type="button"
                                                                onClick={() => setQuickViewCandidate(c)}
                                                                title="Lihat Profil"
                                                                aria-label={`Lihat profil ${c.name}`}
                                                                className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-[#1D4ED8] hover:bg-[#1D4ED8] hover:text-white transition border border-blue-100 dark:bg-blue-950/60 dark:text-[#60A5FA] dark:border-blue-900/50 dark:hover:bg-[#1D4ED8] dark:hover:text-white cursor-pointer"
                                                            >
                                                                <Eye className="h-4 w-4" aria-hidden="true" />
                                                            </button>

                                                            <DropdownMenu>
                                                                <DropdownMenuTrigger asChild>
                                                                    <button
                                                                        type="button"
                                                                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition cursor-pointer"
                                                                        title="Opsi Lainnya"
                                                                    >
                                                                        <MoreHorizontal className="h-4 w-4" />
                                                                    </button>
                                                                </DropdownMenuTrigger>
                                                                <DropdownMenuContent align="end" className="w-56 rounded-2xl border border-slate-100 bg-white p-1.5 shadow-xl">
                                                                    <DropdownMenuItem asChild>
                                                                        <Link
                                                                            href={`/company/candidates/${c.id}`}
                                                                            className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 hover:bg-blue-50 hover:text-[#1769E0]"
                                                                        >
                                                                            <FileText className="h-4 w-4 text-[#1769E0]" />
                                                                            <span>Buka Profil & CV Lengkap</span>
                                                                        </Link>
                                                                    </DropdownMenuItem>
                                                                    <DropdownMenuItem asChild>
                                                                        <Link
                                                                            href={`/company/applications?search=${encodeURIComponent(c.name)}`}
                                                                            className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 hover:bg-blue-50 hover:text-[#1769E0]"
                                                                        >
                                                                            <Layers className="h-4 w-4 text-[#008899]" />
                                                                            <span>Kelola di Lamaran Masuk</span>
                                                                        </Link>
                                                                    </DropdownMenuItem>
                                                                    {c.cv_url && (
                                                                        <DropdownMenuItem asChild>
                                                                            <a
                                                                                href={c.cv_url}
                                                                                target="_blank"
                                                                                rel="noopener noreferrer"
                                                                                className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 hover:bg-blue-50 hover:text-[#1769E0]"
                                                                            >
                                                                                <Download className="h-4 w-4 text-emerald-600" />
                                                                                <span>Unduh CV Talenta</span>
                                                                            </a>
                                                                        </DropdownMenuItem>
                                                                    )}
                                                                </DropdownMenuContent>
                                                            </DropdownMenu>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))
                                        ) : (
                                            <tr>
                                                <td colSpan={5} className="py-14 text-center text-xs font-semibold text-slate-400">
                                                    Belum ada profil talenta yang sesuai dengan filter pencarian.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>

                            {/* Pagination Footer */}
                            <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-5 py-3.5 sm:flex-row text-xs text-slate-500 font-medium">
                                <p>
                                    Menampilkan {pagination.from}–{pagination.to} dari {pagination.total.toLocaleString('id-ID')} talenta unik
                                </p>

                                {pagination.last_page > 1 && (
                                    <div className="flex items-center gap-1">
                                        {pagination.links.map((link, idx) => (
                                            <Link
                                                key={idx}
                                                href={link.url ?? '#'}
                                                preserveScroll
                                                dangerouslySetInnerHTML={{ __html: link.label }}
                                                className={`flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-xs font-bold transition ${
                                                    link.active
                                                        ? 'bg-[#1769E0] text-white shadow-sm'
                                                        : link.url
                                                        ? 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                                                        : 'border border-slate-100 bg-slate-50 text-slate-300 pointer-events-none'
                                                }`}
                                            />
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Right Column: Talent Diversity Donut & Recent Pool */}
                    <div className="xl:col-span-4 space-y-6">
                        <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#071336]">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-1.5">
                                    <h3 className="text-sm font-bold text-[#102B4B] dark:text-white">
                                        Sebaran Ragam Talenta
                                    </h3>
                                    <Info className="h-3.5 w-3.5 text-slate-400" />
                                </div>
                            </div>

                            <div className="mt-5 flex flex-col items-center">
                                <div className="relative flex h-44 w-44 items-center justify-center">
                                    <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                                        <circle
                                            cx="50"
                                            cy="50"
                                            r="38"
                                            fill="transparent"
                                            stroke="#EEF2F6"
                                            strokeWidth="14"
                                            className="stroke-[#EEF2F6] dark:stroke-[#1E2B4D]"
                                        />
                                        {totalCount > 0 && (
                                            <>
                                                {fisikDash > 0 && (
                                                    <circle cx="50" cy="50" r="38" fill="transparent" stroke="#1769E0" strokeWidth="14" strokeDasharray={`${fisikDash} ${circumference}`} strokeDashoffset={fisikOffset} />
                                                )}
                                                {runguDash > 0 && (
                                                    <circle cx="50" cy="50" r="38" fill="transparent" stroke="#00BFD1" strokeWidth="14" strokeDasharray={`${runguDash} ${circumference}`} strokeDashoffset={runguOffset} />
                                                )}
                                                {netraDash > 0 && (
                                                    <circle cx="50" cy="50" r="38" fill="transparent" stroke="#F59E0B" strokeWidth="14" strokeDasharray={`${netraDash} ${circumference}`} strokeDashoffset={netraOffset} />
                                                )}
                                                {otherDash > 0 && (
                                                    <circle cx="50" cy="50" r="38" fill="transparent" stroke="#10B981" strokeWidth="14" strokeDasharray={`${otherDash} ${circumference}`} strokeDashoffset={otherOffset} />
                                                )}
                                                {nonDisDash > 0 && (
                                                    <circle cx="50" cy="50" r="38" fill="transparent" stroke="#94A3B8" strokeWidth="14" strokeDasharray={`${nonDisDash} ${circumference}`} strokeDashoffset={nonDisOffset} />
                                                )}
                                            </>
                                        )}
                                    </svg>
                                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                                        <p className="text-xl font-extrabold text-[#102B4B] dark:text-white">
                                            {totalCount.toLocaleString('id-ID')}
                                        </p>
                                        <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                                            Talenta Unik
                                        </p>
                                    </div>
                                </div>

                                <div className="mt-5 w-full space-y-2.5 text-xs font-semibold">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <span className="h-2.5 w-2.5 rounded-full bg-[#1769E0]" />
                                            <span className="text-slate-600 dark:text-slate-300">Disabilitas Fisik</span>
                                        </div>
                                        <span className="text-slate-900 dark:text-white">{div.fisik} ({div.fisik_pct}%)</span>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <span className="h-2.5 w-2.5 rounded-full bg-[#00BFD1]" />
                                            <span className="text-slate-600 dark:text-slate-300">Tunarungu / Wicara</span>
                                        </div>
                                        <span className="text-slate-900 dark:text-white">{div.rungu} ({div.rungu_pct}%)</span>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                                            <span className="text-slate-600 dark:text-slate-300">Tunanetra</span>
                                        </div>
                                        <span className="text-slate-900 dark:text-white">{div.netra} ({div.netra_pct}%)</span>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                                            <span className="text-slate-600 dark:text-slate-300">Intelektual / Mental</span>
                                        </div>
                                        <span className="text-slate-900 dark:text-white">{div.other_disability} ({div.other_disability_pct}%)</span>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <span className="h-2.5 w-2.5 rounded-full bg-slate-400" />
                                            <span className="text-slate-600 dark:text-slate-300">Non-Disabilitas</span>
                                        </div>
                                        <span className="text-slate-900 dark:text-white">{div.non_disability} ({div.non_disability_pct}%)</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#071336]">
                            <div className="flex items-center justify-between">
                                <h3 className="text-sm font-bold text-[#102B4B] dark:text-white">
                                    Talenta Terbaru di Pool
                                </h3>
                                <Link
                                    href="/company/applications"
                                    className="inline-flex items-center gap-1 text-xs font-bold text-[#1769E0] hover:underline dark:text-[#38BDF8]"
                                >
                                    <span>Lamaran Masuk</span>
                                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                                </Link>
                            </div>

                            <div className="mt-4 space-y-3.5">
                                {recentTalents.length > 0 ? (
                                    recentTalents.map((t) => (
                                        <Link
                                            key={t.id}
                                            href={`/company/candidates/${t.id}`}
                                            className="flex items-start gap-3 rounded-xl p-1.5 -mx-1.5 hover:bg-slate-50 dark:hover:bg-white/5 transition"
                                        >
                                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#1769E0] dark:bg-blue-950/60 dark:text-[#38BDF8]">
                                                <UserCheck className="h-4 w-4" />
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                                                    {t.name}
                                                </p>
                                                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                                    {t.role} • {t.applications_count} lamaran
                                                </p>
                                            </div>
                                            <span className="text-[10px] font-medium text-slate-400 shrink-0">{t.time}</span>
                                        </Link>
                                    ))
                                ) : (
                                    <div className="py-6 text-center text-xs font-semibold text-slate-400">
                                        Belum ada talenta di pool perusahaan.
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Quick View Modal Detail Profil & Riwayat Lamaran Talenta */}
            {quickViewCandidate && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in"
                    onClick={() => setQuickViewCandidate(null)}
                >
                    <div
                        className="relative w-full max-w-2xl rounded-3xl bg-white shadow-2xl border border-slate-100 overflow-hidden animate-in zoom-in-95 dark:border-white/10 dark:bg-[#071336]"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 bg-slate-50/70 dark:border-white/10 dark:bg-[#050E2E]">
                            <div className="flex items-center gap-2">
                                <Users className="h-5 w-5 text-[#1769E0] dark:text-[#38BDF8]" />
                                <h3 className="text-base font-extrabold text-[#102B4B] dark:text-white">
                                    Profil Talenta & Riwayat Lamaran
                                </h3>
                            </div>
                            <button
                                type="button"
                                onClick={() => setQuickViewCandidate(null)}
                                className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition cursor-pointer"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
                            <div className="flex items-center gap-4">
                                <div className="relative h-16 w-16 shrink-0 rounded-full overflow-hidden border-2 border-blue-100 shadow-sm">
                                    {quickViewCandidate.avatar ? (
                                        <img
                                            src={quickViewCandidate.avatar}
                                            alt={quickViewCandidate.name}
                                            className="h-full w-full object-cover"
                                        />
                                    ) : (
                                        <div className={`flex h-full w-full items-center justify-center text-base font-black ${quickViewCandidate.color}`}>
                                            {quickViewCandidate.initials}
                                        </div>
                                    )}
                                </div>
                                <div className="min-w-0 flex-1">
                                    <h4 className="text-lg font-black text-[#102B4B] dark:text-white">{quickViewCandidate.name}</h4>
                                    <p className="text-xs font-semibold text-[#1769E0] dark:text-[#38BDF8]">{quickViewCandidate.current_job_title}</p>
                                    <p className="text-xs font-medium text-slate-600 mt-0.5 dark:text-slate-300">{quickViewCandidate.education}</p>
                                    <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                                        {quickViewCandidate.email && (
                                            <span className="flex items-center gap-1">
                                                <Mail className="h-3.5 w-3.5 text-slate-400" />
                                                {quickViewCandidate.email}
                                            </span>
                                        )}
                                        {quickViewCandidate.phone && (
                                            <span className="flex items-center gap-1">
                                                <Phone className="h-3.5 w-3.5 text-slate-400" />
                                                {quickViewCandidate.phone}
                                            </span>
                                        )}
                                        {quickViewCandidate.domicile && (
                                            <span className="flex items-center gap-1">
                                                <MapPin className="h-3.5 w-3.5 text-slate-400" />
                                                {quickViewCandidate.domicile}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Bio */}
                            {quickViewCandidate.bio && (
                                <div className="rounded-2xl border border-blue-100 bg-blue-50/40 p-4 dark:border-blue-900/50 dark:bg-blue-950/40">
                                    <span className="text-xs font-bold text-[#102B4B] block mb-1 dark:text-white">Ringkasan Profil:</span>
                                    <p className="text-xs text-slate-600 leading-relaxed italic dark:text-slate-300">
                                        "{quickViewCandidate.bio}"
                                    </p>
                                </div>
                            )}

                            {/* External Links & Accessibility */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                                <div className="rounded-2xl border border-slate-100 p-4 space-y-2 bg-slate-50/40 dark:border-white/10 dark:bg-[#050E2E]">
                                    <span className="font-bold text-slate-700 block dark:text-white">Profil Aksesibilitas</span>
                                    <div className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
                                        {renderAccessibilityIcon(quickViewCandidate.disability_type)}
                                        <span>{quickViewCandidate.disability_type}</span>
                                    </div>
                                    <p className="text-[11px] text-slate-500">
                                        Status Terakhir: <strong className="text-slate-700 dark:text-slate-200">{quickViewCandidate.status_label}</strong>
                                    </p>
                                </div>

                                <div className="rounded-2xl border border-slate-100 p-4 space-y-2 bg-slate-50/40 dark:border-white/10 dark:bg-[#050E2E]">
                                    <span className="font-bold text-slate-700 block dark:text-white">Tautan Portofolio & LinkedIn</span>
                                    <div className="flex flex-wrap gap-2">
                                        {quickViewCandidate.linkedin_url ? (
                                            <a
                                                href={quickViewCandidate.linkedin_url}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-200 px-2.5 py-1 text-[11px] font-bold text-[#1769E0] hover:bg-blue-50"
                                            >
                                                <Linkedin className="h-3 w-3" /> LinkedIn <ExternalLink className="h-2.5 w-2.5" />
                                            </a>
                                        ) : null}
                                        {quickViewCandidate.portfolio_url ? (
                                            <a
                                                href={quickViewCandidate.portfolio_url}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-200 px-2.5 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-50"
                                            >
                                                <Globe2 className="h-3 w-3" /> Portofolio <ExternalLink className="h-2.5 w-2.5" />
                                            </a>
                                        ) : null}
                                        {!quickViewCandidate.linkedin_url && !quickViewCandidate.portfolio_url && (
                                            <span className="text-[11px] text-slate-400 italic">Belum menambahkan tautan eksternal</span>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* All Applications History at This Company */}
                            <div className="rounded-2xl border border-slate-100 p-4 space-y-2.5 bg-white dark:border-white/10 dark:bg-[#050E2E]">
                                <span className="text-xs font-bold text-slate-800 dark:text-white block">
                                    Riwayat Lamaran di Perusahaan ({quickViewCandidate.applications_count} posisi)
                                </span>
                                <div className="divide-y divide-slate-100 dark:divide-white/10">
                                    {quickViewCandidate.applications_history.map((hist) => (
                                        <div key={hist.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                                            <div>
                                                <Link
                                                    href={`/company/candidates/${hist.id}`}
                                                    className="font-bold text-[#102B4B] hover:text-[#1769E0] hover:underline dark:text-white"
                                                >
                                                    {hist.vacancy_title}
                                                </Link>
                                                <p className="text-[11px] text-slate-400">Dilamar: {hist.applied_at}</p>
                                            </div>
                                            <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold ${hist.status_color}`}>
                                                {hist.status_label}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Skills */}
                            {quickViewCandidate.all_skills && quickViewCandidate.all_skills.length > 0 && (
                                <div>
                                    <span className="text-xs font-bold text-slate-700 block mb-2 dark:text-white">Keahlian & Kemampuan:</span>
                                    <div className="flex flex-wrap gap-1.5">
                                        {quickViewCandidate.all_skills.map((s, idx) => (
                                            <span key={idx} className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-[#1769E0] dark:bg-blue-950/60 dark:text-[#38BDF8]">
                                                {s}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-6 py-4 bg-slate-50/70 dark:border-white/10 dark:bg-[#050E2E]">
                            <button
                                type="button"
                                onClick={() => setQuickViewCandidate(null)}
                                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 transition cursor-pointer"
                            >
                                Tutup
                            </button>
                            <div className="flex flex-wrap items-center gap-2">
                                {quickViewCandidate.cv_url && (
                                    <a
                                        href={quickViewCandidate.cv_url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 shadow-sm transition"
                                    >
                                        <Download className="h-3.5 w-3.5 text-[#1769E0]" />
                                        <span>Unduh CV</span>
                                    </a>
                                )}
                                <Link
                                    href={`/company/applications?search=${encodeURIComponent(quickViewCandidate.name)}`}
                                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 shadow-sm transition"
                                >
                                    <Layers className="h-3.5 w-3.5 text-[#1769E0]" />
                                    <span>Proses Lamaran</span>
                                </Link>
                                <Link
                                    href={`/company/candidates/${quickViewCandidate.id}`}
                                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#1769E0] px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 shadow-sm transition"
                                >
                                    <span>Profil & CV Lengkap</span>
                                    <ArrowRight className="h-3.5 w-3.5" />
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </CompanyLayout>
    );
}
