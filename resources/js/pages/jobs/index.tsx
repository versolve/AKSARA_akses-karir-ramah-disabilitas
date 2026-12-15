import { MotionCard } from '@/components/motion/MotionPrimitives';
import { TimeAgo } from '@/components/time-ago';
import { JobListSkeleton } from '@/components/ui/page-skeletons';
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetFooter,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from '@/components/ui/sheet';
import { useNavigationLoading } from '@/hooks/use-navigation-loading';
import AppLayout from '@/layouts/app-layout';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    Accessibility,
    ArrowRight,
    Bookmark,
    Briefcase,
    Building2,
    Calendar,
    CheckCircle2,
    Clock,
    Compass,
    DollarSign,
    Filter,
    GraduationCap,
    MapPin,
    RotateCcw,
    Search,
    Sparkles,
    Star,
    Users,
    Volume2,
    VolumeX,
    X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactElement } from 'react';

interface AccessibilityItem {
    id: number;
    accommodation_type: string;
    description?: string;
}

interface CompanyItem {
    id: number;
    company_name: string;
    industry?: string;
    logo_url?: string | null;
    logo_path?: string | null;
}

interface VacancyItem {
    id: number;
    title: string;
    slug: string;
    description: string;
    job_type: string;
    work_model: string;
    location: string;
    salary_min?: number;
    salary_max?: number;
    is_salary_public: boolean;
    experience_level: string;
    requirements?: any;
    skills_required?: any;
    deadline?: string;
    created_at: string;
    time_ago?: string;
    company_profile?: CompanyItem | null;
    accessibilities: AccessibilityItem[];
    is_for_disability?: boolean;
    is_profile_match?: boolean;
}

function parseSkillList(skills: unknown): string[] {
    if (!skills) return [];
    if (Array.isArray(skills)) {
        return skills
            .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
            .map((s) => (s.length > 24 ? s.substring(0, 22) + '...' : s));
    }
    if (typeof skills === 'object') {
        const obj = skills as Record<string, unknown>;

        // 1. If explicit skills array exists, prioritize it
        if (Array.isArray(obj.skills) && obj.skills.length > 0) {
            return obj.skills
                .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
                .map((s) => (s.length > 24 ? s.substring(0, 22) + '...' : s));
        }

        const list: string[] = [];

        // 2. If category exists, use category as a clean tag
        if (typeof obj.category === 'string' && obj.category.trim()) {
            list.push(obj.category.trim());
        }

        // 3. If responsibilities exist, extract clean concise phrases
        if (Array.isArray(obj.responsibilities)) {
            for (const r of obj.responsibilities) {
                if (typeof r === 'string' && r.trim().length > 0) {
                    if (r.length <= 24) {
                        list.push(r.trim());
                    } else {
                        const firstComma = r.indexOf(',');
                        if (firstComma > 3 && firstComma <= 22) {
                            list.push(r.substring(0, firstComma).trim());
                        } else {
                            list.push(r.substring(0, 20) + '...');
                        }
                    }
                }
            }
            return list;
        }

        return Object.values(obj)
            .filter((s): s is string => typeof s === 'string' && s.trim().length > 0 && s.length < 35)
            .map((s) => (s.length > 24 ? s.substring(0, 22) + '...' : s));
    }
    if (typeof skills === 'string') {
        try {
            const parsed = JSON.parse(skills);
            return parseSkillList(parsed);
        } catch {
            return skills.split(',').map((s) => s.trim()).filter(Boolean);
        }
    }
    return [];
}

function parseRequirementsList(reqs: unknown): string[] {
    if (!reqs) return [];
    if (Array.isArray(reqs)) {
        return reqs.filter((r): r is string => typeof r === 'string' && r.trim().length > 0);
    }
    if (typeof reqs === 'string') {
        try {
            const parsed = JSON.parse(reqs);
            return parseRequirementsList(parsed);
        } catch {
            return reqs.split('\n').map((r) => r.trim()).filter(Boolean);
        }
    }
    if (typeof reqs === 'object') {
        return Object.values(reqs as Record<string, unknown>).filter((r): r is string => typeof r === 'string' && r.trim().length > 0);
    }
    return [];
}

interface QuickKeywordItem {
    label: string;
    is_profile: boolean;
    type: 'role' | 'skill' | 'trending';
}

interface ApplicantPreferences {
    is_logged_in: boolean;
    is_job_seeker: boolean;
    candidate_name?: string | null;
    job_title?: string | null;
    profile_skills?: string[];
    quick_keywords?: QuickKeywordItem[];
    has_accommodations?: boolean;
    matched_vacancies_count?: number;
}

interface Props {
    vacancies: {
        data: VacancyItem[];
        total?: number;
        next_page_url?: string | null;
        current_page?: number;
        last_page?: number;
        links: Array<{ url: string | null; label: string; active: boolean }>;
    };
    filters: {
        search?: string;
        work_model?: string;
        job_type?: string;
        accessibility?: string;
        location?: string;
        industry?: string;
        experience_level?: string;
        only_favorites?: boolean;
        recommended?: boolean;
    };
    savedVacancyIds?: number[];
    applicantPreferences?: ApplicantPreferences;
}

const locationOptions = ['Jakarta', 'Bandung', 'Surabaya', 'Yogyakarta', 'Semarang'];
const jobTypeOptions = [
    { id: 'full-time', label: 'Full Time' },
    { id: 'part-time', label: 'Part Time' },
    { id: 'freelance', label: 'Freelance' },
    { id: 'internship', label: 'Magang' },
];
const workModelOptions = [
    { id: 'onsite', label: 'Onsite (Kantor)' },
    { id: 'remote', label: 'Remote (WFH)' },
    { id: 'hybrid', label: 'Hybrid' },
];
const accessibilityOptions = [
    { id: 'ramp_access', label: 'Akses Ram / Kursi Roda' },
    { id: 'screen_reader_software', label: 'Screen Reader Friendly' },
    { id: 'remote_option', label: 'Dapat Bekerja Remote' },
    { id: 'written_communication', label: 'Komunikasi Tertulis' },
];
const mobileFilterFields = [
    { key: 'location', label: 'Lokasi', options: locationOptions.map((city) => ({ id: city, label: city })) },
    { key: 'job_type', label: 'Jenis Pekerjaan', options: jobTypeOptions },
    { key: 'work_model', label: 'Model Kerja', options: workModelOptions },
    { key: 'accessibility', label: 'Akomodasi', options: accessibilityOptions },
    { key: 'industry', label: 'Industri', options: [
        { id: 'Teknologi Informasi', label: 'Teknologi Informasi' },
        { id: 'Layanan Pelanggan', label: 'Layanan Pelanggan' },
        { id: 'Administrasi', label: 'Administrasi & Keuangan' },
        { id: 'Kreatif', label: 'Desain & Kreatif' },
    ] },
] as const;
const mobileFilterToggles = [
    { key: 'recommended', label: 'Rekomendasi profil' },
    { key: 'only_favorites', label: 'Lowongan favorit' },
] as const;

