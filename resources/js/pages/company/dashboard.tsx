import { useMemo, useState } from 'react';
import { MotionCard } from '@/components/motion/MotionPrimitives';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { DisabilityFriendlyBadge, WorkModelBadge } from '@/components/vacancies/VacancyBadges';
import CompanyLayout from '@/layouts/company-layout';
import { Head, Link, router } from '@inertiajs/react';
import {
    ArrowRight,
    Briefcase,
    Calendar,
    CalendarDays,
    Check,
    CheckCircle2,
    ChevronDown,
    Clock,
    Code2,
    FileText,
    GitFork,
    Info,
    Megaphone,
    Monitor,
    MoreHorizontal,
    Pencil,
    Scale,
    ShieldAlert,
    ShieldCheck,
    User,
    Users,
} from 'lucide-react';
import type { ReactElement } from 'react';

function formatDateIndo(dateStr: string): string {
    if (!dateStr) return '';
    try {
        const date = new Date(dateStr);
        return date.toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
        });
    } catch {
        return dateStr;
    }
}

interface CompanyData {
    id: number;
    company_name: string;
    address: string;
    is_approved?: boolean;
    verification_status?: string;
}

interface StatsData {
    active_vacancies: number;
    active_vacancies_growth: string;
    total_vacancies: number;
    draft_vacancies: number;
    closed_vacancies: number;
    total_candidates: number;
    candidates_growth: string;
    verified_candidates: number;
    unverified_candidates: number;
    new_applications: number;
    new_applications_growth: string;
    need_review: number;
    reviewed: number;
    recruitment_process: number;
    recruitment_growth: string;
    interview: number;
    other_process: number;
    hired: number;
    rejected: number;
}

interface TrendPoint {
    month: string;
    applications: number;
    unique_candidates: number;
}

interface StatusItem {
    name: string;
    count: number;
    percentage: number;
    color: string;
}

interface CategoryItem {
    name: string;
    count: number;
    max: number;
    color: string;
    icon: string;
}

interface VacancyStatusItem {
    label: string;
    count: number;
    percentage: number;
    color: string;
}

interface ActivityItem {
    id: number;
    type: string;
    title: string;
    time: string;
    icon: string;
    color: string;
    bgColor: string;
}

interface VacancyOption {
    id: number;
    title: string;
}

interface RecentVacancyItem {
    id: number;
    title: string;
    slug: string;
    work_model: string;
    job_type: string;
    location: string;
    status: 'draft' | 'active' | 'closed';
    is_for_disability?: boolean;
    applications_count?: number;
    created_at: string;
}

interface FiltersData {
    period: string;
    start_date?: string;
    end_date?: string;
    is_calendar?: boolean;
    year?: number;
    vacancy_id?: string | number;
}

interface FiltersData {
    period: string;
    year: number | null;
    start_date: string | null;
    end_date: string | null;
    vacancy_id: string | number | null;
    is_calendar: boolean;
}

interface QuotaComplianceData {
    company_type: string;
    is_state_sector: boolean;
    sector_label: string;
    required_percentage: 1 | 2;
    total_employees: number | null;
    existing_disability_employees: number;
    hired_disability_via_prosera: number;
    total_disability_employees: number;
    required_minimum: number | null;
    actual_percentage: number;
    is_compliant: boolean | null;
    shortfall: number | null;
    has_employee_count: boolean;
}

interface Props {
    company: CompanyData;
    stats: StatsData;
    trends: TrendPoint[];
    statusDistribution: StatusItem[];
    categoryBreakdown: CategoryItem[];
    vacancyStatus: VacancyStatusItem[];
    recentActivities: ActivityItem[];
    vacancyOptions?: VacancyOption[];
    recentVacancies?: RecentVacancyItem[];
    filters: FiltersData;
    quotaCompliance?: QuotaComplianceData;
}