export default function JobsIndex({
    vacancies,
    filters,
    savedVacancyIds = [],
    applicantPreferences,
}: Props): ReactElement {
    const page = usePage();
    const auth = (page.props as any).auth;
    const [savedIds, setSavedIds] = useState<number[]>(savedVacancyIds);
    const [togglingId, setTogglingId] = useState<number | null>(null);
    const [jobItems, setJobItems] = useState<VacancyItem[]>(vacancies.data);
    const [nextPageUrl, setNextPageUrl] = useState<string | null>(vacancies.next_page_url ?? null);
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    const loadMoreSentinelRef = useRef<HTMLDivElement | null>(null);

    const [search, setSearch] = useState(filters.search ?? '');
    const [workModel, setWorkModel] = useState(filters.work_model ?? '');
    const [jobType, setJobType] = useState(filters.job_type ?? '');
    const [accessibility, setAccessibility] = useState(
        filters.accessibility ?? '',
    );
    const [location, setLocation] = useState(filters.location ?? '');
    const [onlyFavorites, setOnlyFavorites] = useState(Boolean(filters.only_favorites));
    const [isRecommended, setIsRecommended] = useState(Boolean(filters.recommended));
    const [speakingJobId, setSpeakingJobId] = useState<number | null>(null);
    const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);
    const [mobileDraft, setMobileDraft] = useState<Props['filters']>({});

    useEffect(() => {
        if (savedVacancyIds) {
            setSavedIds(savedVacancyIds);
        }
    }, [savedVacancyIds]);

    useEffect(() => {
        setSearch(filters.search ?? '');
        setWorkModel(filters.work_model ?? '');
        setJobType(filters.job_type ?? '');
        setAccessibility(filters.accessibility ?? '');
        setLocation(filters.location ?? '');
        setOnlyFavorites(Boolean(filters.only_favorites));
        setIsRecommended(Boolean(filters.recommended));
    }, [filters]);

    const handleToggleFavorite = (e: React.MouseEvent, vacancyId: number): void => {
        e.stopPropagation();
        e.preventDefault();
        if (!auth?.user) {
            router.visit('/login');
            return;
        }
        if (togglingId === vacancyId) return;

        const isSaved = savedIds.includes(vacancyId);
        setSavedIds((prev) =>
            isSaved ? prev.filter((id) => id !== vacancyId) : [...prev, vacancyId]
        );
        setTogglingId(vacancyId);

        router.post(
            `/vacancies/${vacancyId}/favorite`,
            {},
            {
                preserveScroll: true,
                preserveState: true,
                onFinish: () => setTogglingId(null),
            }
        );
    };

    const isFilteringJobs = useNavigationLoading({ pathPrefix: '/jobs' });

    const appliedMobileFilters = {
        search: filters.search,
        location: filters.location,
        job_type: filters.job_type,
        work_model: filters.work_model,
        accessibility: filters.accessibility,
        industry: filters.industry,
        recommended: Boolean(auth?.user && filters.recommended),
        only_favorites: Boolean(auth?.user && ['1', 'true', 'on', 'yes'].includes(String(filters.only_favorites).toLowerCase())),
    };
    const mobileFilterChips = [
        ...mobileFilterFields.flatMap(({ key, options }) => {
            const value = appliedMobileFilters[key];
            return value ? [{ key, label: options.find((option) => option.id === value)?.label ?? value }] : [];
        }),
        ...mobileFilterToggles.filter(({ key }) => appliedMobileFilters[key]),
    ];

    const applyMobileFilters = (values: Props['filters']): void => {
        router.get(
            '/jobs',
            Object.fromEntries(Object.entries(values).filter(([, value]) => value)),
            { preserveState: true },
        );
    };

    useEffect(() => {
        if (!isMobileFilterOpen) return;

        const desktop = window.matchMedia('(min-width: 64rem)');
        const closeOnDesktop = () => {
            if (desktop.matches) setIsMobileFilterOpen(false);
        };
        desktop.addEventListener('change', closeOnDesktop);
        closeOnDesktop();
        return () => desktop.removeEventListener('change', closeOnDesktop);
    }, [isMobileFilterOpen]);

    const activeFiltersCount = [
        Boolean(location),
        Boolean(jobType),
        Boolean(workModel),
        Boolean(accessibility),
        Boolean(onlyFavorites),
        Boolean(isRecommended),
    ].filter(Boolean).length;

    // Quick filter helpers & preferences
    const quickKeywords = applicantPreferences?.quick_keywords ?? [
        { label: 'UI/UX Design', is_profile: false, type: 'trending' as const },
        { label: 'Administrasi', is_profile: false, type: 'trending' as const },
        { label: 'QA Tester', is_profile: false, type: 'trending' as const },
        { label: 'Customer Service', is_profile: false, type: 'trending' as const },
    ];
    const matchedCount = applicantPreferences?.matched_vacancies_count ?? 0;
    const applicantJobTitle = applicantPreferences?.job_title;
    const hasActiveQuickFilters = Boolean(search || isRecommended || workModel);

    // Selected vacancy for right preview column (defaults to first item)
    const [selectedJob, setSelectedJob] = useState<VacancyItem | null>(
        vacancies.data.length > 0 ? vacancies.data[0] : null,
    );

    useEffect(() => {
        if (vacancies.data.length > 0) {
            const exists =
                selectedJob &&
                vacancies.data.some((j) => j.id === selectedJob.id);
            if (!exists) {
                setSelectedJob(vacancies.data[0]);
            }
        } else {
            setSelectedJob(null);
        }
    }, [vacancies.data]);

    useEffect(() => {
        return () => {
            if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
                window.speechSynthesis.cancel();
            }
        };
    }, []);

    const applyFilters = (e?: FormEvent): void => {
        if (e) e.preventDefault();
        router.get(
            '/jobs',
            {
                search: search || undefined,
                work_model: workModel || undefined,
                job_type: jobType || undefined,
                accessibility: accessibility || undefined,
                location: location || undefined,
                only_favorites: onlyFavorites ? true : undefined,
                recommended: isRecommended ? true : undefined,
            },
            { preserveState: true },
        );
    };

    const resetFilters = (): void => {
        setSearch('');
        setWorkModel('');
        setJobType('');
        setAccessibility('');
        setLocation('');
        setOnlyFavorites(false);
        setIsRecommended(false);
        router.get('/jobs');
    };

    const toggleRecommended = (): void => {
        if (!auth?.user) {
            router.visit('/login');
            return;
        }
        const nextVal = !isRecommended;
        setIsRecommended(nextVal);
        router.get(
            '/jobs',
            {
                search: search || undefined,
                work_model: workModel || undefined,
                job_type: jobType || undefined,
                accessibility: accessibility || undefined,
                location: location || undefined,
                only_favorites: onlyFavorites ? true : undefined,
                recommended: nextVal ? true : undefined,
            },
            { preserveState: true }
        );
    };

    const handleKeywordClick = (keyword: string): void => {
        if (search.toLowerCase() === keyword.toLowerCase()) {
            setSearch('');
            router.get(
                '/jobs',
                {
                    search: undefined,
                    work_model: workModel || undefined,
                    job_type: jobType || undefined,
                    accessibility: accessibility || undefined,
                    location: location || undefined,
                    only_favorites: onlyFavorites ? true : undefined,
                    recommended: isRecommended ? true : undefined,
                },
                { preserveState: true }
            );
        } else {
            setSearch(keyword);
            router.get(
                '/jobs',
                {
                    search: keyword,
                    work_model: workModel || undefined,
                    job_type: jobType || undefined,
                    accessibility: accessibility || undefined,
                    location: location || undefined,
                    only_favorites: onlyFavorites ? true : undefined,
                    recommended: isRecommended ? true : undefined,
                },
                { preserveState: true }
            );
        }
    };

    const handleWorkModelClick = (model: string): void => {
        const nextModel = workModel === model ? '' : model;
        setWorkModel(nextModel);
        router.get(
            '/jobs',
            {
                search: search || undefined,
                work_model: nextModel || undefined,
                job_type: jobType || undefined,
                accessibility: accessibility || undefined,
                location: location || undefined,
                only_favorites: onlyFavorites ? true : undefined,
                recommended: isRecommended ? true : undefined,
            },
            { preserveState: true }
        );
    };

    const resetAllQuickFilters = (): void => {
        setSearch('');
        setIsRecommended(false);
        setWorkModel('');
        setJobType('');
        setAccessibility('');
        setLocation('');
        setOnlyFavorites(false);
        router.get('/jobs');
    };

    const handleSpeak = (
        e: React.MouseEvent,
        jobId: number,
        text: string,
    ): void => {
        e.stopPropagation();
        if (typeof window === 'undefined' || !('speechSynthesis' in window))
            return;

        if (speakingJobId === jobId || window.speechSynthesis.speaking) {
            window.speechSynthesis.cancel();
            setSpeakingJobId(null);
            if (speakingJobId === jobId) return;
        }

        window.speechSynthesis.cancel();
        setSpeakingJobId(jobId);

        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'id-ID';
        utterance.onstart = () => setSpeakingJobId(jobId);
        utterance.onend = () => setSpeakingJobId(null);
        utterance.onerror = () => setSpeakingJobId(null);
        window.speechSynthesis.speak(utterance);
    };

    useEffect(() => {
        setJobItems(vacancies.data);
        setNextPageUrl(vacancies.next_page_url ?? null);
        setIsLoadingMore(false);
    }, [vacancies]);

    const loadMoreJobs = useCallback(async () => {
        if (!nextPageUrl || isLoadingMore || typeof window === 'undefined') return;
        setIsLoadingMore(true);

        try {
            const url = new URL(nextPageUrl, window.location.origin);
            url.searchParams.set('load_more', '1');
            const response = await fetch(url.toString(), {
                headers: {
                    Accept: 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                },
            });

            if (!response.ok) {
                setIsLoadingMore(false);
                return;
            }

            const payload = (await response.json()) as {
                data?: VacancyItem[];
                next_page_url?: string | null;
            };

            const incoming = Array.isArray(payload.data) ? payload.data : [];
            setJobItems((prev) => {
                const seen = new Set(prev.map((item) => item.id));
                const uniqueIncoming = incoming.filter((item) => !seen.has(item.id));
                return [...prev, ...uniqueIncoming];
            });
            setNextPageUrl(payload.next_page_url ?? null);
        } catch {
            // Keep current items on transient network failure
        } finally {
            setIsLoadingMore(false);
        }
    }, [nextPageUrl, isLoadingMore]);

    useEffect(() => {
        if (!nextPageUrl || typeof IntersectionObserver === 'undefined') return;
        const sentinel = loadMoreSentinelRef.current;
        if (!sentinel) return;

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0]?.isIntersecting) {
                    void loadMoreJobs();
                }
            },
            { rootMargin: '300px' },
        );

        observer.observe(sentinel);
        return () => observer.disconnect();
    }, [nextPageUrl, loadMoreJobs]);

    useEffect(() => {
        if (typeof window === 'undefined' || CSS.supports('animation-timeline', 'scroll()')) {
            return;
        }
        const scrollers = Array.from(document.querySelectorAll<HTMLElement>('.scroll-fade-y'));
        const update = (el: HTMLElement): void => {
            el.classList.toggle('more-start', el.scrollTop > 2);
            el.classList.toggle('more-end', el.scrollTop + el.clientHeight < el.scrollHeight - 2);
        };
        const listeners = scrollers.map((el) => {
            update(el);
            const handler = (): void => update(el);
            el.addEventListener('scroll', handler, { passive: true });
            return () => el.removeEventListener('scroll', handler);
        });
        return () => listeners.forEach((cleanup) => cleanup());
    }, [selectedJob?.id, isMobileFilterOpen]);

    const totalCount = vacancies.total ?? jobItems.length;

    return (
        <AppLayout>
            <Head title="Cari Kerja - Lowongan Inklusif Prosera" />

            <div className="space-y-6 py-6 sm:py-8">
                <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
                    <aside className="hidden overflow-hidden rounded-3xl border border-[#E2E8F0] bg-white shadow-xs lg:sticky lg:top-6 lg:col-span-3 lg:block dark:border-white/10 dark:bg-[#071336]">
                        <div className="scroll-fade-y p-5 lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto">
                            <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-3.5 dark:border-white/10">
                                <div className="flex items-center gap-2">
                                    <Filter className="h-4 w-4 text-[#102B4B] dark:text-white" aria-hidden="true" />
                                    <h2 className="text-sm font-bold text-[#102B4B] dark:text-white">Filter Pencarian</h2>
                                    {activeFiltersCount > 0 && (
                                        <span className="rounded-full bg-[#EBF5FA] px-2 py-0.5 text-[10px] font-bold text-[#123B5D] dark:bg-sky-950/40 dark:text-sky-300">
                                            {activeFiltersCount}
                                        </span>
                                    )}
                                </div>
                                <button
                                    type="button"
                                    onClick={resetFilters}
                                    className="cursor-pointer text-xs font-semibold text-[#1674D1] hover:underline dark:text-sky-400"
                                >
                                    Reset
                                </button>
                            </div>
                            <div className="space-y-5 pt-3.5">
                        {/* 1. Rekomendasi Profil Pelamar */}
                        <div className="rounded-2xl border border-amber-200/80 dark:border-amber-700/40 bg-gradient-to-br from-amber-50/80 via-sky-50/50 to-blue-50/70 dark:from-amber-950/40 dark:via-sky-950/30 dark:to-blue-950/40 p-3.5 shadow-xs space-y-2">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-1.5 text-xs font-bold text-[#102B4B] dark:text-white">
                                    <Sparkles className="h-4 w-4 text-amber-500 fill-amber-400" />
                                    <span>Rekomendasi Profil</span>
                                </div>
                                {matchedCount > 0 && (
                                    <span className="rounded-full bg-amber-100 dark:bg-amber-950/60 dark:border dark:border-amber-800/40 px-2 py-0.5 text-[10px] font-extrabold text-amber-800 dark:text-amber-300">
                                        {matchedCount} Cocok
                                    </span>
                                )}
                            </div>
                            <p className="text-[11px] leading-relaxed text-[#475569] dark:text-slate-300">
                                {applicantJobTitle
                                    ? `Disesuaikan dengan ${applicantJobTitle} & profil akun Anda.`
                                    : 'Disesuaikan dengan keahlian dan profil akun Anda.'}
                            </p>
                            <button
                                type="button"
                                onClick={toggleRecommended}
                                className={`w-full flex items-center justify-center gap-2 rounded-xl py-2 px-3 text-xs font-bold transition shadow-2xs cursor-pointer ${
                                    isRecommended
                                        ? 'bg-brand-cta text-white ring-2 ring-blue-600/40 dark:ring-blue-400/50 shadow-sm'
                                        : 'bg-white dark:bg-[#071336] border border-amber-300 dark:border-amber-700/40 text-[#102B4B] dark:text-white hover:bg-amber-50 dark:hover:bg-amber-950/30 hover:border-[#123B5D]'
                                }`}
                                title={auth?.user ? 'Filter lowongan sesuai profil dan keahlian Anda' : 'Masuk untuk melihat rekomendasi profil Anda'}
                            >
                                <Sparkles className={`h-3.5 w-3.5 ${isRecommended ? 'text-amber-300 fill-amber-300' : 'text-amber-500 fill-amber-400'}`} />
                                <span>{isRecommended ? 'Rekomendasi Aktif' : 'Tampilkan Rekomendasi'}</span>
                            </button>
                        </div>

                        {/* 2. Kata Kunci Sesuai Referensi & Profil Pelamar */}
                        <div>
                            <div className="mb-2 flex items-center justify-between">
                                <span className="flex items-center gap-1.5 text-xs font-bold text-[#102B4B] dark:text-white">
                                    <Search className="h-3.5 w-3.5 text-[#1674D1] dark:text-sky-400" />
                                    Kata Kunci Referensi
                                </span>
                                {search && (
                                    <button
                                        type="button"
                                        onClick={() => handleKeywordClick(search)}
                                        className="text-[10px] font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                                    >
                                        Hapus
                                    </button>
                                )}
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                                {quickKeywords.map((keywordItem) => {
                                    const isSelected = search.toLowerCase() === keywordItem.label.toLowerCase();
                                    return (
                                        <button
                                            key={keywordItem.label}
                                            type="button"
                                            onClick={() => handleKeywordClick(keywordItem.label)}
                                            className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                                                isSelected
                                                    ? 'bg-brand-cta text-white font-bold shadow-2xs'
                                                    : 'bg-[#F8FAFC] dark:bg-white/5 border border-[#E2E8F0] dark:border-white/10 text-[#334155] dark:text-slate-300 hover:border-[#123B5D] hover:bg-[#F0F9FB] dark:hover:bg-white/10'
                                            }`}
                                            title={keywordItem.is_profile ? 'Keahlian dari profil Anda' : 'Kata kunci populer'}
                                        >
                                            {keywordItem.is_profile && (
                                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0" title="Keahlian dari profil Anda" />
                                            )}
                                            <span>{keywordItem.label}</span>
                                            {isSelected && (
                                                <X className="h-3 w-3 ml-0.5 opacity-80" />
                                            )}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Lokasi */}
                        <div>
                            <label
                                htmlFor="filter-location"
                                className="mb-2 flex items-center gap-1.5 text-xs font-bold text-[#102B4B] dark:text-white"
                            >
                                <MapPin className="h-3.5 w-3.5 text-[#1674D1] dark:text-sky-400" />
                                Lokasi
                            </label>
                            <select
                                id="filter-location"
                                value={location}
                                onChange={(e) => {
                                    setLocation(e.target.value);
                                    setSearch(e.target.value);
                                    router.get(
                                        '/jobs',
                                        { search: e.target.value || undefined },
                                        { preserveState: true },
                                    );
                                }}
                                className="w-full rounded-xl border border-[#E2E8F0] dark:border-white/10 bg-[#F8FAFC] dark:bg-[#050E2E] p-2.5 text-xs text-[#102B4B] dark:text-white outline-none focus:border-[#123B5D] focus:bg-white dark:focus:bg-[#071336]"
                            >
                                <option value="" className="dark:bg-[#071336]">Semua Lokasi</option>
                                {locationOptions.map((city) => (
                                    <option key={city} value={city} className="dark:bg-[#071336]">{city}</option>
                                ))}
                            </select>
                        </div>

                        {/* Jenis Pekerjaan */}
                        <div>
                            <span className="mb-2 flex items-center gap-1.5 text-xs font-bold text-[#102B4B] dark:text-white">
                                <Briefcase className="h-3.5 w-3.5 text-[#1674D1] dark:text-sky-400" />
                                Jenis Pekerjaan
                            </span>
                            <div className="space-y-2 text-xs text-[#475569] dark:text-slate-300">
                                {jobTypeOptions.map((item) => (
                                    <label
                                        key={item.id}
                                        className="flex cursor-pointer items-center gap-2.5"
                                    >
                                        <input
                                            type="checkbox"
                                            checked={jobType === item.id}
                                            onChange={() => {
                                                const newType =
                                                    jobType === item.id
                                                        ? ''
                                                        : item.id;
                                                setJobType(newType);
                                                router.get(
                                                    '/jobs',
                                                    {
                                                        job_type:
                                                            newType ||
                                                            undefined,
                                                    },
                                                    { preserveState: true },
                                                );
                                            }}
                                            className="h-4 w-4 rounded border-[#E2E8F0] dark:border-white/20 text-[#123B5D] focus:ring-[#123B5D]"
                                        />
                                        <span>{item.label}</span>
                                    </label>
                                ))}
                            </div>
                        </div>

                        {/* Industri */}
                        <div>
                            <label
                                htmlFor="filter-industry"
                                className="mb-2 flex items-center gap-1.5 text-xs font-bold text-[#102B4B] dark:text-white"
                            >
                                <Building2 className="h-3.5 w-3.5 text-[#1674D1] dark:text-sky-400" />
                                Industri
                            </label>
                            <select
                                id="filter-industry"
                                className="w-full rounded-xl border border-[#E2E8F0] dark:border-white/10 bg-[#F8FAFC] dark:bg-[#050E2E] p-2.5 text-xs text-[#102B4B] dark:text-white outline-none focus:border-[#123B5D] focus:bg-white dark:focus:bg-[#071336]"
                            >
                                <option value="" className="dark:bg-[#071336]">Semua Industri</option>
                                <option value="it" className="dark:bg-[#071336]">Teknologi Informasi</option>
                                <option value="service" className="dark:bg-[#071336]">
                                    Layanan Pelanggan
                                </option>
                                <option value="admin" className="dark:bg-[#071336]">
                                    Administrasi & Keuangan
                                </option>
                                <option value="creative" className="dark:bg-[#071336]">
                                    Desain & Kreatif
                                </option>
                            </select>
                        </div>

                        {/* Aksesibilitas */}
                        <div>
                            <span className="mb-2 flex items-center gap-1.5 text-xs font-bold text-[#102B4B] dark:text-white">
                                <Accessibility className="h-3.5 w-3.5 text-[#1674D1] dark:text-sky-400" />
                                Aksesibilitas
                            </span>
                            <div className="space-y-2 text-xs text-[#475569] dark:text-slate-300">
                                {accessibilityOptions.map((item) => (
                                    <label
                                        key={item.id}
                                        className="flex cursor-pointer items-center gap-2.5"
                                    >
                                        <input
                                            type="checkbox"
                                            checked={accessibility === item.id}
                                            onChange={() => {
                                                const newAcc =
                                                    accessibility === item.id
                                                        ? ''
                                                        : item.id;
                                                setAccessibility(newAcc);
                                                router.get(
                                                    '/jobs',
                                                    {
                                                        accessibility:
                                                            newAcc || undefined,
                                                    },
                                                    { preserveState: true },
                                                );
                                            }}
                                            className="h-4 w-4 rounded border-[#E2E8F0] dark:border-white/20 text-[#123B5D] focus:ring-[#123B5D]"
                                        />
                                        <span>{item.label}</span>
                                    </label>
                                ))}
                            </div>
                        </div>

                        {/* Model Kerja */}
                        <div>
                            <span className="mb-2 flex items-center gap-1.5 text-xs font-bold text-[#102B4B] dark:text-white">
                                <Compass className="h-3.5 w-3.5 text-[#1674D1] dark:text-sky-400" />
                                Model Kerja
                            </span>
                            <div className="space-y-2 text-xs text-[#475569] dark:text-slate-300">
                                {workModelOptions.map((item) => (
                                    <label
                                        key={item.id}
                                        className="flex cursor-pointer items-center gap-2.5"
                                    >
                                        <input
                                            type="checkbox"
                                            checked={workModel === item.id}
                                            onChange={() => {
                                                const newModel =
                                                    workModel === item.id
                                                        ? ''
                                                        : item.id;
                                                setWorkModel(newModel);
                                                router.get(
                                                    '/jobs',
                                                    {
                                                        work_model:
                                                            newModel ||
                                                            undefined,
                                                    },
                                                    { preserveState: true },
                                                );
                                            }}
                                            className="h-4 w-4 rounded border-[#E2E8F0] dark:border-white/20 text-[#123B5D] focus:ring-[#123B5D]"
                                        />
                                        <span>{item.label}</span>
                                    </label>
                                ))}
                            </div>
                        </div>

                        {/* Filter Khusus: Lowongan Favorit Saya (Khusus User Login) */}
                        {auth?.user && (
                            <div className="border-t border-[#F1F5F9] dark:border-white/10 pt-3">
                                <label className="flex cursor-pointer items-center gap-2.5 text-xs font-bold text-[#102B4B] dark:text-white">
                                    <input
                                        type="checkbox"
                                        checked={onlyFavorites}
                                        onChange={(e) => {
                                            setOnlyFavorites(e.target.checked);
                                            router.get(
                                                '/jobs',
                                                {
                                                    search: search || undefined,
                                                    work_model: workModel || undefined,
                                                    job_type: jobType || undefined,
                                                    accessibility: accessibility || undefined,
                                                    only_favorites: e.target.checked ? true : undefined,
                                                },
                                                { preserveState: true },
                                            );
                                        }}
                                        className="h-4 w-4 rounded border-[#E2E8F0] dark:border-white/20 text-[#1769E0] focus:ring-[#1769E0]"
                                    />
                                    <Bookmark className="h-3.5 w-3.5 text-[#1769E0] fill-[#1769E0]" />
                                    <span>Hanya Lowongan Favorit</span>
                                </label>
                            </div>
                        )}

                            </div>
                        </div>
                    </aside>

                    {/* ===================== 2. MIDDLE COLUMN: DAFTAR LOWONGAN (5 COLS) ===================== */}
                    <div className="space-y-4 lg:col-span-5">
                        {/* Title & Subtitle */}
                        <div>
                            <h1 className="text-2xl font-extrabold tracking-tight text-[#102B4B] dark:text-white sm:text-3xl">
                                Cari Pekerjaan
                            </h1>
                            <p className="mt-1 hidden text-xs text-[#64748B] lg:block dark:text-slate-400">
                                Temukan peluang karier yang sesuai dengan minat,
                                keahlian, dan kebutuhanmu.
                            </p>
                        </div>

                        <div className="flex gap-2 lg:hidden">
                            <form
                                role="search"
                                onSubmit={(event) => {
                                    event.preventDefault();
                                    applyMobileFilters({ ...appliedMobileFilters, search: search.trim() });
                                }}
                                className="relative min-w-0 flex-1"
                            >
                                <input
                                    type="search"
                                    enterKeyHint="search"
                                    aria-label="Cari lowongan"
                                    placeholder="Cari lowongan"
                                    value={search}
                                    onChange={(event) => setSearch(event.target.value)}
                                    className="min-h-11 w-full rounded-xl border border-[#E2E8F0] bg-white py-2 pr-11 pl-3 text-base text-[#102B4B] placeholder:text-slate-500 focus-visible:outline-2 focus-visible:outline-[#1674D1] dark:border-white/10 dark:bg-[#071336] dark:text-white dark:placeholder:text-slate-400"
                                />
                                <button
                                    type="submit"
                                    aria-label="Jalankan pencarian"
                                    className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-xl text-[#176C98] focus-visible:outline-2 focus-visible:outline-[#1674D1] dark:text-sky-400"
                                >
                                    <Search className="size-4" aria-hidden="true" />
                                </button>
                            </form>

                            <Sheet open={isMobileFilterOpen} onOpenChange={(open) => {
                                if (open) setMobileDraft({ ...appliedMobileFilters, search: search.trim() });
                                setIsMobileFilterOpen(open);
                            }}>
                                <SheetTrigger asChild>
                                    <button
                                        type="button"
                                        className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-2.5 text-sm font-bold text-[#123B5D] focus-visible:outline-2 focus-visible:outline-[#1674D1] dark:border-white/10 dark:bg-[#071336] dark:text-sky-300"
                                    >
                                        <Filter className="size-4" aria-hidden="true" />
                                        Filter
                                        {mobileFilterChips.length > 0 && (
                                            <span className="rounded-full bg-[#EBF5FA] px-1.5 text-xs text-[#123B5D] dark:bg-sky-950/40 dark:text-sky-300">
                                                {mobileFilterChips.length}<span className="sr-only"> aktif</span>
                                            </span>
                                        )}
                                    </button>
                                </SheetTrigger>
                                <SheetContent side="bottom" className="max-h-[85dvh] gap-0 rounded-t-3xl border-[#E2E8F0] bg-white dark:border-white/15 dark:bg-[#071336] [&>button]:top-2 [&>button]:right-2 [&>button]:grid [&>button]:size-11 [&>button]:place-items-center">
                                    <SheetHeader className="shrink-0 border-b border-[#E2E8F0] pr-14 text-left dark:border-white/10">
                                        <SheetTitle>Filter Pencarian</SheetTitle>
                                        <SheetDescription className="sr-only">Pilih filter dan terapkan untuk memperbarui hasil pencarian.</SheetDescription>
                                    </SheetHeader>
                                    <form
                                        className="flex min-h-0 flex-1 flex-col"
                                        onSubmit={(event) => {
                                            event.preventDefault();
                                            applyMobileFilters(mobileDraft);
                                            setIsMobileFilterOpen(false);
                                        }}
                                    >
                                        <div className="min-h-0 space-y-4 overflow-y-auto overscroll-contain p-4">
                                            {mobileFilterFields.map(({ key, label, options }) => (
                                                <label key={key} className="block space-y-1.5 text-sm font-semibold text-[#102B4B] dark:text-white">
                                                    <span>{label}</span>
                                                    <select
                                                        value={mobileDraft[key] ?? ''}
                                                        onChange={(event) => setMobileDraft({ ...mobileDraft, [key]: event.target.value })}
                                                        className="min-h-11 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 text-base font-normal focus-visible:outline-2 focus-visible:outline-[#1674D1] dark:border-white/15 dark:bg-[#050E2E]"
                                                    >
                                                        <option value="">Semua</option>
                                                        {mobileDraft[key] && !options.some(({ id }) => id === mobileDraft[key]) && (
                                                            <option value={mobileDraft[key]}>{mobileDraft[key]}</option>
                                                        )}
                                                        {options.map(({ id, label: optionLabel }) => (
                                                            <option key={id} value={id}>{optionLabel}</option>
                                                        ))}
                                                    </select>
                                                </label>
                                            ))}

                                            {auth?.user ? mobileFilterToggles.map(({ key, label }) => (
                                                <label key={key} className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm font-semibold text-[#102B4B] dark:text-white">
                                                    <input
                                                        type="checkbox"
                                                        checked={Boolean(mobileDraft[key])}
                                                        onChange={(event) => setMobileDraft({ ...mobileDraft, [key]: event.target.checked })}
                                                        className="size-4 rounded border-[#94A3B8] accent-[#123B5D]"
                                                    />
                                                    {label}
                                                </label>
                                            )) : (
                                                <Link href="/login" className="inline-flex min-h-11 items-center text-sm font-semibold text-[#1674D1] dark:text-sky-400">
                                                    Masuk untuk rekomendasi profil
                                                </Link>
                                            )}

                                            {quickKeywords.length > 0 && (
                                                <fieldset>
                                                    <legend className="mb-2 text-sm font-semibold text-[#102B4B] dark:text-white">Saran kata kunci</legend>
                                                    <div className="flex flex-wrap gap-1.5">
                                                        {quickKeywords.map(({ label }) => {
                                                            const active = mobileDraft.search?.toLowerCase() === label.toLowerCase();
                                                            return (
                                                                <button
                                                                    key={label}
                                                                    type="button"
                                                                    aria-pressed={active}
                                                                    onClick={() => setMobileDraft({ ...mobileDraft, search: active ? '' : label })}
                                                                    className={`min-h-11 rounded-full border px-2.5 text-xs font-semibold ${active
                                                                        ? 'border-blue-700 dark:border-blue-400 bg-brand-cta text-white'
                                                                        : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#334155] dark:border-white/15 dark:bg-white/5 dark:text-slate-200'}`}
                                                                >
                                                                    {label}
                                                                </button>
                                                            );
                                                        })}
                                                    </div>
                                                </fieldset>
                                            )}
                                        </div>
                                        <SheetFooter className="grid shrink-0 grid-cols-2 gap-2 border-t border-[#E2E8F0] pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] dark:border-white/10">
                                            <button
                                                type="button"
                                                onClick={() => setMobileDraft({ search: mobileDraft.search })}
                                                className="min-h-11 rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm font-bold text-[#123B5D] dark:border-white/15 dark:bg-[#071336] dark:text-white"
                                            >
                                                Reset
                                            </button>
                                            <button
                                                type="submit"
                                                disabled={isFilteringJobs}
                                                className="min-h-11 rounded-xl bg-brand-cta px-3 text-sm font-bold text-white disabled:opacity-60"
                                            >
                                                Terapkan
                                            </button>
                                        </SheetFooter>
                                    </form>
                                </SheetContent>
                            </Sheet>
                        </div>

                        {/* Search Input Bar */}
                        <form
                            onSubmit={applyFilters}
                            className="relative hidden items-center lg:flex"
                        >
                            <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="cari nama pekerjaan, perusahaan, atau kata kunci..."
                                className="min-h-[46px] w-full rounded-2xl border border-[#E2E8F0] dark:border-white/10 bg-white dark:bg-[#071336] py-3 pr-24 pl-10 text-xs text-[#102B4B] dark:text-white transition outline-none placeholder:text-slate-400 focus:border-[#123B5D] focus:ring-2 focus:ring-[#123B5D]/20 sm:text-sm"
                            />
                            <button
                                type="submit"
                                className="absolute right-1.5 cursor-pointer rounded-xl bg-brand-cta px-5 py-2 text-xs font-bold text-white transition"
                            >
                                Cari
                            </button>
                        </form>

                        {mobileFilterChips.length > 0 && (
                            <div role="group" aria-label="Filter aktif" className="flex flex-wrap gap-1.5 lg:hidden">
                                {mobileFilterChips.map(({ key, label }) => (
                                    <button
                                        key={key}
                                        type="button"
                                        aria-label={`Hapus filter ${label}`}
                                        disabled={isFilteringJobs}
                                        onClick={() => applyMobileFilters({ ...appliedMobileFilters, [key]: undefined })}
                                        className="inline-flex min-h-11 max-w-full items-center gap-1.5 rounded-full bg-[#EBF5FA] px-2.5 text-xs font-semibold text-[#123B5D] focus-visible:outline-2 focus-visible:outline-[#1674D1] disabled:opacity-60 dark:bg-sky-950/40 dark:text-sky-300"
                                    >
                                        <span className="min-w-0 wrap-anywhere text-left">{label}</span>
                                        <X className="size-3.5 shrink-0" aria-hidden="true" />
                                    </button>
                                ))}
                            </div>
                        )}

                        {/* Banner Notifikasi saat Rekomendasi Profil Aktif */}
                        {isRecommended && (
                            <div className="hidden items-center justify-between rounded-2xl bg-gradient-to-r from-amber-50/90 via-sky-50/80 to-blue-50/90 dark:from-amber-950/40 dark:via-sky-950/30 dark:to-blue-950/40 p-3 border border-amber-200/80 dark:border-amber-700/40 text-xs lg:flex">
                                <div className="flex items-center gap-2">
                                    <Sparkles className="h-4 w-4 text-amber-600 shrink-0 fill-amber-500" />
                                    <span className="text-[#102B4B] dark:text-white font-medium">
                                        Menampilkan lowongan yang dicocokkan dengan <strong>profil & keahlian Anda</strong> {applicantJobTitle ? `(${applicantJobTitle})` : ''}.
                                    </span>
                                </div>
                                <button
                                    type="button"
                                    onClick={toggleRecommended}
                                    className="shrink-0 text-xs font-bold text-[#1674D1] dark:text-sky-400 hover:underline cursor-pointer ml-2"
                                >
                                    Tampilkan Semua
                                </button>
                            </div>
                        )}

                        {/* Count & Sorting Bar */}
                        <div className="flex items-center justify-between pt-1 text-xs">
                            <span className="font-bold text-[#102B4B] dark:text-white">
                                <strong className="font-extrabold">
                                    {totalCount}
                                </strong>{' '}
                                lowongan ditemukan
                            </span>
                            <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                                <span className="hidden lg:inline">Urutan:</span>
                                <select aria-label="Urutan lowongan" className="min-h-11 cursor-pointer border-none bg-transparent p-0 text-xs font-bold text-[#102B4B] dark:text-white outline-none lg:min-h-0">
                                    <option value="newest" className="dark:bg-[#071336]">Terbaru</option>
                                    <option value="relevant" className="dark:bg-[#071336]">
                                        Paling Relevan
                                    </option>
                                </select>
                            </div>
                        </div>

                        {/* Vacancy Cards List */}
                        {isFilteringJobs ? (
                            <JobListSkeleton count={4} />
                        ) : jobItems.length === 0 ? (
                            <div className="rounded-3xl border border-dashed border-[#E2E8F0] dark:border-white/10 bg-white dark:bg-[#071336] p-12 text-center text-xs text-slate-400 dark:text-slate-500">
                                Tidak ada lowongan yang sesuai kriteria filter.
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {jobItems.map((job, idx) => {
                                    const isSelected =
                                        selectedJob?.id === job.id;

                                    return (
                                        <MotionCard
                                            key={job.id}
                                            index={idx}
                                            immediate={idx < 4 || idx >= 12}
                                            onClick={() => {
                                                setSelectedJob(job);
                                                if (
                                                    typeof window !==
                                                        'undefined' &&
                                                    window.innerWidth < 1024
                                                ) {
                                                    router.visit(
                                                        `/jobs/${job.slug}`,
                                                    );
                                                }
                                            }}
                                            data-tts-card="job"
                                            data-tts-text={`Lowongan: ${job.title} di ${job.company_profile?.company_name || 'Perusahaan'}. Lokasi: ${job.location}, ${job.job_type}, ${job.work_model}. ${job.is_featured ? 'Lowongan Unggulan. ' : ''}${job.is_for_disability !== false ? 'Ramah Disabilitas. ' : 'Terbuka Umum. '}${job.is_profile_match ? 'Sesuai Profil Anda. ' : ''}${parseSkillList(job.skills_required).length > 0 ? `Keahlian: ${parseSkillList(job.skills_required).join(', ')}. ` : ''}${job.time_ago ? `Diunggah ${job.time_ago}.` : ''}`}
                                            className={`relative cursor-pointer rounded-2xl border bg-white dark:bg-[#071336] p-4 transition sm:p-5 overflow-hidden ${
                                                isSelected
                                                    ? 'border-[#20B8C1] shadow-md ring-2 ring-[#20B8C1]/30'
                                                    : 'border-[#E2E8F0] dark:border-white/10 shadow-2xs hover:border-slate-300 dark:hover:border-white/20'
                                            }`}
                                        >
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="flex items-start gap-3">
                                                    {/* Company Logo Badge */}
                                                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#DCFCE7] dark:border-emerald-800/40 bg-[#F0FDF4] dark:bg-emerald-950/50 text-sm font-extrabold text-[#16A36B] dark:text-emerald-400 overflow-hidden">
                                                        {job.company_profile?.logo_url ? (
                                                            <img
                                                                src={job.company_profile.logo_url}
                                                                alt={job.company_profile.company_name}
                                                                loading="lazy"
                                                                decoding="async"
                                                                className="h-full w-full object-cover object-center"
                                                            />
                                                        ) : (
                                                            (job.company_profile?.company_name || 'Perusahaan')
                                                                .substring(0, 2)
                                                                .toUpperCase()
                                                        )}
                                                    </div>
                                                    <div>
                                                        <div className="flex items-center gap-1.5 flex-wrap">
                                                            <Link
                                                                href={`/jobs/${job.slug}`}
                                                                onClick={(e) => {
                                                                    if (
                                                                        typeof window !==
                                                                            'undefined' &&
                                                                        window.innerWidth >=
                                                                            1024
                                                                    ) {
                                                                        e.preventDefault();
                                                                        setSelectedJob(
                                                                            job,
                                                                        );
                                                                    }
                                                                }}
                                                                className="line-clamp-1 text-sm font-bold text-[#102B4B] dark:text-white hover:text-[#123B5D] dark:hover:text-[#38BDF8] sm:text-base"
                                                            >
                                                                {job.title}
                                                            </Link>
                                                            {job.is_featured && (
                                                                <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/40 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                                                                    <Star className="h-2.5 w-2.5 fill-amber-500 text-amber-500 shrink-0" aria-hidden="true" />
                                                                    <span>Unggulan</span>
                                                                </span>
                                                            )}
                                                        </div>
                                                        <p className="mt-0.5 text-xs text-[#64748B] dark:text-slate-400">
                                                            {job.company_profile?.company_name || 'Perusahaan'}
                                                        </p>
                                                    </div>
                                                </div>

                                                {/* Actions (Speaker + Bookmark) */}
                                                <div className="flex shrink-0 items-center gap-1" data-no-tts="true">
                                                    <button
                                                        type="button"
                                                        data-no-tts="true"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            handleSpeak(
                                                                e,
                                                                job.id,
                                                                `${job.title} di ${job.company_profile?.company_name || 'Perusahaan'}, lokasi ${job.location}`,
                                                            );
                                                        }}
                                                        aria-label={
                                                            speakingJobId ===
                                                            job.id
                                                                ? `Hentikan suara ${job.title}`
                                                                : `Bacakan ${job.title}`
                                                        }
                                                        className={`rounded-lg p-1.5 transition ${
                                                            speakingJobId ===
                                                            job.id
                                                                ? 'bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300'
                                                                : 'text-slate-400 hover:bg-slate-50 dark:hover:bg-white/10 hover:text-emerald-700 dark:hover:text-emerald-400'
                                                        }`}
                                                    >
                                                        {speakingJobId ===
                                                        job.id ? (
                                                            <VolumeX className="h-4 w-4 animate-pulse" />
                                                        ) : (
                                                            <Volume2 className="h-4 w-4" />
                                                        )}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        data-no-tts="true"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            handleToggleFavorite(e, job.id);
                                                        }}
                                                        disabled={togglingId === job.id}
                                                        className={`p-1.5 transition rounded-lg cursor-pointer ${
                                                            savedIds.includes(job.id)
                                                                ? 'text-[#1769E0] bg-blue-50 dark:bg-sky-950/40 hover:bg-blue-100 dark:hover:bg-sky-900/40'
                                                                : 'text-slate-400 hover:text-[#123B5D] dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/10'
                                                        }`}
                                                        aria-label={savedIds.includes(job.id) ? "Hapus dari favorit" : "Simpan lowongan ke favorit"}
                                                        title={savedIds.includes(job.id) ? "Tersimpan di Favorit" : "Simpan ke Favorit"}
                                                    >
                                                        <Bookmark className={`h-4 w-4 ${savedIds.includes(job.id) ? 'fill-[#1769E0]' : ''}`} />
                                                    </button>
                                                </div>
                                            </div>

                                            {/* Location & Metadata Row */}
                                            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-[#64748B] dark:text-slate-400">
                                                <span className="flex items-center gap-1">
                                                    <MapPin className="h-3.5 w-3.5 text-slate-400" />
                                                    {job.location}
                                                </span>
                                                <span className="flex items-center gap-1">
                                                    <Briefcase className="h-3.5 w-3.5 text-slate-400" />
                                                    <span className="capitalize">
                                                        {job.job_type}
                                                    </span>
                                                </span>
                                                <span className="text-[10px] font-semibold text-slate-700 dark:text-slate-300 uppercase">
                                                    {job.work_model}
                                                </span>
                                            </div>

                                            {/* Tags & Time */}
                                            <div className="mt-3.5 flex flex-wrap items-center justify-between gap-y-2.5 gap-x-3 border-t border-[#F1F5F9] dark:border-white/10 pt-3">
                                                <div className="flex flex-wrap items-center gap-1.5 min-w-0 flex-1">
                                                    {job.is_for_disability !== false ? (
                                                        <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[#DCFCE7] dark:bg-emerald-950/40 dark:border dark:border-emerald-800/40 px-2 py-0.5 text-[10px] font-bold text-[#15803D] dark:text-emerald-400">
                                                            <CheckCircle2 className="h-3 w-3 shrink-0" />
                                                            <span>Ramah Disabilitas</span>
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-slate-100 dark:bg-slate-800 dark:border dark:border-slate-700 px-2 py-0.5 text-[10px] font-bold text-slate-700 dark:text-slate-300">
                                                            <Users className="h-3 w-3 shrink-0" />
                                                            <span>Terbuka Umum</span>
                                                        </span>
                                                    )}
                                                    {job.is_profile_match && (
                                                        <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/40 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                                                            <Sparkles className="h-3 w-3 shrink-0 text-amber-500 fill-amber-400" />
                                                            <span>Sesuai Profil</span>
                                                        </span>
                                                    )}
                                                    {parseSkillList(job.skills_required)
                                                        .slice(0, 2)
                                                        .map((s, i) => (
                                                            <span
                                                                key={i}
                                                                title={s}
                                                                className="inline-block max-w-[120px] sm:max-w-[150px] truncate rounded-md bg-[#F1F5F9] dark:bg-white/10 px-2 py-0.5 text-[10px] font-medium text-[#475569] dark:text-slate-300"
                                                            >
                                                                {s}
                                                            </span>
                                                        ))}
                                                </div>
                                                <div className="flex shrink-0 items-center gap-2 ml-auto pl-1">
                                                    <span className="inline-flex shrink-0 items-center gap-1 text-[10px] text-[#94A3B8] dark:text-slate-400 whitespace-nowrap">
                                                        <Clock className="h-3 w-3 shrink-0" />
                                                        <TimeAgo
                                                            date={job.created_at}
                                                            fallback={job.time_ago}
                                                        />
                                                    </span>
                                                    <Link
                                                        href={`/jobs/${job.slug}`}
                                                        data-no-tts="true"
                                                        onClick={(e) =>
                                                            e.stopPropagation()
                                                        }
                                                        className="flex items-center gap-0.5 rounded-lg bg-[#EBF5FA] dark:bg-white/10 px-2 py-1 text-[10px] font-bold text-[#123B5D] dark:text-white transition hover:bg-[#D0E5F0] dark:hover:bg-white/20 lg:hidden shrink-0"
                                                    >
                                                        <span>Detail</span>
                                                        <ArrowRight className="h-2.5 w-2.5" />
                                                    </Link>
                                                </div>
                                            </div>
                                        </MotionCard>
                                    );
                                })}

                                {/* Lazy Loading / Infinite Scroll Footer */}
                                {isLoadingMore && <JobListSkeleton count={2} />}

                                {nextPageUrl ? (
                                    <div ref={loadMoreSentinelRef} className="flex flex-col items-center gap-2 pt-2">
                                        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                                            Menampilkan {jobItems.length} dari {totalCount} lowongan
                                        </span>
                                        <button
                                            type="button"
                                            disabled={isLoadingMore}
                                            onClick={() => void loadMoreJobs()}
                                            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] dark:border-white/10 bg-white dark:bg-[#071336] px-4 py-2 text-xs font-bold text-[#1D4ED8] dark:text-[#60A5FA] hover:bg-slate-50 dark:hover:bg-white/10 transition cursor-pointer disabled:opacity-50"
                                        >
                                            {isLoadingMore ? 'Memuat lowongan...' : 'Muat Lebih Banyak'}
                                        </button>
                                    </div>
                                ) : (
                                    <div className="pt-2 text-center text-[11px] font-medium text-slate-400 dark:text-slate-500">
                                        Semua {totalCount} lowongan telah ditampilkan.
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* ===================== 3. RIGHT COLUMN: PREVIEW LOWONGAN (4 COLS) ===================== */}
                    <div className="sticky top-6 hidden lg:col-span-4 lg:block">
                        {selectedJob ? (
                            <div className="overflow-hidden rounded-3xl border border-[#E2E8F0] dark:border-white/10 bg-white dark:bg-[#071336] shadow-sm">
                            <div className="space-y-5 p-6 lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto scroll-fade-y">
                                {/* Company Header */}
                                <div className="flex items-center gap-3 border-b border-[#F1F5F9] dark:border-white/10 pb-4">
                                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#DCFCE7] dark:border-emerald-800/40 bg-[#F0FDF4] dark:bg-emerald-950/50 text-base font-extrabold text-[#16A36B] dark:text-emerald-400 overflow-hidden">
                                        {selectedJob.company_profile?.logo_url ? (
                                            <img
                                                src={selectedJob.company_profile.logo_url}
                                                alt={selectedJob.company_profile.company_name}
                                                className="h-full w-full object-cover object-center"
                                            />
                                        ) : (
                                            (selectedJob.company_profile?.company_name || 'Perusahaan')
                                                .substring(0, 2)
                                                .toUpperCase()
                                        )}
                                    </div>
                                    <div>
                                        <h3 className="text-sm font-bold text-[#102B4B] dark:text-white">
                                            {selectedJob.company_profile?.company_name || 'Perusahaan'}
                                        </h3>
                                        <div className="mt-0.5 flex items-center gap-2 text-xs text-[#64748B] dark:text-slate-400">
                                            <span>{selectedJob.location}</span>
                                            <span>•</span>
                                            <span className="capitalize">
                                                {selectedJob.work_model}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {/* Job Title & Accessibility Badge */}
                                <div>
                                    <h2 className="text-xl font-extrabold text-[#102B4B] dark:text-white">
                                        {selectedJob.title}
                                    </h2>
                                    <div className="mt-2 flex flex-wrap items-center gap-2">
                                        {selectedJob.is_for_disability !== false ? (
                                            <span className="inline-flex items-center gap-1 rounded-md bg-[#DCFCE7] dark:bg-emerald-950/40 dark:border dark:border-emerald-800/40 px-2.5 py-1 text-xs font-bold text-[#15803D] dark:text-emerald-400">
                                                <CheckCircle2 className="h-3.5 w-3.5" />
                                                Ramah Disabilitas
                                            </span>
                                        ) : (
                                            <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 dark:bg-slate-800 dark:border dark:border-slate-700 px-2.5 py-1 text-xs font-bold text-slate-700 dark:text-slate-300">
                                                <Users className="h-3.5 w-3.5" />
                                                Terbuka Umum
                                            </span>
                                        )}
                                        {selectedJob.is_featured && (
                                            <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800/40 px-2.5 py-1 text-xs font-bold text-amber-800 dark:text-amber-300 shadow-2xs">
                                                <Star className="h-3 w-3 fill-amber-500 text-amber-500 shrink-0" aria-hidden="true" />
                                                <span>Lowongan Unggulan</span>
                                            </span>
                                        )}
                                        {selectedJob.is_profile_match && (
                                            <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/40 px-2.5 py-1 text-xs font-bold text-amber-700 dark:text-amber-300">
                                                <Sparkles className="h-3.5 w-3.5 text-amber-500 fill-amber-400" />
                                                Sesuai Profil Anda
                                            </span>
                                        )}
                                    </div>
                                </div>

                                {/* Detail Pekerjaan */}
                                <div>
                                    <h4 className="mb-1.5 text-xs font-bold text-[#102B4B] dark:text-white">
                                        Detail Pekerjaan
                                    </h4>
                                    <p className="line-clamp-4 text-xs leading-relaxed text-[#64748B] dark:text-slate-300">
                                        {selectedJob.description}
                                    </p>
                                </div>

                                {/* Tanggung Jawab / Kualifikasi */}
                                {parseRequirementsList(selectedJob.requirements).length > 0 && (
                                    <div>
                                        <h4 className="mb-1.5 text-xs font-bold text-[#102B4B] dark:text-white">
                                            Kualifikasi Utama
                                        </h4>
                                        <ul className="list-inside list-disc space-y-1 text-xs text-[#475569] dark:text-slate-300">
                                            {parseRequirementsList(selectedJob.requirements)
                                                .slice(0, 3)
                                                .map((r, i) => (
                                                    <li key={i}>{r}</li>
                                                ))}
                                        </ul>
                                    </div>
                                )}

                                {/* Metadata List */}
                                <div className="space-y-2.5 border-t border-[#F1F5F9] dark:border-white/10 pt-3 text-xs">
                                    <div className="flex items-center gap-2 text-[#475569] dark:text-slate-300">
                                        <Clock className="h-4 w-4 text-[#1674D1] dark:text-sky-400" />
                                        <span>
                                            Diposting:{' '}
                                            <strong className="text-[#102B4B] dark:text-white">
                                                <TimeAgo
                                                    date={selectedJob.created_at}
                                                    fallback={selectedJob.time_ago}
                                                />
                                            </strong>
                                        </span>
                                    </div>

                                    <div className="flex items-center gap-2 text-[#475569] dark:text-slate-300">
                                        <DollarSign className="h-4 w-4 text-[#1674D1] dark:text-sky-400" />
                                        <span>
                                            Gaji:{' '}
                                            <strong className="text-[#102B4B] dark:text-white">
                                                {selectedJob.is_salary_public &&
                                                selectedJob.salary_min
                                                    ? `Rp ${selectedJob.salary_min.toLocaleString('id-ID')} - ${selectedJob.salary_max?.toLocaleString('id-ID')} / bulan`
                                                    : 'Gaji Kompetitif'}
                                            </strong>
                                        </span>
                                    </div>

                                    <div className="flex items-center gap-2 text-[#475569] dark:text-slate-300">
                                        <Calendar className="h-4 w-4 text-[#1674D1] dark:text-sky-400" />
                                        <span>
                                            Batas Lamaran:{' '}
                                            <strong className="text-[#102B4B] dark:text-white">
                                                {selectedJob.deadline
                                                    ? new Date(
                                                          selectedJob.deadline,
                                                      ).toLocaleDateString(
                                                          'id-ID',
                                                      )
                                                    : 'Tak Terbatas'}
                                            </strong>
                                        </span>
                                    </div>

                                    <div className="flex items-center gap-2 text-[#475569] dark:text-slate-300">
                                        <MapPin className="h-4 w-4 text-[#1674D1] dark:text-sky-400" />
                                        <span>
                                            Lokasi Kerja:{' '}
                                            <strong className="text-[#102B4B] dark:text-white">
                                                {selectedJob.location} (
                                                {selectedJob.work_model})
                                            </strong>
                                        </span>
                                    </div>
                                </div>

                                {/* Actions: Lihat Detail & Simpan Favorit */}
                                <div className="flex items-center gap-2">
                                    <Link
                                        href={`/jobs/${selectedJob.slug}`}
                                        className="flex min-h-[48px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl bg-brand-cta px-4 py-3.5 text-sm font-bold text-white shadow-sm transition"
                                    >
                                        <span>Lihat Detail</span>
                                        <ArrowRight className="h-4 w-4" />
                                    </Link>
                                    <button
                                        type="button"
                                        onClick={(e) => handleToggleFavorite(e, selectedJob.id)}
                                        disabled={togglingId === selectedJob.id}
                                        className={`flex h-12 w-12 items-center justify-center rounded-2xl border transition cursor-pointer shrink-0 ${
                                            savedIds.includes(selectedJob.id)
                                                ? 'border-[#1769E0] bg-blue-50 dark:bg-sky-950/40 text-[#1769E0] dark:text-sky-400'
                                                : 'border-[#E2E8F0] dark:border-white/10 text-slate-400 hover:bg-slate-50 dark:hover:bg-white/10 hover:text-[#123B5D] dark:hover:text-white'
                                        }`}
                                        title={savedIds.includes(selectedJob.id) ? "Tersimpan di Favorit" : "Simpan ke Favorit"}
                                        aria-label="Simpan lowongan ke favorit"
                                    >
                                        <Bookmark className={`h-5 w-5 ${savedIds.includes(selectedJob.id) ? 'fill-[#1769E0]' : ''}`} />
                                    </button>
                                </div>
                            </div>
                            </div>
                        ) : (
                            <div className="rounded-3xl border border-[#E2E8F0] dark:border-white/10 bg-white dark:bg-[#071336] p-8 text-center text-xs text-slate-400 dark:text-slate-500">
                                Pilih lowongan di sebelah kiri untuk melihat
                                rincian pratinjau.
                            </div>
                        )}
                    </div>
                </div>

                {/* Floating AI Career Assistant button; above accessibility control */}
                <Link
                    href="/app/ai-assistant"
                    aria-label="Buka AI Career Assistant"
                    title="AI Career Assistant"
                    className={`${auth?.user?.role === 'pelamar' ? 'hidden md:flex' : 'flex'} fixed right-6 bottom-[6.5rem] z-40 h-14 w-14 items-center justify-center rounded-full border border-[#B8D6E5] dark:border-white/10 bg-white dark:bg-[#071336] p-2 shadow-xl transition hover:border-[#1674D1] hover:bg-[#F7FAFD] dark:hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#20B8C1] active:scale-95`}
                >
                    <img
                        src="/images/logos/logo_prosera_ai.svg"
                        alt=""
                        className="h-full w-full object-contain"
                    />
                </Link>
            </div>
        </AppLayout>
    );
}