export default function CompanyDashboard({
    company,
    stats,
    trends,
    statusDistribution,
    categoryBreakdown,
    vacancyStatus,
    recentActivities,
    vacancyOptions = [],
    recentVacancies = [],
    filters,
    quotaCompliance,
}: Props): ReactElement {
    const currentPeriod = filters.period ?? 'all';
    const isCalendarActive = Boolean(filters.is_calendar);
    const currentYear = new Date().getFullYear();
    const activeYear = filters.year ?? currentYear;

    // Calendar Range Dialog State
    const [calendarDialogOpen, setCalendarDialogOpen] = useState(false);
    const [startDateInput, setStartDateInput] = useState(filters.start_date ?? '');
    const [endDateInput, setEndDateInput] = useState(filters.end_date ?? '');

    // Disability Quota Settings Dialog State
    const [quotaDialogOpen, setQuotaDialogOpen] = useState(false);
    const [quotaTotalEmployees, setQuotaTotalEmployees] = useState(
        quotaCompliance?.total_employees != null ? String(quotaCompliance.total_employees) : ''
    );
    const [quotaExistingDisability, setQuotaExistingDisability] = useState(
        String(quotaCompliance?.existing_disability_employees ?? 0)
    );
    const [quotaSaving, setQuotaSaving] = useState(false);
    const [quotaErrors, setQuotaErrors] = useState<Record<string, string>>({});

    const openQuotaDialog = (): void => {
        setQuotaTotalEmployees(
            quotaCompliance?.total_employees != null ? String(quotaCompliance.total_employees) : ''
        );
        setQuotaExistingDisability(String(quotaCompliance?.existing_disability_employees ?? 0));
        setQuotaErrors({});
        setQuotaDialogOpen(true);
    };

    const submitQuotaSettings = (): void => {
        setQuotaSaving(true);
        setQuotaErrors({});
        router.patch(
            '/company/quota-settings',
            {
                total_employees: quotaTotalEmployees === '' ? null : Number(quotaTotalEmployees),
                existing_disability_employees:
                    quotaExistingDisability === '' ? 0 : Number(quotaExistingDisability),
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setQuotaDialogOpen(false);
                },
                onError: (errors) => {
                    setQuotaErrors(errors);
                },
                onFinish: () => {
                    setQuotaSaving(false);
                },
            }
        );
    };

    // Hover state for interactive SVG trend chart
    const [hoveredTrendIndex, setHoveredTrendIndex] = useState<number | null>(null);

    // Urgent verification warning popup state
    const [verificationPopupOpen, setVerificationPopupOpen] = useState(() => {
        if (typeof window === 'undefined') return false;
        const isUnverified = !company.is_approved && company.verification_status !== 'verified';
        if (!isUnverified) return false;
        return sessionStorage.getItem('company_verification_popup_dismissed') !== 'true';
    });

    const dismissVerificationPopup = () => {
        setVerificationPopupOpen(false);
        if (typeof window !== 'undefined') {
            sessionStorage.setItem('company_verification_popup_dismissed', 'true');
        }
    };

    // Preset period choices identical to Admin
    const presetOptions: Array<{ id: string; label: string }> = [
        { id: 'all', label: 'Semua Periode' },
        { id: 'this_year', label: `Tahun Ini (${currentYear})` },
        { id: 'this_month', label: 'Bulan Ini' },
        { id: 'last_30_days', label: '30 Hari Terakhir' },
        { id: 'last_7_days', label: '7 Hari Terakhir' },
    ];

    // Compute display text for centralized header time filter
    const activePeriodLabel = useMemo(() => {
        if (isCalendarActive && filters.start_date && filters.end_date) {
            return `${formatDateIndo(filters.start_date)} – ${formatDateIndo(filters.end_date)}`;
        }
        const found = presetOptions.find((p) => p.id === currentPeriod);
        return found ? found.label : 'Semua Periode';
    }, [isCalendarActive, filters.start_date, filters.end_date, currentPeriod]);

    // Handle selecting a preset from dropdown
    const selectPreset = (presetId: string): void => {
        router.get(
            '/company/dashboard',
            { period: presetId, vacancy_id: filters.vacancy_id ?? 'all' },
            { preserveState: true, replace: true }
        );
    };

    // Handle applying calendar range dialog
    const applyCalendarFilter = (): void => {
        if (!startDateInput || !endDateInput) return;
        setCalendarDialogOpen(false);
        router.get(
            '/company/dashboard',
            {
                start_date: startDateInput,
                end_date: endDateInput,
                vacancy_id: filters.vacancy_id ?? 'all',
            },
            { preserveState: true, replace: true }
        );
    };

    // Filter year for "Tren Lamaran Masuk" when period is 'all'
    const selectTrendYear = (year: number): void => {
        router.get(
            '/company/dashboard',
            {
                period: 'all',
                year,
                vacancy_id: filters.vacancy_id ?? 'all',
            },
            { preserveState: true, replace: true }
        );
    };

    // Filter by specific vacancy for "Distribusi Status Lamaran"
    const selectVacancyFilter = (vacId: string | number): void => {
        const queryParams: Record<string, any> = {
            ...filters,
            vacancy_id: vacId,
        };
        router.get('/company/dashboard', queryParams, {
            preserveState: true,
            replace: true,
        });
    };

    // Active vacancy label
    const selectedVacancyTitle = useMemo(() => {
        if (!filters.vacancy_id || filters.vacancy_id === 'all') {
            return 'Semua Lowongan';
        }
        const found = vacancyOptions.find((v) => String(v.id) === String(filters.vacancy_id));
        return found ? found.title : 'Semua Lowongan';
    }, [filters.vacancy_id, vacancyOptions]);

    // Available year choices for year filter
    const yearChoices = [currentYear, currentYear - 1, currentYear - 2];

    // Boolean: Filter tahun di Tren Masuk HANYA MUNCUL saat SEMUA PERIODE
    const showYearFilterInTrends = currentPeriod === 'all' && !isCalendarActive;

    // Flexible SVG chart calculations
    const chartWidth = 620;
    const chartHeight = 200;
    const paddingLeft = 45;
    const paddingRight = 20;
    const paddingTop = 20;
    const paddingBottom = 35;

    const plotWidth = chartWidth - paddingLeft - paddingRight;
    const plotHeight = chartHeight - paddingTop - paddingBottom;

    // Calculate dynamic maxY from the data points
    const maxDataValue = useMemo(() => {
        if (!trends || trends.length === 0) return 100;
        const highest = Math.max(
            ...trends.flatMap((t) => [t.applications ?? 0, t.unique_candidates ?? 0])
        );
        return Math.max(highest, 10);
    }, [trends]);

    const niceCeil = (val: number): number => {
        if (val <= 20) return 20;
        if (val <= 50) return 50;
        if (val <= 100) return 100;
        if (val <= 150) return 150;
        if (val <= 200) return 200;
        if (val <= 300) return 300;
        if (val <= 500) return 500;
        if (val <= 1000) return 1000;
        return Math.ceil(val / 100) * 100;
    };

    const maxY = niceCeil(maxDataValue * 1.25);
    const yTicks = [0, 0.25, 0.5, 0.75, 1].map((pct) => Math.round(pct * maxY));

    const getX = (index: number) => {
        if (trends.length <= 1) return paddingLeft + plotWidth / 2;
        return paddingLeft + (index / (trends.length - 1)) * plotWidth;
    };

    const getY = (value: number) => {
        const clamped = Math.max(0, Math.min(value, maxY));
        return paddingTop + plotHeight - (clamped / maxY) * plotHeight;
    };

    const appPoints = trends.map((t, i) => `${getX(i)},${getY(t.applications)}`).join(' ');
    const candidatePoints = trends.map((t, i) => `${getX(i)},${getY(t.unique_candidates)}`).join(' ');

    const appAreaPoints =
        trends.length > 0
            ? `${getX(0)},${paddingTop + plotHeight} ` +
              appPoints +
              ` ${getX(trends.length - 1)},${paddingTop + plotHeight}`
            : '';

    // Helper for rendering SVG Donut Slices
    const renderDonutSlices = (
        items: { count: number; percentage: number; color: string }[],
        radius: number,
        strokeWidth: number,
        cx: number,
        cy: number
    ) => {
        const circumference = 2 * Math.PI * radius;
        const total = items.reduce((sum, item) => sum + item.count, 0);

        if (total === 0) {
            return (
                <circle
                    cx={cx}
                    cy={cy}
                    r={radius}
                    fill="transparent"
                    stroke="#F1F5F9"
                    strokeWidth={strokeWidth}
                />
            );
        }

        let cumulativeAngle = -90; // Start at 12 o'clock

        return (
            <>
                <circle
                    cx={cx}
                    cy={cy}
                    r={radius}
                    fill="transparent"
                    stroke="#F1F5F9"
                    strokeWidth={strokeWidth}
                />
                {items.map((item, index) => {
                    const strokeDasharray = `${(Math.max(0, item.percentage) / 100) * circumference} ${circumference}`;
                    const rotation = cumulativeAngle;
                    cumulativeAngle += (Math.max(0, item.percentage) / 100) * 360;

                    return (
                        <circle
                            key={index}
                            cx={cx}
                            cy={cy}
                            r={radius}
                            fill="transparent"
                            stroke={item.color}
                            strokeWidth={strokeWidth}
                            strokeDasharray={strokeDasharray}
                            transform={`rotate(${rotation} ${cx} ${cy})`}
                            className="transition-all duration-300 hover:opacity-90"
                        />
                    );
                })}
            </>
        );
    };

    return (
        <CompanyLayout>
            <Head title="Dashboard Perusahaan - Prosera" />

            <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 space-y-6">
                {/* Header: Title & Centralized Time Filter (Calendar Range + Dropdown Presets) */}
                <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#102B4B] dark:text-white">
                            Dashboard
                        </h1>
                        <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium">
                            Halaman ini membantu perusahaan memantau aktivitas rekrutmen dan pengelolaan lowongan pekerjaan secara realtime.
                        </p>
                    </div>

                    {/* Centralized Time Filter matching Admin */}
                    <div className="flex items-center self-start sm:self-auto">
                        <div className="flex items-center rounded-xl border border-[#E2E8F0] dark:border-white/10 bg-white dark:bg-[#071336] shadow-sm transition hover:border-slate-300 dark:hover:border-white/20">
                            {/* Calendar Icon Button (Triggers Calendar Range Dialog) */}
                            <button
                                type="button"
                                onClick={() => setCalendarDialogOpen(true)}
                                className={`flex h-10 items-center justify-center border-r border-[#E2E8F0] dark:border-white/10 px-3.5 transition rounded-l-xl hover:bg-slate-50 dark:hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1769E0] ${
                                    isCalendarActive ? 'bg-blue-50 dark:bg-blue-950/60 text-[#1769E0] dark:text-[#38BDF8]' : 'text-slate-600 dark:text-slate-300'
                                }`}
                                title="Pilih filter rentang waktu kalender"
                                aria-label="Filter dengan rentang kalender"
                            >
                                <CalendarDays className="h-4 w-4" aria-hidden="true" />
                            </button>

                            {/* Dropdown Menu (Triggers 5 Preset Options) */}
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <button
                                        type="button"
                                        className="flex h-10 items-center gap-2.5 rounded-r-xl px-4 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 transition hover:bg-slate-50 dark:hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1769E0]"
                                    >
                                        <span className={isCalendarActive ? 'text-[#1769E0] dark:text-[#38BDF8]' : 'text-slate-700 dark:text-slate-200'}>
                                            {activePeriodLabel}
                                        </span>
                                        <ChevronDown className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                                    </button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent
                                    align="end"
                                    className="w-56 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#071336] p-1.5 shadow-xl"
                                >
                                    {presetOptions.map((opt) => {
                                        const isSelected = !isCalendarActive && currentPeriod === opt.id;
                                        return (
                                            <DropdownMenuItem
                                                key={opt.id}
                                                onClick={() => selectPreset(opt.id)}
                                                className={`flex cursor-pointer items-center justify-between rounded-xl px-3.5 py-2.5 text-xs sm:text-sm transition ${
                                                    isSelected
                                                        ? 'bg-blue-50/70 dark:bg-blue-950/60 font-semibold text-[#1769E0] dark:text-[#38BDF8]'
                                                        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/5'
                                                }`}
                                            >
                                                <span>{opt.label}</span>
                                                {isSelected && <Check className="h-4 w-4 text-[#1769E0] dark:text-[#38BDF8]" />}
                                            </DropdownMenuItem>
                                        );
                                    })}
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </div>
                    </div>
                </header>

                {/* Eye-Catching Red Warning Banner for Unverified Company */}
                {(!company.is_approved && company.verification_status !== 'verified') && (
                    <div className="rounded-2xl border-2 border-rose-500/90 dark:border-rose-600 bg-gradient-to-r from-rose-50 via-red-50 to-rose-100/60 dark:from-rose-950/70 dark:via-[#1c060d] dark:to-[#071336] p-5 shadow-lg shadow-rose-500/10">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
                            <div className="flex items-start gap-4">
                                <div className="rounded-2xl bg-rose-600 p-3 text-white shrink-0 shadow-md shadow-rose-600/30 animate-pulse mt-0.5">
                                    <ShieldAlert className="h-6 w-6" />
                                </div>
                                <div className="space-y-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-white shadow-xs">
                                            <ShieldAlert className="h-3 w-3 shrink-0" aria-hidden="true" />
                                            <span>Peringatan Wajib Verifikasi</span>
                                        </span>
                                        {company.verification_status === 'pending' ? (
                                            <span className="text-[11px] font-extrabold text-amber-700 dark:text-amber-400">
                                                (Sedang Ditinjau Admin)
                                            </span>
                                        ) : company.verification_status === 'needs_revision' ? (
                                            <span className="text-[11px] font-extrabold text-rose-700 dark:text-rose-400">
                                                (Perlu Perbaikan Dokumen)
                                            </span>
                                        ) : (
                                            <span className="text-[11px] font-extrabold text-rose-700 dark:text-rose-400">
                                                (Publikasi Lowongan Dibatasi)
                                            </span>
                                        )}
                                    </div>
                                    <h2 className="text-base sm:text-lg font-black text-rose-950 dark:text-rose-100">
                                        {company.verification_status === 'pending'
                                            ? 'Dokumen Verifikasi Perusahaan Anda Sedang Ditinjau'
                                            : company.verification_status === 'needs_revision'
                                            ? 'Dokumen Verifikasi Anda Memerlukan Revisi Penting'
                                            : 'Akun Belum Terverifikasi: Fitur Publikasi Lowongan Dibatasi!'}
                                    </h2>
                                    <p className="text-xs text-rose-900/90 dark:text-rose-200 leading-relaxed max-w-3xl">
                                        {company.verification_status === 'pending'
                                            ? 'Pengajuan berkas legalitas dan fasilitas kerja inklusif sedang ditinjau tim Prosera (estimasi 1x24 jam kerja). Anda tetap dapat membuat draft lowongan.'
                                            : company.verification_status === 'needs_revision'
                                            ? 'Tim verifikator memberikan catatan revisi pada berkas Anda. Segera perbaiki dokumen agar akun dapat disetujui dan lowongan bisa aktif.'
                                            : 'Sebelum akun diverifikasi resmi, lowongan kerja yang Anda buat hanya akan berstatus DRAFT dan tersembunyi dari para pencari kerja. Lengkapi berkas legalitas dan fasilitas sekarang juga (bisa disimpan bertahap sebagai Draft).'}
                                    </p>
                                </div>
                            </div>
                            <div className="shrink-0 flex items-center md:self-center">
                                <Link
                                    href="/company/verification"
                                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-rose-600 via-red-600 to-rose-700 hover:from-rose-700 hover:to-red-800 px-6 py-3 text-xs sm:text-sm font-black text-white shadow-lg shadow-rose-600/30 transition transform hover:-translate-y-0.5 whitespace-nowrap cursor-pointer"
                                >
                                    <span>
                                        {company.verification_status === 'pending'
                                            ? 'Pantau Status Verifikasi'
                                            : company.verification_status === 'needs_revision'
                                            ? 'Perbaiki Berkas Sekarang'
                                            : 'Verifikasi Akun Sekarang'}
                                    </span>
                                    <ArrowRight className="h-4 w-4" />
                                </Link>
                            </div>
                        </div>
                    </div>
                )}

                {/* Urgent Verification Warning Popup Modal on Mount */}
                <Dialog open={verificationPopupOpen} onOpenChange={(open) => {
                    if (!open) dismissVerificationPopup();
                    else setVerificationPopupOpen(true);
                }}>
                    <DialogContent className="max-w-lg rounded-3xl bg-white dark:bg-[#071336] p-0 border-2 border-rose-500/80 shadow-2xl overflow-hidden">
                        {/* Urgent Red Top Banner */}
                        <div className="bg-gradient-to-r from-rose-600 via-red-600 to-rose-700 p-6 text-white text-center relative overflow-hidden">
                            <div className="absolute -right-8 -top-8 w-32 h-32 rounded-full bg-white/10 blur-xl pointer-events-none" />
                            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-md shadow-inner mb-3">
                                <ShieldAlert className="h-9 w-9 text-white animate-pulse" />
                            </div>
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-black/25 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-rose-100 mb-2">
                                <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                <span>Peringatan Wajib Verifikasi</span>
                            </span>
                            <h2 className="text-xl font-black tracking-tight text-white">
                                {company.verification_status === 'needs_revision'
                                    ? 'Perbaikan Berkas Verifikasi Diperlukan!'
                                    : 'Akun Perusahaan Belum Terverifikasi!'}
                            </h2>
                            <p className="mt-1 text-xs text-rose-100/90 max-w-sm mx-auto leading-relaxed">
                                Demi perlindungan pencari kerja disabilitas dan kepatuhan hukum, fitur publikasi lowongan kerja Anda saat ini <strong>DIBATASI</strong>.
                            </p>
                        </div>

                        {/* Content Body */}
                        <div className="p-6 space-y-4 text-xs">
                            <div className="rounded-2xl border border-rose-100 dark:border-rose-900/40 bg-rose-50/70 dark:bg-rose-950/30 p-4 space-y-2.5">
                                <p className="font-extrabold text-rose-950 dark:text-rose-200">
                                    Ketentuan Akun Perusahaan:
                                </p>
                                <ul className="space-y-2 text-rose-900 dark:text-rose-300">
                                    <li className="flex items-start gap-2">
                                        <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-rose-200 dark:bg-rose-900 text-rose-800 text-[10px] font-black">✕</span>
                                        <span>Lowongan kerja yang Anda buat <strong>TIDAK AKAN TAYANG</strong> ke publik (otomatis berstatus draft).</span>
                                    </li>
                                    <li className="flex items-start gap-2">
                                        <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-rose-200 dark:bg-rose-900 text-rose-800 text-[10px] font-black">✕</span>
                                        <span>Profil perusahaan belum memiliki <strong>Lencana Resmi (*Verified Badge*)</strong>.</span>
                                    </li>
                                    <li className="flex items-start gap-2">
                                        <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-200 dark:bg-emerald-900 text-emerald-800 text-[10px] font-black">✓</span>
                                        <span className="text-slate-700 dark:text-slate-300">Anda dapat menyimpan dokumen bertahap sebagai <strong>Draft</strong> jika berkas belum lengkap.</span>
                                    </li>
                                </ul>
                            </div>

                            <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={dismissVerificationPopup}
                                    className="w-full sm:w-auto flex-1 rounded-xl border border-slate-200 dark:border-white/10 px-4 py-3 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5 transition text-center cursor-pointer"
                                >
                                    Nanti Saja (Draft Mode)
                                </button>
                                <Link
                                    href="/company/verification"
                                    onClick={dismissVerificationPopup}
                                    className="w-full sm:w-auto flex-1 rounded-xl bg-gradient-to-r from-rose-600 via-red-600 to-rose-700 hover:from-rose-700 hover:to-red-800 text-white font-extrabold px-5 py-3 text-xs text-center shadow-lg shadow-rose-600/30 transition flex items-center justify-center gap-2 cursor-pointer"
                                >
                                    <ShieldCheck className="h-4 w-4" />
                                    <span>Lengkapi Berkas Sekarang</span>
                                </Link>
                            </div>
                        </div>
                    </DialogContent>
                </Dialog>

                {/* Calendar Range Filter Dialog */}
                <Dialog open={calendarDialogOpen} onOpenChange={setCalendarDialogOpen}>
                    <DialogContent className="max-w-md rounded-2xl bg-white p-6 shadow-2xl">
                        <DialogHeader>
                            <DialogTitle className="text-lg font-bold text-[#102B4B]">
                                Pilih Rentang Tanggal Kalender
                            </DialogTitle>
                            <DialogDescription className="text-xs text-slate-500">
                                Tentukan tanggal mulai dan selesai untuk memfilter statistik aktivitas rekrutmen perusahaan.
                            </DialogDescription>
                        </DialogHeader>

                        <div className="grid gap-4 py-4">
                            <div className="space-y-1.5">
                                <label htmlFor="calendar-start-date" className="text-xs font-semibold text-slate-700">
                                    Tanggal Mulai
                                </label>
                                <Input
                                    id="calendar-start-date"
                                    type="date"
                                    value={startDateInput}
                                    onChange={(e) => setStartDateInput(e.target.value)}
                                    className="h-10 rounded-xl"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <label htmlFor="calendar-end-date" className="text-xs font-semibold text-slate-700">
                                    Tanggal Selesai
                                </label>
                                <Input
                                    id="calendar-end-date"
                                    type="date"
                                    value={endDateInput}
                                    onChange={(e) => setEndDateInput(e.target.value)}
                                    className="h-10 rounded-xl"
                                />
                            </div>
                        </div>

                        <DialogFooter className="flex gap-2 sm:justify-end">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setCalendarDialogOpen(false)}
                                className="h-10 rounded-xl text-xs"
                            >
                                Batal
                            </Button>
                            <Button
                                type="button"
                                onClick={applyCalendarFilter}
                                disabled={!startDateInput || !endDateInput}
                                className="h-10 rounded-xl bg-[#1769E0] text-xs hover:bg-[#1254B5]"
                            >
                                Terapkan Filter
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>

                {/* Quota Compliance Settings Dialog */}
                <Dialog open={quotaDialogOpen} onOpenChange={setQuotaDialogOpen}>
                    <DialogContent className="sm:max-w-[460px] rounded-2xl border-slate-200 dark:border-[#2B3750] dark:bg-[#131B2E]">
                        <DialogHeader>
                            <DialogTitle className="text-lg font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                                <Scale className="h-5 w-5 text-blue-700 dark:text-blue-400" />
                                Pengaturan Data Kuota Disabilitas
                            </DialogTitle>
                            <DialogDescription className="text-xs text-slate-500 dark:text-slate-400">
                                Sesuai UU No. 8 Tahun 2016 Pasal 53: sektor swasta wajib minimal 1% dan Pemerintah/Pemda/BUMN/BUMD wajib minimal 2% pekerja penyandang disabilitas.
                            </DialogDescription>
                        </DialogHeader>

                        <div className="space-y-4 py-2">
                            <div className="space-y-1.5">
                                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                    Jenis Entitas / Perusahaan
                                </label>
                                <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-[#2B3750] bg-slate-50 dark:bg-[#0A0F1A] px-3 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200">
                                    <span className="truncate">
                                        {quotaCompliance?.company_type || 'Perseroan Terbatas (PT)'}
                                    </span>
                                    <span className="shrink-0 rounded-full bg-blue-50 dark:bg-blue-950/60 px-2.5 py-0.5 text-[11px] font-bold text-blue-700 dark:text-blue-300">
                                        Kuota {quotaCompliance?.required_percentage ?? 1}%
                                    </span>
                                </div>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                    Mengikuti jenis entitas yang dipilih saat{' '}
                                    <Link
                                        href="/company/verification"
                                        className="font-semibold text-blue-700 dark:text-blue-400 hover:underline"
                                    >
                                        Verifikasi Akun Perusahaan
                                    </Link>
                                    .
                                </p>
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                    Total Seluruh Pegawai Perusahaan
                                </label>
                                <Input
                                    type="number"
                                    min={1}
                                    placeholder="Contoh: 150"
                                    value={quotaTotalEmployees}
                                    onChange={(e) => setQuotaTotalEmployees(e.target.value)}
                                    className="rounded-xl border-slate-200 dark:border-[#2B3750] dark:bg-[#0A0F1A]"
                                />
                                {quotaErrors.total_employees && (
                                    <p className="text-xs font-medium text-rose-600">{quotaErrors.total_employees}</p>
                                )}
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                    Pekerja Disabilitas Eksisting (Di Luar Rekrutmen Prosera)
                                </label>
                                <Input
                                    type="number"
                                    min={0}
                                    placeholder="Contoh: 1"
                                    value={quotaExistingDisability}
                                    onChange={(e) => setQuotaExistingDisability(e.target.value)}
                                    className="rounded-xl border-slate-200 dark:border-[#2B3750] dark:bg-[#0A0F1A]"
                                />
                                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                    Kandidat disabilitas yang diterima lewat Prosera ({quotaCompliance?.hired_disability_via_prosera ?? 0} orang) akan dijumlahkan otomatis.
                                </p>
                                {quotaErrors.existing_disability_employees && (
                                    <p className="text-xs font-medium text-rose-600">
                                        {quotaErrors.existing_disability_employees}
                                    </p>
                                )}
                            </div>
                        </div>

                        <DialogFooter className="gap-2 sm:gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setQuotaDialogOpen(false)}
                                className="rounded-xl text-xs font-semibold"
                            >
                                Batal
                            </Button>
                            <Button
                                type="button"
                                disabled={quotaSaving || !quotaTotalEmployees || Number(quotaTotalEmployees) < 1}
                                onClick={submitQuotaSettings}
                                className="rounded-xl bg-brand-cta text-white text-xs font-bold hover:opacity-95"
                            >
                                {quotaSaving ? 'Menyimpan...' : 'Simpan Data Kuota'}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>

                {/* Kepatuhan Kuota Pekerja Disabilitas (UU No. 8 Tahun 2016 Pasal 53) */}
                {quotaCompliance && (() => {
                    const gaugePercent = !quotaCompliance.has_employee_count
                        ? 0
                        : quotaCompliance.required_minimum && quotaCompliance.required_minimum > 0
                          ? Math.min(
                                100,
                                Math.round(
                                    (quotaCompliance.total_disability_employees /
                                        quotaCompliance.required_minimum) *
                                        100
                                )
                            )
                          : 100;

                    const formattedActualPct = quotaCompliance.actual_percentage
                        .toFixed(2)
                        .replace(/\.00$/, '');

                    return (
                        <MotionCard
                            className={`overflow-hidden rounded-2xl border border-slate-200/90 border-t-[3px] ${
                                !quotaCompliance.has_employee_count
                                    ? 'border-t-slate-400'
                                    : quotaCompliance.is_compliant
                                      ? 'border-t-emerald-500'
                                      : 'border-t-amber-500'
                            } border-b-[3px] border-b-slate-300/80 dark:border-[#2B3750] dark:border-b-[3px] dark:border-b-black/50 bg-gradient-to-br from-white via-white to-slate-50/95 dark:from-[#131B2E] dark:via-[#131B2E] dark:to-[#0D1426] p-5 shadow-[0_8px_20px_-6px_rgba(16,43,75,0.12),0_3px_6px_-2px_rgba(16,43,75,0.07),inset_0_1px_0_rgba(255,255,255,0.9)] dark:shadow-[0_10px_24px_-6px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.08)]`}
                        >
                            {/* Header */}
                            <div className="flex flex-col gap-3 border-b border-slate-100 dark:border-[#2B3750] pb-4 lg:flex-row lg:items-center lg:justify-between">
                                <div className="space-y-1">
                                    <div className="flex flex-wrap items-center gap-2.5">
                                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400">
                                            <Scale className="h-4 w-4" />
                                        </span>
                                        <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
                                            Kepatuhan Kuota Pekerja Disabilitas
                                        </h2>
                                        {!quotaCompliance.has_employee_count ? (
                                            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                                                <Info className="h-3.5 w-3.5" />
                                                Data Pegawai Belum Diisi
                                            </span>
                                        ) : quotaCompliance.is_compliant ? (
                                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                                                <CheckCircle2 className="h-3.5 w-3.5" />
                                                Sudah Mencapai Target
                                            </span>
                                        ) : (
                                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 px-2.5 py-0.5 text-[11px] font-bold text-amber-700 dark:text-amber-300">
                                                <ShieldAlert className="h-3.5 w-3.5" />
                                                Belum Mencapai Target
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-xs font-light text-slate-800 dark:text-slate-200">
                                        Mengacu pada{' '}
                                        <span className="font-semibold text-slate-900 dark:text-white">
                                            UU No. 8 Tahun 2016 Pasal 53
                                        </span>{' '}
                                        · {quotaCompliance.company_type} (Wajib min.{' '}
                                        <span className="font-bold text-slate-900 dark:text-white">
                                            {quotaCompliance.required_percentage}%
                                        </span>
                                        )
                                    </p>
                                </div>

                                <div className="flex flex-wrap items-center gap-2 shrink-0">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={openQuotaDialog}
                                        className="rounded-xl border-slate-200 dark:border-[#2B3750] text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#1A243D]"
                                    >
                                        <Pencil className="mr-1.5 h-3.5 w-3.5" />
                                        {quotaCompliance.has_employee_count
                                            ? 'Ubah Data Pegawai'
                                            : 'Atur Data Pegawai'}
                                    </Button>
                                    {quotaCompliance.has_employee_count &&
                                        quotaCompliance.is_compliant === false && (
                                            <Link
                                                href="/company/vacancies"
                                                className="inline-flex items-center gap-1.5 rounded-xl bg-brand-cta px-3.5 py-2 text-xs font-bold text-white transition hover:opacity-95"
                                            >
                                                Buka Lowongan Inklusif
                                                <ArrowRight className="h-3.5 w-3.5" />
                                            </Link>
                                        )}
                                </div>
                            </div>

                            {/* Body: Semicircle Gauge + KPI Breakdown */}
                            <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-stretch">
                                {/* Left: Semicircle Gauge */}
                                <div className="lg:col-span-4 flex flex-col items-center justify-center rounded-xl border border-slate-300/80 dark:border-white/15 bg-white dark:bg-[#0B193E] px-4 py-4 shadow-[0_4px_12px_-4px_rgba(16,43,75,0.12)] dark:shadow-[0_6px_16px_-6px_rgba(0,0,0,0.5)]">
                                    <svg
                                        viewBox="0 0 220 124"
                                        className="w-full max-w-[210px] h-auto"
                                        role="img"
                                        aria-label={`Capaian kuota pekerja disabilitas ${
                                            quotaCompliance.has_employee_count
                                                ? `${formattedActualPct}% dari target ${quotaCompliance.required_percentage}%`
                                                : `belum dihitung, target ${quotaCompliance.required_percentage}%`
                                        }`}
                                    >
                                        {/* Track Arc (180 deg) */}
                                        <path
                                            d="M 24 104 A 86 86 0 0 1 196 104"
                                            fill="none"
                                            strokeWidth="14"
                                            strokeLinecap="round"
                                            className="stroke-slate-200 dark:stroke-[#2B3750]"
                                        />
                                        {/* Progress Arc */}
                                        <path
                                            d="M 24 104 A 86 86 0 0 1 196 104"
                                            fill="none"
                                            pathLength={100}
                                            strokeDasharray="100"
                                            strokeDashoffset={100 - gaugePercent}
                                            strokeWidth="14"
                                            strokeLinecap="round"
                                            className={`transition-all duration-700 ${
                                                !quotaCompliance.has_employee_count
                                                    ? 'stroke-slate-300 dark:stroke-slate-700'
                                                    : quotaCompliance.is_compliant
                                                      ? 'stroke-emerald-500'
                                                      : 'stroke-blue-600 dark:stroke-blue-500'
                                            }`}
                                        />
                                        {/* Center Percentage */}
                                        <text
                                            x="110"
                                            y="82"
                                            textAnchor="middle"
                                            className="fill-slate-900 dark:fill-slate-100 text-[26px] font-extrabold"
                                        >
                                            {quotaCompliance.has_employee_count
                                                ? `${formattedActualPct}%`
                                                : '--%'}
                                        </text>
                                        <text
                                            x="110"
                                            y="100"
                                            textAnchor="middle"
                                            className="fill-slate-800 dark:fill-slate-200 text-[11px] font-light"
                                        >
                                            Target {quotaCompliance.required_percentage}%
                                        </text>
                                        {/* End Labels */}
                                        <text
                                            x="24"
                                            y="120"
                                            textAnchor="middle"
                                            className="fill-slate-700 dark:fill-slate-300 text-[10px] font-light"
                                        >
                                            0%
                                        </text>
                                        <text
                                            x="196"
                                            y="120"
                                            textAnchor="middle"
                                            className="fill-slate-700 dark:fill-slate-300 text-[10px] font-light"
                                        >
                                            {quotaCompliance.required_percentage}%+
                                        </text>
                                    </svg>
                                    <p className="mt-1 text-center text-[11px] font-light text-slate-800 dark:text-slate-200">
                                        {quotaCompliance.has_employee_count &&
                                        quotaCompliance.required_minimum != null
                                            ? `${quotaCompliance.total_disability_employees} dari ${quotaCompliance.required_minimum} min. pekerja disabilitas`
                                            : 'Menunggu data total pegawai'}
                                    </p>
                                </div>

                                {/* Right: KPI Stat Tiles + Status Callout */}
                                <div className="lg:col-span-8 flex flex-col justify-between gap-3.5">
                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                        <div className="rounded-xl border border-slate-300/80 border-l-[3px] border-l-[#1769E0] dark:border-white/15 dark:border-l-[#38BDF8] bg-white dark:bg-[#0B193E] px-3.5 py-3 shadow-[0_4px_12px_-4px_rgba(16,43,75,0.12)] dark:shadow-[0_6px_16px_-6px_rgba(0,0,0,0.5)]">
                                            <div className="text-[11px] font-light text-slate-800 dark:text-slate-200">
                                                Total Pegawai
                                            </div>
                                            <div className="mt-1 text-lg font-extrabold text-slate-900 dark:text-slate-100">
                                                {quotaCompliance.has_employee_count
                                                    ? quotaCompliance.total_employees?.toLocaleString('id-ID')
                                                    : 'Belum diisi'}
                                            </div>
                                            <div className="mt-0.5 text-[11px] font-light text-slate-800 dark:text-slate-200">
                                                {quotaCompliance.is_state_sector
                                                    ? 'Sektor Publik / BUMN / BUMD'
                                                    : 'Perusahaan Swasta'}
                                            </div>
                                        </div>

                                        <div className="rounded-xl border border-slate-300/80 border-l-[3px] border-l-[#1769E0] dark:border-white/15 dark:border-l-[#38BDF8] bg-white dark:bg-[#0B193E] px-3.5 py-3 shadow-[0_4px_12px_-4px_rgba(16,43,75,0.12)] dark:shadow-[0_6px_16px_-6px_rgba(0,0,0,0.5)]">
                                            <div className="text-[11px] font-light text-slate-800 dark:text-slate-200">
                                                Target Minimal ({quotaCompliance.required_percentage}%)
                                            </div>
                                            <div className="mt-1 text-lg font-extrabold text-slate-900 dark:text-slate-100">
                                                {quotaCompliance.has_employee_count &&
                                                quotaCompliance.required_minimum != null
                                                    ? `${quotaCompliance.required_minimum} orang`
                                                    : 'Belum dihitung'}
                                            </div>
                                            <div className="mt-0.5 text-[11px] font-light text-slate-800 dark:text-slate-200">
                                                Batas minimum UU 8/2016
                                            </div>
                                        </div>

                                        <div className="rounded-xl border border-slate-300/80 border-l-[3px] border-l-[#1769E0] dark:border-white/15 dark:border-l-[#38BDF8] bg-white dark:bg-[#0B193E] px-3.5 py-3 shadow-[0_4px_12px_-4px_rgba(16,43,75,0.12)] dark:shadow-[0_6px_16px_-6px_rgba(0,0,0,0.5)]">
                                            <div className="text-[11px] font-light text-slate-800 dark:text-slate-200">
                                                Pekerja Disabilitas
                                            </div>
                                            <div className="mt-1 text-lg font-extrabold text-blue-700 dark:text-blue-400">
                                                {quotaCompliance.total_disability_employees} orang
                                            </div>
                                            <div className="mt-0.5 text-[11px] font-light text-slate-800 dark:text-slate-200">
                                                Eksisting {quotaCompliance.existing_disability_employees} · Prosera{' '}
                                                {quotaCompliance.hired_disability_via_prosera}
                                            </div>
                                        </div>
                                    </div>

                                    {!quotaCompliance.has_employee_count ? (
                                        <div className="flex items-start gap-2.5 rounded-xl border border-dashed border-slate-200 dark:border-[#2B3750] bg-slate-50/70 dark:bg-[#0A0F1A]/70 px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                                            <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-700 dark:text-blue-400" />
                                            <span>
                                                Klik{' '}
                                                <strong className="text-slate-800 dark:text-slate-100">
                                                    Atur Data Pegawai
                                                </strong>{' '}
                                                untuk mengisi total seluruh pegawai perusahaan agar persentase capaian kuota{' '}
                                                <strong className="text-slate-800 dark:text-slate-100">
                                                    {quotaCompliance.required_percentage}%
                                                </strong>{' '}
                                                terhitung otomatis (saat ini tercatat{' '}
                                                {quotaCompliance.total_disability_employees} pekerja disabilitas).
                                            </span>
                                        </div>
                                    ) : quotaCompliance.is_compliant ? (
                                        <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-3 text-xs text-emerald-800 dark:text-emerald-200">
                                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                                            <span>
                                                Perusahaan sudah memenuhi batas minimal kuota{' '}
                                                <strong>{quotaCompliance.required_percentage}%</strong>.{' '}
                                                {!quotaCompliance.is_state_sector &&
                                                    'Sesuai PP No. 31 Tahun 2026, perusahaan swasta yang memenuhi syarat berpeluang memperoleh insentif dan apresiasi pemerintah.'}
                                            </span>
                                        </div>
                                    ) : (
                                        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/30 px-4 py-3 text-xs text-amber-800 dark:text-amber-200">
                                            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                                            <span>
                                                Masih membutuhkan{' '}
                                                <strong>{quotaCompliance.shortfall} pekerja disabilitas</strong> lagi
                                                untuk memenuhi kuota minimal {quotaCompliance.required_percentage}% sesuai UU
                                                No. 8 Tahun 2016 Pasal 53.
                                            </span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </MotionCard>
                    );
                })()}

                {/* Row 1: 4 Metric Cards */}
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                    {/* Card 1: Lowongan Aktif */}
                    <MotionCard index={0} immediate className="flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 border-t-[3px] border-t-emerald-500 border-b-[3px] border-b-slate-300/80 dark:border-white/15 dark:border-t-emerald-400 dark:border-b-[3px] dark:border-b-black/50 bg-gradient-to-br from-white via-white to-emerald-50/45 dark:from-[#071336] dark:via-[#071336] dark:to-[#050E2A] p-5 shadow-[0_8px_20px_-6px_rgba(16,43,75,0.12),0_3px_6px_-2px_rgba(16,43,75,0.07),inset_0_1px_0_rgba(255,255,255,0.9)] dark:shadow-[0_10px_24px_-6px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.08)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_28px_-8px_rgba(16,43,75,0.18),0_6px_12px_-4px_rgba(16,43,75,0.10)] dark:hover:shadow-[0_16px_32px_-8px_rgba(0,0,0,0.65)]">
                        <div className="flex items-start gap-4">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#E8F8F0] dark:bg-emerald-950/60 text-[#10B981] dark:text-emerald-400 shadow-sm ring-1 ring-inset ring-emerald-500/15">
                                <Briefcase className="h-6 w-6" />
                            </div>
                            <div className="min-w-0 flex-1">
                                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">Lowongan Aktif</p>
                                <div className="mt-1 flex items-baseline gap-2">
                                    <span className="text-3xl font-extrabold tracking-tight text-[#102B4B] dark:text-white">
                                        {stats.active_vacancies}
                                    </span>
                                    <span className="inline-flex items-center rounded-full bg-[#E8F8F0] dark:bg-emerald-950/60 px-2 py-0.5 text-xs font-bold text-[#10B981] dark:text-emerald-400">
                                        ↑ {stats.active_vacancies_growth}
                                    </span>
                                </div>
                                <p className="mt-0.5 text-[11px] font-light text-slate-800 dark:text-slate-200">Dari periode sebelumnya</p>
                            </div>
                        </div>

                        <div className="-mx-5 -mb-5 mt-4 border-t border-slate-200/75 dark:border-white/10 bg-slate-50/90 dark:bg-white/[0.03] px-5 py-3.5">
                            <div className="flex items-end justify-between gap-2">
                                <div className="text-left">
                                    <span className="text-[11px] font-light text-slate-800 dark:text-slate-200">Total Lowongan</span>
                                    <p className="text-sm font-extrabold text-[#102B4B] dark:text-white">{stats.total_vacancies}</p>
                                </div>
                                <div className="text-right">
                                    <span className="text-[11px] font-light text-slate-800 dark:text-slate-200">Draft</span>
                                    <p className="text-sm font-extrabold text-[#102B4B] dark:text-white">{stats.draft_vacancies}</p>
                                </div>
                            </div>
                        </div>
                    </MotionCard>

                    {/* Card 2: Kandidat Masuk */}
                    <MotionCard index={1} immediate className="flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 border-t-[3px] border-t-[#1769E0] border-b-[3px] border-b-slate-300/80 dark:border-white/15 dark:border-t-[#38BDF8] dark:border-b-[3px] dark:border-b-black/50 bg-gradient-to-br from-white via-white to-blue-50/45 dark:from-[#071336] dark:via-[#071336] dark:to-[#050E2A] p-5 shadow-[0_8px_20px_-6px_rgba(16,43,75,0.12),0_3px_6px_-2px_rgba(16,43,75,0.07),inset_0_1px_0_rgba(255,255,255,0.9)] dark:shadow-[0_10px_24px_-6px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.08)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_28px_-8px_rgba(16,43,75,0.18),0_6px_12px_-4px_rgba(16,43,75,0.10)] dark:hover:shadow-[0_16px_32px_-8px_rgba(0,0,0,0.65)]">
                        <div className="flex items-start gap-4">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#EBF3FE] dark:bg-blue-950/60 text-[#1769E0] dark:text-[#38BDF8] shadow-sm ring-1 ring-inset ring-blue-500/15">
                                <Users className="h-6 w-6" />
                            </div>
                            <div className="min-w-0 flex-1">
                                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">Kandidat Masuk</p>
                                <div className="mt-1 flex items-baseline gap-2">
                                    <span className="text-3xl font-extrabold tracking-tight text-[#102B4B] dark:text-white">
                                        {stats.total_candidates.toLocaleString('id-ID')}
                                    </span>
                                    <span className="inline-flex items-center rounded-full bg-[#E8F8F0] dark:bg-emerald-950/60 px-2 py-0.5 text-xs font-bold text-[#10B981] dark:text-emerald-400">
                                        ↑ {stats.candidates_growth}
                                    </span>
                                </div>
                                <p className="mt-0.5 text-[11px] font-light text-slate-800 dark:text-slate-200">Dari periode sebelumnya</p>
                            </div>
                        </div>

                        <div className="-mx-5 -mb-5 mt-4 border-t border-slate-200/75 dark:border-white/10 bg-slate-50/90 dark:bg-white/[0.03] px-5 py-3.5">
                            <div className="flex items-end justify-between gap-2">
                                <div className="text-left">
                                    <span className="text-[11px] font-light text-slate-800 dark:text-slate-200">Kandidat Terverifikasi</span>
                                    <p className="text-sm font-extrabold text-[#102B4B] dark:text-white">
                                        {stats.verified_candidates.toLocaleString('id-ID')}
                                    </p>
                                </div>
                                <div className="text-right">
                                    <span className="text-[11px] font-light text-slate-800 dark:text-slate-200">Belum Verifikasi</span>
                                    <p className="text-sm font-extrabold text-[#102B4B] dark:text-white">
                                        {stats.unverified_candidates}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </MotionCard>

                    {/* Card 3: Lamaran Baru */}
                    <MotionCard index={2} immediate className="flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 border-t-[3px] border-t-cyan-600 border-b-[3px] border-b-slate-300/80 dark:border-white/15 dark:border-t-cyan-400 dark:border-b-[3px] dark:border-b-black/50 bg-gradient-to-br from-white via-white to-cyan-50/45 dark:from-[#071336] dark:via-[#071336] dark:to-[#050E2A] p-5 shadow-[0_8px_20px_-6px_rgba(16,43,75,0.12),0_3px_6px_-2px_rgba(16,43,75,0.07),inset_0_1px_0_rgba(255,255,255,0.9)] dark:shadow-[0_10px_24px_-6px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.08)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_28px_-8px_rgba(16,43,75,0.18),0_6px_12px_-4px_rgba(16,43,75,0.10)] dark:hover:shadow-[0_16px_32px_-8px_rgba(0,0,0,0.65)]">
                        <div className="flex items-start gap-4">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#E0F9FB] dark:bg-cyan-950/60 text-[#008899] dark:text-cyan-300 shadow-sm ring-1 ring-inset ring-cyan-500/15">
                                <FileText className="h-6 w-6" />
                            </div>
                            <div className="min-w-0 flex-1">
                                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">Lamaran Baru</p>
                                <div className="mt-1 flex items-baseline gap-2">
                                    <span className="text-3xl font-extrabold tracking-tight text-[#102B4B] dark:text-white">
                                        {stats.new_applications}
                                    </span>
                                    <span className="inline-flex items-center rounded-full bg-[#E8F8F0] dark:bg-emerald-950/60 px-2 py-0.5 text-xs font-bold text-[#10B981] dark:text-emerald-400">
                                        ↑ {stats.new_applications_growth}
                                    </span>
                                </div>
                                <p className="mt-0.5 text-[11px] font-light text-slate-800 dark:text-slate-200">Dari periode sebelumnya</p>
                            </div>
                        </div>

                        <div className="-mx-5 -mb-5 mt-4 border-t border-slate-200/75 dark:border-white/10 bg-slate-50/90 dark:bg-white/[0.03] px-5 py-3.5">
                            <div className="flex items-end justify-between gap-2">
                                <div className="text-left">
                                    <span className="text-[11px] font-light text-slate-800 dark:text-slate-200">Perlu Ditinjau</span>
                                    <p className="text-sm font-extrabold text-[#102B4B] dark:text-white">{stats.need_review}</p>
                                </div>
                                <div className="text-right">
                                    <span className="text-[11px] font-light text-slate-800 dark:text-slate-200">Sudah Ditinjau</span>
                                    <p className="text-sm font-extrabold text-[#102B4B] dark:text-white">{stats.reviewed}</p>
                                </div>
                            </div>
                        </div>
                    </MotionCard>

                    {/* Card 4: Proses Rekrutmen */}
                    <MotionCard index={3} immediate className="flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 border-t-[3px] border-t-amber-500 border-b-[3px] border-b-slate-300/80 dark:border-white/15 dark:border-t-amber-400 dark:border-b-[3px] dark:border-b-black/50 bg-gradient-to-br from-white via-white to-amber-50/45 dark:from-[#071336] dark:via-[#071336] dark:to-[#050E2A] p-5 shadow-[0_8px_20px_-6px_rgba(16,43,75,0.12),0_3px_6px_-2px_rgba(16,43,75,0.07),inset_0_1px_0_rgba(255,255,255,0.9)] dark:shadow-[0_10px_24px_-6px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.08)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_28px_-8px_rgba(16,43,75,0.18),0_6px_12px_-4px_rgba(16,43,75,0.10)] dark:hover:shadow-[0_16px_32px_-8px_rgba(0,0,0,0.65)]">
                        <div className="flex items-start gap-4">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FEF7EC] dark:bg-amber-950/60 text-[#F59E0B] dark:text-amber-400 shadow-sm ring-1 ring-inset ring-amber-500/15">
                                <GitFork className="h-6 w-6" />
                            </div>
                            <div className="min-w-0 flex-1">
                                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">Proses Rekrutmen</p>
                                <div className="mt-1 flex items-baseline gap-2">
                                    <span className="text-3xl font-extrabold tracking-tight text-[#102B4B] dark:text-white">
                                        {stats.recruitment_process}
                                    </span>
                                    <span className="inline-flex items-center rounded-full bg-[#E8F8F0] dark:bg-emerald-950/60 px-2 py-0.5 text-xs font-bold text-[#10B981] dark:text-emerald-400">
                                        ↑ {stats.recruitment_growth}
                                    </span>
                                </div>
                                <p className="mt-0.5 text-[11px] font-light text-slate-800 dark:text-slate-200">Dari periode sebelumnya</p>
                            </div>
                        </div>

                        <div className="-mx-5 -mb-5 mt-4 border-t border-slate-200/75 dark:border-white/10 bg-slate-50/90 dark:bg-white/[0.03] px-5 py-3.5">
                            <div className="flex items-end justify-between gap-2">
                                <div className="text-left">
                                    <span className="text-[11px] font-light text-slate-800 dark:text-slate-200">Interview</span>
                                    <p className="text-sm font-extrabold text-[#102B4B] dark:text-white">{stats.interview}</p>
                                </div>
                                <div className="text-right">
                                    <span className="text-[11px] font-light text-slate-800 dark:text-slate-200">Dalam Proses Lainnya</span>
                                    <p className="text-sm font-extrabold text-[#102B4B] dark:text-white">{stats.other_process}</p>
                                </div>
                            </div>
                        </div>
                    </MotionCard>
                </div>

                {/* Row 2: Charts (Tren Lamaran Masuk & Distribusi Status Lamaran) */}
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                    {/* Left: Tren Lamaran Masuk (col-span-7) */}
                    <div className="rounded-2xl border border-slate-200/90 border-t-[3px] border-t-[#1769E0]/75 border-b-[3px] border-b-slate-300/80 dark:border-white/15 dark:border-b-[3px] dark:border-b-black/50 bg-gradient-to-br from-white via-white to-slate-50/95 dark:from-[#071336] dark:via-[#071336] dark:to-[#050E2A] p-6 shadow-[0_8px_20px_-6px_rgba(16,43,75,0.12),0_3px_6px_-2px_rgba(16,43,75,0.07),inset_0_1px_0_rgba(255,255,255,0.9)] dark:shadow-[0_10px_24px_-6px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.08)] lg:col-span-7">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex items-center gap-1.5">
                                <h2 className="text-base font-bold text-[#102B4B] dark:text-white">Tren Lamaran Masuk</h2>
                                <Info className="h-4 w-4 text-slate-400" />
                            </div>

                            {/* Filter Tahun HANYA MUNCUL saat SEMUA PERIODE */}
                            {showYearFilterInTrends ? (
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <button
                                            type="button"
                                            className="flex items-center gap-2 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#050E2E] px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 shadow-sm transition hover:bg-slate-50 dark:hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1769E0]"
                                        >
                                            <span>Tahun {activeYear}</span>
                                            <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                                        </button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end" className="w-32 rounded-xl bg-white dark:bg-[#071336] p-1 shadow-lg border border-slate-100 dark:border-white/10">
                                        {yearChoices.map((yr) => (
                                            <DropdownMenuItem
                                                key={yr}
                                                onClick={() => selectTrendYear(yr)}
                                                className={`cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                                                    activeYear === yr
                                                        ? 'bg-blue-50 dark:bg-blue-950/60 text-[#1769E0] dark:text-[#38BDF8]'
                                                        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/5'
                                                }`}
                                            >
                                                Tahun {yr}
                                            </DropdownMenuItem>
                                        ))}
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            ) : (
                                <span className="rounded-md bg-slate-50 dark:bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-slate-500 dark:text-slate-300">
                                    Periode: {activePeriodLabel}
                                </span>
                            )}
                        </div>

                        {/* Legends */}
                        <div className="mt-3 flex items-center gap-5 text-xs">
                            <div className="flex items-center gap-2">
                                <span className="h-2.5 w-2.5 rounded-full bg-[#1769E0]" />
                                <span className="font-medium text-slate-600 dark:text-slate-300">Lamaran Masuk</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="h-2.5 w-2.5 rounded-full bg-[#10B981]" />
                                <span className="font-medium text-slate-600 dark:text-slate-300">Kandidat Unik</span>
                            </div>
                        </div>

                        {/* SVG Line Chart (Flexible & Readable) */}
                        <div className="mt-6 w-full overflow-x-auto">
                            <div className="min-w-[500px]">
                                <svg
                                    viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                                    className="w-full overflow-visible"
                                >
                                    <defs>
                                        <linearGradient id="companyBlueGrad" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="0%" stopColor="#1769E0" stopOpacity="0.16" />
                                            <stop offset="100%" stopColor="#1769E0" stopOpacity="0.0" />
                                        </linearGradient>
                                    </defs>

                                    {/* Horizontal grid lines & dynamic Y tick labels */}
                                    {yTicks.map((val) => {
                                        const y = getY(val);
                                        return (
                                            <g key={val}>
                                                <line
                                                    x1={paddingLeft}
                                                    y1={y}
                                                    x2={chartWidth - paddingRight}
                                                    y2={y}
                                                    stroke="#F1F5F9"
                                                    strokeWidth="1"
                                                />
                                                <text
                                                    x={paddingLeft - 10}
                                                    y={y + 3.5}
                                                    textAnchor="end"
                                                    fontSize="10"
                                                    fill="#94A3B8"
                                                    fontWeight="500"
                                                >
                                                    {val}
                                                </text>
                                            </g>
                                        );
                                    })}

                                    {/* Gradient Area under blue curve */}
                                    {appAreaPoints && (
                                        <polygon points={appAreaPoints} fill="url(#companyBlueGrad)" />
                                    )}

                                    {/* Blue Line (Lamaran Masuk) */}
                                    {appPoints && (
                                        <polyline
                                            fill="none"
                                            stroke="#1769E0"
                                            strokeWidth="2.5"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            points={appPoints}
                                        />
                                    )}

                                    {/* Green Line (Kandidat Unik) */}
                                    {candidatePoints && (
                                        <polyline
                                            fill="none"
                                            stroke="#10B981"
                                            strokeWidth="2.5"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            points={candidatePoints}
                                        />
                                    )}

                                    {/* Data Points and X labels */}
                                    {trends.map((t, i) => {
                                        const x = getX(i);
                                        const yApp = getY(t.applications);
                                        const yCand = getY(t.unique_candidates);
                                        const isHovered = hoveredTrendIndex === i;

                                        return (
                                            <g
                                                key={t.month + i}
                                                className="cursor-pointer"
                                                onMouseEnter={() => setHoveredTrendIndex(i)}
                                                onMouseLeave={() => setHoveredTrendIndex(null)}
                                            >
                                                {/* Vertical guide line on hover */}
                                                {isHovered && (
                                                    <line
                                                        x1={x}
                                                        y1={paddingTop}
                                                        x2={x}
                                                        y2={paddingTop + plotHeight}
                                                        stroke="#CBD5E1"
                                                        strokeWidth="1"
                                                        strokeDasharray="3 3"
                                                    />
                                                )}

                                                {/* Blue Point */}
                                                <circle
                                                    cx={x}
                                                    cy={yApp}
                                                    r={isHovered ? 5.5 : 3.5}
                                                    fill="#FFFFFF"
                                                    stroke="#1769E0"
                                                    strokeWidth={isHovered ? 3 : 2.5}
                                                    className="transition-all"
                                                />

                                                {/* Green Point */}
                                                <circle
                                                    cx={x}
                                                    cy={yCand}
                                                    r={isHovered ? 5.5 : 3.5}
                                                    fill="#FFFFFF"
                                                    stroke="#10B981"
                                                    strokeWidth={isHovered ? 3 : 2.5}
                                                    className="transition-all"
                                                />

                                                {/* X Month/Day Label */}
                                                <text
                                                    x={x}
                                                    y={chartHeight - 8}
                                                    textAnchor="middle"
                                                    fontSize="10"
                                                    fill={isHovered ? '#102B4B' : '#64748B'}
                                                    fontWeight={isHovered ? '700' : '500'}
                                                >
                                                    {t.month}
                                                </text>

                                                {/* Hover Tooltip Box */}
                                                {isHovered && (
                                                    <g transform={`translate(${Math.min(Math.max(x - 55, 10), chartWidth - 120)}, ${Math.max(yApp - 50, 5)})`}>
                                                        <rect
                                                            width="110"
                                                            height="44"
                                                            rx="6"
                                                            fill="#101B4D"
                                                            opacity="0.95"
                                                        />
                                                        <text x="8" y="16" fill="#93C5FD" fontSize="9.5" fontWeight="600">
                                                            {t.month} {showYearFilterInTrends ? activeYear : ''}
                                                        </text>
                                                        <text x="8" y="28" fill="#FFFFFF" fontSize="9" fontWeight="500">
                                                            Lamaran: {t.applications}
                                                        </text>
                                                        <text x="8" y="39" fill="#86EFAC" fontSize="9" fontWeight="500">
                                                            Kandidat: {t.unique_candidates}
                                                        </text>
                                                    </g>
                                                )}
                                            </g>
                                        );
                                    })}
                                </svg>
                            </div>
                        </div>
                    </div>

                    {/* Right: Distribusi Status Lamaran (col-span-5) */}
                    <div className="rounded-2xl border border-slate-200/90 border-t-[3px] border-t-[#1769E0]/75 border-b-[3px] border-b-slate-300/80 dark:border-white/15 dark:border-b-[3px] dark:border-b-black/50 bg-gradient-to-br from-white via-white to-slate-50/95 dark:from-[#071336] dark:via-[#071336] dark:to-[#050E2A] p-6 shadow-[0_8px_20px_-6px_rgba(16,43,75,0.12),0_3px_6px_-2px_rgba(16,43,75,0.07),inset_0_1px_0_rgba(255,255,255,0.9)] dark:shadow-[0_10px_24px_-6px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.08)] lg:col-span-5 flex flex-col justify-between">
                        <div>
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-1.5">
                                    <h2 className="text-base font-bold text-[#102B4B] dark:text-white">Distribusi Status Lamaran</h2>
                                    <Info className="h-4 w-4 text-slate-400" />
                                </div>

                                {/* Filter per Lowongan */}
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <button
                                            type="button"
                                            className="flex max-w-[170px] items-center gap-1.5 rounded-lg border border-slate-200 dark:border-white/10 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/5 truncate"
                                        >
                                            <span className="truncate">{selectedVacancyTitle}</span>
                                            <ChevronDown className="h-3 w-3 shrink-0 text-slate-400" />
                                        </button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end" className="w-56 max-h-60 overflow-y-auto rounded-xl bg-white dark:bg-[#071336] p-1 shadow-lg border border-slate-100 dark:border-white/10">
                                        <DropdownMenuItem
                                            onClick={() => selectVacancyFilter('all')}
                                            className={`cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                                                !filters.vacancy_id || filters.vacancy_id === 'all'
                                                    ? 'bg-blue-50 dark:bg-blue-950/60 text-[#1769E0] dark:text-[#38BDF8]'
                                                    : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/5'
                                            }`}
                                        >
                                            Semua Lowongan
                                        </DropdownMenuItem>
                                        {vacancyOptions.map((v) => (
                                            <DropdownMenuItem
                                                key={v.id}
                                                onClick={() => selectVacancyFilter(v.id)}
                                                className={`cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-semibold truncate ${
                                                    String(filters.vacancy_id) === String(v.id)
                                                        ? 'bg-blue-50 dark:bg-blue-950/60 text-[#1769E0] dark:text-[#38BDF8]'
                                                        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/5'
                                                }`}
                                            >
                                                {v.title}
                                            </DropdownMenuItem>
                                        ))}
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </div>

                            {/* Donut Chart & Legend Side-by-Side */}
                            <div className="mt-6 flex flex-col items-center gap-6 sm:flex-row sm:justify-around">
                                {/* SVG Donut */}
                                <div className="relative flex shrink-0 items-center justify-center">
                                    <svg width="180" height="180" viewBox="0 0 180 180">
                                        {renderDonutSlices(statusDistribution, 62, 22, 90, 90)}
                                    </svg>
                                    <div className="pointer-events-none absolute flex flex-col items-center justify-center text-center">
                                        <span className="text-xl font-extrabold text-[#102B4B] dark:text-white">
                                            {statusDistribution.reduce((acc, curr) => acc + curr.count, 0).toLocaleString('id-ID')}
                                        </span>
                                        <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-400">
                                            Total Lamaran
                                        </span>
                                    </div>
                                </div>

                                {/* Status Legend List */}
                                <div className="w-full sm:w-auto flex-1 space-y-2.5 text-xs">
                                    {statusDistribution.map((item) => (
                                        <div key={item.name} className="flex items-center justify-between gap-4">
                                            <div className="flex items-center gap-2">
                                                <span
                                                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                                                    style={{ backgroundColor: item.color }}
                                                />
                                                <span className="font-semibold text-slate-700 dark:text-slate-300">{item.name}</span>
                                            </div>
                                            <span className="font-extrabold text-[#102B4B] dark:text-white">
                                                {item.count} <span className="font-medium text-slate-400 dark:text-slate-400">({item.percentage}%)</span>
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Bottom link to applications */}
                        <div className="mt-4 border-t border-slate-100 dark:border-white/10 pt-3 text-right">
                            <Link
                                href="/company/applications"
                                className="inline-flex items-center gap-1 text-xs font-bold text-[#1769E0] dark:text-[#38BDF8] hover:underline"
                            >
                                <span>Kelola Seluruh Lamaran</span>
                                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </Link>
                        </div>
                    </div>
                </div>

                {/* Row 3: 3 Bottom Widgets (Grid 3 cols) */}
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                    {/* Widget 1: Lowongan Berdasarkan Kategori */}
                    <div className="rounded-2xl border border-slate-200/90 border-t-[3px] border-t-[#1769E0]/75 border-b-[3px] border-b-slate-300/80 dark:border-white/15 dark:border-b-[3px] dark:border-b-black/50 bg-gradient-to-br from-white via-white to-slate-50/95 dark:from-[#071336] dark:via-[#071336] dark:to-[#050E2A] p-6 shadow-[0_8px_20px_-6px_rgba(16,43,75,0.12),0_3px_6px_-2px_rgba(16,43,75,0.07),inset_0_1px_0_rgba(255,255,255,0.9)] dark:shadow-[0_10px_24px_-6px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.08)]">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-1.5">
                                <h2 className="text-sm font-bold text-[#102B4B] dark:text-white">Lowongan Berdasarkan Kategori</h2>
                                <Info className="h-3.5 w-3.5 text-slate-400" />
                            </div>

                            <span className="rounded-md bg-slate-50 dark:bg-white/5 px-2 py-0.5 text-[11px] font-semibold text-slate-500 dark:text-slate-300">
                                {showYearFilterInTrends ? `Tahun ${activeYear}` : activePeriodLabel}
                            </span>
                        </div>

                        <div className="mt-5 space-y-4">
                            {categoryBreakdown.map((item) => {
                                const renderIcon = () => {
                                    switch (item.icon) {
                                        case 'monitor':
                                            return <Monitor className="h-4 w-4" />;
                                        case 'code':
                                            return <Code2 className="h-4 w-4" />;
                                        case 'user':
                                            return <User className="h-4 w-4" />;
                                        case 'megaphone':
                                            return <Megaphone className="h-4 w-4" />;
                                        default:
                                            return <MoreHorizontal className="h-4 w-4" />;
                                    }
                                };

                                return (
                                    <div key={item.name} className="flex items-center gap-3">
                                        <div
                                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg dark:!bg-white/5"
                                            style={{ backgroundColor: `${item.color}15`, color: item.color }}
                                        >
                                            {renderIcon()}
                                        </div>

                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center justify-between text-xs">
                                                <span className="font-semibold text-slate-700 dark:text-slate-200 truncate">{item.name}</span>
                                                <span className="font-extrabold text-[#102B4B] dark:text-white ml-2">{item.count}</span>
                                            </div>
                                            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-[#050E2E]">
                                                <div
                                                    className="h-full rounded-full transition-all duration-500"
                                                    style={{
                                                        width: `${Math.min(100, (item.count / Math.max(1, item.max)) * 100)}%`,
                                                        backgroundColor: item.color,
                                                    }}
                                                />
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Widget 2: Status Lowongan */}
                    <div className="rounded-2xl border border-slate-200/90 border-t-[3px] border-t-[#1769E0]/75 border-b-[3px] border-b-slate-300/80 dark:border-white/15 dark:border-b-[3px] dark:border-b-black/50 bg-gradient-to-br from-white via-white to-slate-50/95 dark:from-[#071336] dark:via-[#071336] dark:to-[#050E2A] p-6 shadow-[0_8px_20px_-6px_rgba(16,43,75,0.12),0_3px_6px_-2px_rgba(16,43,75,0.07),inset_0_1px_0_rgba(255,255,255,0.9)] dark:shadow-[0_10px_24px_-6px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.08)] flex flex-col justify-between">
                        <div>
                            <div className="flex items-center gap-1.5">
                                <h2 className="text-sm font-bold text-[#102B4B] dark:text-white">Status Lowongan</h2>
                                <Info className="h-3.5 w-3.5 text-slate-400" />
                            </div>

                            <div className="mt-5 flex flex-col items-center gap-5 sm:flex-row sm:justify-around">
                                {/* SVG Donut */}
                                <div className="relative flex shrink-0 items-center justify-center">
                                    <svg width="150" height="150" viewBox="0 0 150 150">
                                        {renderDonutSlices(vacancyStatus, 50, 18, 75, 75)}
                                    </svg>
                                    <div className="pointer-events-none absolute flex flex-col items-center justify-center text-center">
                                        <span className="text-xl font-extrabold text-[#102B4B] dark:text-white">
                                            {vacancyStatus.reduce((acc, curr) => acc + curr.count, 0)}
                                        </span>
                                        <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-400">
                                            Total Lowongan
                                        </span>
                                    </div>
                                </div>

                                {/* Status Legend List */}
                                <div className="space-y-3 text-xs w-full sm:w-auto">
                                    {vacancyStatus.map((item) => (
                                        <div key={item.label} className="flex items-center justify-between sm:justify-start gap-4">
                                            <div className="flex items-center gap-2">
                                                <span
                                                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                                                    style={{ backgroundColor: item.color }}
                                                />
                                                <span className="font-semibold text-slate-700 dark:text-slate-300">{item.label}</span>
                                            </div>
                                            <span className="font-extrabold text-[#102B4B] dark:text-white">
                                                {item.count} <span className="font-medium text-slate-400 dark:text-slate-400">({item.percentage}%)</span>
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <div className="mt-4 border-t border-slate-100 dark:border-white/10 pt-3 text-right">
                            <Link
                                href="/company/vacancies"
                                className="inline-flex items-center gap-1 text-xs font-bold text-[#1769E0] dark:text-[#38BDF8] hover:underline"
                            >
                                <span>Kelola Lowongan</span>
                                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </Link>
                        </div>
                    </div>

                    {/* Widget 3: Aktivitas Terbaru */}
                    <div className="rounded-2xl border border-slate-200/90 border-t-[3px] border-t-[#1769E0]/75 border-b-[3px] border-b-slate-300/80 dark:border-white/15 dark:border-b-[3px] dark:border-b-black/50 bg-gradient-to-br from-white via-white to-slate-50/95 dark:from-[#071336] dark:via-[#071336] dark:to-[#050E2A] p-6 shadow-[0_8px_20px_-6px_rgba(16,43,75,0.12),0_3px_6px_-2px_rgba(16,43,75,0.07),inset_0_1px_0_rgba(255,255,255,0.9)] dark:shadow-[0_10px_24px_-6px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.08)] flex flex-col justify-between">
                        <div>
                            <div className="flex items-center justify-between">
                                <h2 className="text-sm font-bold text-[#102B4B] dark:text-white">Aktivitas Terbaru</h2>
                                <Link
                                    href="/company/applications"
                                    className="text-xs font-bold text-[#1769E0] dark:text-[#38BDF8] hover:underline"
                                >
                                    Lihat Semua
                                </Link>
                            </div>

                            {recentActivities.length === 0 ? (
                                <div className="flex flex-col items-center justify-center py-8 text-center">
                                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 dark:bg-white/5 text-slate-400">
                                        <FileText className="h-5 w-5" />
                                    </div>
                                    <p className="mt-2 text-xs font-semibold text-slate-700 dark:text-slate-200">Belum Ada Aktivitas</p>
                                    <p className="mt-0.5 text-[11px] text-slate-400">Tidak ada lamaran masuk pada periode ini.</p>
                                </div>
                            ) : (
                                <div className="mt-4 space-y-3.5">
                                    {recentActivities.map((act) => {
                                        const renderActivityIcon = () => {
                                            switch (act.icon) {
                                                case 'file':
                                                    return <FileText className="h-4 w-4" />;
                                                case 'briefcase':
                                                    return <Briefcase className="h-4 w-4" />;
                                                case 'user':
                                                    return <Users className="h-4 w-4" />;
                                                case 'check':
                                                    return <CheckCircle2 className="h-4 w-4" />;
                                                default:
                                                    return <FileText className="h-4 w-4" />;
                                            }
                                        };

                                        return (
                                            <div key={act.id} className="flex items-start gap-3">
                                                <div
                                                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl mt-0.5 dark:!bg-blue-950/60 dark:!text-[#38BDF8]"
                                                    style={{ backgroundColor: act.bgColor, color: act.color }}
                                                >
                                                    {renderActivityIcon()}
                                                </div>
                                                <div className="min-w-0 flex-1">
                                                    <p className="text-xs font-medium leading-snug text-slate-800 dark:text-white line-clamp-2">
                                                        {act.title}
                                                    </p>
                                                    <p className="mt-0.5 text-[10px] text-slate-400 font-medium">
                                                        {act.time}
                                                    </p>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        <div className="mt-4 border-t border-slate-100 dark:border-white/10 pt-3 text-center">
                            <Link
                                href="/company/vacancies/create"
                                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1769E0] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#1258c2] transition"
                            >
                                <Briefcase className="h-3.5 w-3.5" />
                                <span>Pasang Lowongan Baru</span>
                            </Link>
                        </div>
                    </div>
                </div>

                {/* Row 4: Daftar Lowongan Terbaru Perusahaan */}
                <div className="rounded-2xl border border-slate-200/90 border-t-[3px] border-t-[#1769E0]/75 border-b-[3px] border-b-slate-300/80 dark:border-white/15 dark:border-b-[3px] dark:border-b-black/50 bg-gradient-to-br from-white via-white to-slate-50/95 dark:from-[#071336] dark:via-[#071336] dark:to-[#050E2A] p-6 shadow-[0_8px_20px_-6px_rgba(16,43,75,0.12),0_3px_6px_-2px_rgba(16,43,75,0.07),inset_0_1px_0_rgba(255,255,255,0.9)] dark:shadow-[0_10px_24px_-6px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.08)]">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h2 className="text-base font-bold text-[#102B4B] dark:text-white">
                                Lowongan Perusahaan Terbaru
                            </h2>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                Ringkasan lowongan terbaru lengkap dengan label aksesibilitas dan model kerja.
                            </p>
                        </div>
                        <Link
                            href="/company/vacancies"
                            className="inline-flex items-center gap-1 text-xs font-bold text-[#1769E0] dark:text-[#38BDF8] hover:underline"
                        >
                            <span>Lihat Semua Lowongan</span>
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                    </div>

                    {recentVacancies.length === 0 ? (
                        <div className="mt-4 rounded-xl border border-dashed border-slate-200 dark:border-white/10 py-8 text-center text-xs text-slate-400">
                            Belum ada lowongan yang dibuat oleh perusahaan Anda.
                        </div>
                    ) : (
                        <div className="mt-4 divide-y divide-slate-100 dark:divide-white/10">
                            {recentVacancies.map((vac) => {
                                const statusTone =
                                    vac.status === 'active'
                                        ? 'bg-[#E8F8F0] text-[#10B981] dark:bg-emerald-950/60 dark:text-emerald-400'
                                        : vac.status === 'closed'
                                        ? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                                        : 'bg-[#FEF7EC] text-[#F59E0B] dark:bg-amber-950/60 dark:text-amber-400';
                                const statusText =
                                    vac.status === 'active' ? 'Aktif' : vac.status === 'closed' ? 'Ditutup' : 'Draft';

                                return (
                                    <div
                                        key={vac.id}
                                        className="flex flex-col gap-2.5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                                    >
                                        <div className="min-w-0 space-y-1.5">
                                            <Link
                                                href={`/jobs/${vac.slug}`}
                                                className="block truncate text-sm font-bold text-[#102B4B] dark:text-white hover:text-[#1769E0] dark:hover:text-[#38BDF8] transition"
                                            >
                                                {vac.title}
                                            </Link>
                                            <div className="flex flex-wrap items-center gap-1.5">
                                                <DisabilityFriendlyBadge isForDisability={vac.is_for_disability} />
                                                <WorkModelBadge workModel={vac.work_model} />
                                                <span className="text-xs text-slate-500 dark:text-slate-400">
                                                    {vac.location}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-3 shrink-0">
                                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                                                <Users className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                                                {vac.applications_count ?? 0} pelamar
                                            </span>
                                            <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${statusTone}`}>
                                                {statusText}
                                            </span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </CompanyLayout>
    );
}
