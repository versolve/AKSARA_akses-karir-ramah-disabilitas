import { DisabilityFriendlyBadge, WorkModelBadge } from '@/components/vacancies/VacancyBadges';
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
import AdminLayout from '@/layouts/admin-layout';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
  Accessibility,
  AlertCircle,
  AlertTriangle,
  BriefcaseBusiness,
  Building2,
  Calendar,
  CheckCircle2,
  Clock3,
  Coins,
  ExternalLink,
  Eye,
  FileText,
  Globe2,
  Image as ImageIcon,
  Mail,
  MapPin,
  MoreVertical,
  Search,
  Tag,
  Trash2,
  UserCheck,
  UserRound,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { useState, type FormEvent, type ReactElement } from 'react';

interface CompanyInfo {
  id: number;
  company_name: string;
  industry?: string;
  website?: string;
  address?: string;
  description?: string;
  logo_path?: string;
  logo_url?: string;
  user?: {
    name: string;
    email: string;
    avatar?: string;
    is_disabled?: boolean;
  };
}

interface AccessibilityItem {
  id: number;
  accommodation_type: string;
  description?: string;
}

interface VacancyItem {
  id: number;
  title: string;
  slug: string;
  description?: string;
  job_type?: string;
  work_model: string;
  location: string;
  salary_min?: number;
  salary_max?: number;
  is_salary_public?: boolean;
  experience_level?: string;
  requirements?: unknown;
  skills_required?: unknown;
  skills_list?: string[];
  is_for_disability?: boolean;
  status: 'active' | 'closed' | 'draft';
  created_at: string;
  deadline?: string | null;
  quota?: number | null;
  hired_count?: number;
  is_expired?: boolean;
  is_quota_full?: boolean;
  applications_count: number;
  company_profile: CompanyInfo;
  accessibilities?: AccessibilityItem[];
}

interface Props {
  vacancies: {
    data: VacancyItem[];
    links: Array<{ url: string | null; label: string; active: boolean }>;
  };
  filters: {
    status?: string;
    search?: string;
    work_model?: string;
    disability?: string;
  };
  counts?: {
    total: number;
    active: number;
    closed: number;
    draft: number;
  };
}

const numberFormat = new Intl.NumberFormat('id-ID');

function initials(name: string): string {
  if (!name) return '??';
  return name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase();
}

function getCompanyLogoUrl(company?: CompanyInfo | null): string | null {
  if (!company) return null;
  const raw = company.logo_url || company.logo_path || company.user?.avatar;
  if (!raw) return null;
  if (raw.startsWith('http://') || raw.startsWith('https://') || raw.startsWith('/')) {
    return raw;
  }
  return `/storage/${raw}`;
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
    return Object.values(reqs as Record<string, unknown>).filter(
      (r): r is string => typeof r === 'string' && r.trim().length > 0
    );
  }
  return [];
}

function parseSkillsMetadata(vacancy: VacancyItem): {
  skills: string[];
  responsibilities: string[];
  category?: string;
  quota?: string;
} {
  let raw = vacancy.skills_required;
  if (typeof raw === 'string') {
    try {
      raw = JSON.parse(raw);
    } catch {
      const split = raw.split(',').map((s) => s.trim()).filter(Boolean);
      return { skills: split, responsibilities: [] };
    }
  }

  if (Array.isArray(raw)) {
    return {
      skills: raw.filter((s): s is string => typeof s === 'string' && s.trim().length > 0),
      responsibilities: [],
    };
  }

  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    const skillsFromObj = Array.isArray(obj.skills)
      ? obj.skills.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
      : [];
    const skills =
      skillsFromObj.length > 0
        ? skillsFromObj
        : Array.isArray(vacancy.skills_list)
          ? vacancy.skills_list
          : [];
    const responsibilities = Array.isArray(obj.responsibilities)
      ? obj.responsibilities.filter((r): r is string => typeof r === 'string' && r.trim().length > 0)
      : [];
    const category = typeof obj.category === 'string' && obj.category.trim() ? obj.category.trim() : undefined;
    const quota =
      typeof obj.quota === 'string' || typeof obj.quota === 'number'
        ? String(obj.quota).trim() || undefined
        : undefined;

    return { skills, responsibilities, category, quota };
  }

  return {
    skills: Array.isArray(vacancy.skills_list) ? vacancy.skills_list : [],
    responsibilities: [],
  };
}

function formatSalary(min?: number, max?: number, isPublic?: boolean): string {
  if (isPublic === false) return 'Dirahasiakan';
  if (!min && !max) return 'Gaji belum ditentukan';
  if (min && max) return `Rp ${numberFormat.format(min)} - ${numberFormat.format(max)}`;
  if (min) return `Mulai dari Rp ${numberFormat.format(min)}`;
  return `Hingga Rp ${numberFormat.format(max!)}`;
}

function statusBadge(status: VacancyItem['status']): ReactElement {
  if (status === 'active') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 dark:border dark:border-emerald-800/40 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-400">
        <CheckCircle2 className="h-3.5 w-3.5" />
        Aktif
      </span>
    );
  }
  if (status === 'closed') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 dark:bg-slate-800 dark:border dark:border-white/10 px-3 py-1 text-xs font-bold text-slate-600 dark:text-slate-300">
        <XCircle className="h-3.5 w-3.5" />
        Ditutup
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 dark:bg-amber-950/60 dark:border dark:border-amber-800/40 px-3 py-1 text-xs font-bold text-amber-700 dark:text-amber-400">
      <Clock3 className="h-3.5 w-3.5" />
      Draft
    </span>
  );
}

export default function AdminVacanciesIndex({ vacancies, filters, counts }: Props): ReactElement {
  const { flash } = usePage().props as { flash?: { status?: string; error?: string } };
  const [status, setStatus] = useState(filters.status ?? '');
  const [search, setSearch] = useState(filters.search ?? '');
  const [workModel, setWorkModel] = useState(filters.work_model ?? '');
  const [disability, setDisability] = useState(filters.disability ?? '');
  const [selectedVacancy, setSelectedVacancy] = useState<VacancyItem | null>(null);
  const [drawerTab, setDrawerTab] = useState<'details' | 'company'>('details');
  const [reactivatingVacancy, setReactivatingVacancy] = useState<VacancyItem | null>(null);
  const [reactivateDeadlineMode, setReactivateDeadlineMode] = useState<'keep' | 'limited' | 'unlimited'>('unlimited');
  const [reactivateDeadline, setReactivateDeadline] = useState('');
  const [reactivateQuota, setReactivateQuota] = useState('');
  const [isReactivating, setIsReactivating] = useState(false);

  const todayString = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

  const applyFilters = (
    nextStatus = status,
    nextWorkModel = workModel,
    nextDisability = disability,
  ): void => {
    router.get(
      '/admin/vacancies',
      {
        status: nextStatus || undefined,
        search: search || undefined,
        work_model: nextWorkModel || undefined,
        disability: nextDisability || undefined,
      },
      { preserveState: true, preserveScroll: true }
    );
  };

  const handleUpdateStatus = (vacancy: VacancyItem, newStatus: string): void => {
    if (newStatus === 'active' && (vacancy.is_expired || vacancy.is_quota_full)) {
      setReactivatingVacancy(vacancy);
      setReactivateDeadlineMode(vacancy.is_expired ? 'unlimited' : 'keep');
      setReactivateDeadline(todayString);
      const minQuota = (vacancy.hired_count ?? 0) + 1;
      setReactivateQuota(String(Math.max(vacancy.quota ?? minQuota, vacancy.is_quota_full ? minQuota : 1)));
      return;
    }

    router.patch(
      `/admin/vacancies/${vacancy.id}/status`,
      { status: newStatus },
      {
        preserveScroll: true,
        onSuccess: () => {
          setSelectedVacancy((current) =>
            current && current.id === vacancy.id
              ? { ...current, status: newStatus as VacancyItem['status'] }
              : current
          );
        },
      }
    );
  };

  const handleSubmitReactivate = (e: FormEvent): void => {
    e.preventDefault();
    if (!reactivatingVacancy) return;

    setIsReactivating(true);
    router.patch(
      `/admin/vacancies/${reactivatingVacancy.id}/status`,
      {
        status: 'active',
        deadline_mode: reactivatingVacancy.is_expired ? reactivateDeadlineMode : 'keep',
        deadline: reactivateDeadlineMode === 'limited' ? reactivateDeadline : null,
        quota: reactivatingVacancy.is_quota_full ? parseInt(reactivateQuota, 10) : undefined,
      },
      {
        preserveScroll: true,
        onSuccess: () => {
          setIsReactivating(false);
          const targetId = reactivatingVacancy.id;
          setReactivatingVacancy(null);
          setSelectedVacancy((current) =>
            current && current.id === targetId
              ? { ...current, status: 'active', is_expired: false, is_quota_full: false }
              : current
          );
        },
        onError: () => {
          setIsReactivating(false);
        },
      }
    );
  };

  const handleTakedown = (vacancyId: number, title: string): void => {
    if (confirm(`PERINGATAN: Anda yakin ingin men-takedown lowongan "${title}"? Lowongan akan ditarik dari katalog publik.`)) {
      router.delete(`/admin/vacancies/${vacancyId}`, {
        preserveScroll: true,
        onSuccess: () => setSelectedVacancy(null),
      });
    }
  };

  const openVacancyDetails = (vacancy: VacancyItem): void => {
    setSelectedVacancy(vacancy);
    setDrawerTab('details');
  };

  const totalCount = counts?.total ?? 0;
  const activeCount = counts?.active ?? 0;
  const closedCount = counts?.closed ?? 0;
  const draftCount = counts?.draft ?? 0;
  const activeStatus = filters.status ?? '';
  const selectedSkillsMeta = selectedVacancy ? parseSkillsMetadata(selectedVacancy) : null;
  const selectedRequirements = selectedVacancy ? parseRequirementsList(selectedVacancy.requirements) : [];

  return (
    <AdminLayout>
      <Head title="Kelola Lowongan - Prosera" />
      <main className="min-h-screen bg-[#F5F9FD] dark:bg-[#020B3C] px-4 py-6 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-[1440px]">
          {flash?.status && (
            <div className="mb-4 flex items-center gap-2.5 rounded-2xl border border-emerald-200 dark:border-emerald-800/40 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3 text-xs sm:text-sm font-semibold text-emerald-800 dark:text-emerald-300 shadow-xs">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>{flash.status}</span>
            </div>
          )}
          {flash?.error && (
            <div className="mb-4 flex items-center gap-2.5 rounded-2xl border border-rose-200 dark:border-rose-800/40 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-xs sm:text-sm font-semibold text-rose-800 dark:text-rose-300 shadow-xs">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
              <span>{flash.error}</span>
            </div>
          )}

          <header className="mb-6">
            <p className="mb-2 text-sm font-semibold text-blue-600 dark:text-blue-400">Manajemen platform</p>
            <h1 className="text-3xl font-extrabold tracking-tight text-[#102B4B] dark:text-white sm:text-4xl">
              Kelola lowongan
            </h1>
            <p className="mt-2 max-w-3xl text-sm text-slate-500 dark:text-slate-400">
              Tinjau dan kelola seluruh lowongan kerja yang dibuat mitra perusahaan di Prosera.
            </p>
          </header>

          {/* Cards Ringkasan */}
          <section className="mb-6 grid gap-4 sm:grid-cols-4" aria-label="Ringkasan lowongan">
            {[
              { label: 'Semua lowongan', value: totalCount, icon: BriefcaseBusiness, tone: 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400' },
              { label: 'Lowongan aktif', value: activeCount, icon: CheckCircle2, tone: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400' },
              { label: 'Lowongan ditutup', value: closedCount, icon: XCircle, tone: 'bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300' },
              { label: 'Menunggu review / draft', value: draftCount, icon: Clock3, tone: 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400' },
            ].map(({ label, value, icon: Icon, tone }) => (
              <article
                key={label}
                className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#071336] p-5 shadow-[0_8px_24px_rgba(31,65,114,0.05)]"
              >
                <div className="flex items-center gap-3">
                  <div className={`rounded-xl p-3 ${tone}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-500 dark:text-slate-400">{label}</p>
                    <p className="text-2xl font-extrabold text-[#102B4B] dark:text-white">{numberFormat.format(value)}</p>
                  </div>
                </div>
              </article>
            ))}
          </section>

          {/* Tabel Lowongan */}
          <section className="overflow-hidden rounded-2xl border border-slate-200/80 dark:border-[#1E2B4D] bg-white dark:bg-[#050E2E] shadow-[0_8px_24px_rgba(31,65,114,0.05)]">
            {/* Status Tabs */}
            <nav className="flex overflow-x-auto border-b border-slate-100 dark:border-[#1E2B4D] px-4 sm:px-6" aria-label="Status lowongan">
              {[
                { label: `Semua (${totalCount})`, value: '' },
                { label: `Aktif (${activeCount})`, value: 'active' },
                { label: `Ditutup (${closedCount})`, value: 'closed' },
                { label: `Draft (${draftCount})`, value: 'draft' },
              ].map((tab) => (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => {
                    setStatus(tab.value);
                    applyFilters(tab.value);
                  }}
                  className={`min-h-14 shrink-0 border-b-2 px-4 text-sm font-bold transition cursor-pointer ${
                    activeStatus === tab.value
                      ? 'border-blue-600 dark:border-[#38BDF8] text-blue-700 dark:text-[#38BDF8]'
                      : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
                  }`}
                  aria-current={activeStatus === tab.value ? 'page' : undefined}
                >
                  {tab.label}
                </button>
              ))}
            </nav>

            {/* Filter & Search Bar */}
            <div className="flex flex-col gap-3 border-b border-slate-100 dark:border-[#1E2B4D] p-4 sm:flex-row sm:items-center sm:p-5">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                <Input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  onKeyDown={(event) => event.key === 'Enter' && applyFilters()}
                  placeholder="Cari judul lowongan, lokasi, atau nama perusahaan..."
                  aria-label="Cari lowongan"
                  className="min-h-11 rounded-xl pl-10 dark:border-[#1E2B4D] dark:bg-[#050E2E] dark:text-white dark:placeholder:text-slate-500"
                />
              </div>
              <select
                value={status}
                onChange={(event) => {
                  setStatus(event.target.value);
                  applyFilters(event.target.value, workModel, disability);
                }}
                className="min-h-11 rounded-xl border border-slate-200 dark:border-[#1E2B4D] bg-white dark:bg-[#050E2E] px-3 text-sm text-slate-600 dark:text-slate-200 cursor-pointer"
                aria-label="Filter status"
              >
                <option value="">Semua status</option>
                <option value="active">Aktif</option>
                <option value="closed">Ditutup</option>
                <option value="draft">Draft</option>
              </select>
              <select
                value={workModel}
                onChange={(event) => {
                  setWorkModel(event.target.value);
                  applyFilters(status, event.target.value, disability);
                }}
                className="min-h-11 rounded-xl border border-slate-200 dark:border-[#1E2B4D] bg-white dark:bg-[#050E2E] px-3 text-sm text-slate-600 dark:text-slate-200 cursor-pointer"
                aria-label="Filter model kerja"
              >
                <option value="">Semua model kerja</option>
                <option value="remote">Remote</option>
                <option value="hybrid">Hybrid</option>
                <option value="onsite">Onsite</option>
              </select>
              <select
                value={disability}
                onChange={(event) => {
                  setDisability(event.target.value);
                  applyFilters(status, workModel, event.target.value);
                }}
                className="min-h-11 rounded-xl border border-slate-200 dark:border-[#1E2B4D] bg-white dark:bg-[#050E2E] px-3 text-sm text-slate-600 dark:text-slate-200 cursor-pointer"
                aria-label="Filter aksesibilitas disabilitas"
              >
                <option value="">Semua aksesibilitas</option>
                <option value="inclusive">Ramah Disabilitas</option>
                <option value="non_disability">Non-Disabilitas</option>
              </select>
              <Button
                onClick={() => applyFilters()}
                className="min-h-11 rounded-xl bg-[#1769E0] px-5 hover:bg-[#1254B5] text-white cursor-pointer"
              >
                Cari
              </Button>
            </div>

            {/* Table Content */}
            <div className="overflow-x-auto">
              <table className="min-w-[960px] w-full text-left text-sm">
                <thead className="bg-[#F8FBFF] dark:bg-[#050E2E] border-b border-slate-200/80 dark:border-[#1E2B4D] text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="px-5 py-4">Lowongan</th>
                    <th className="px-5 py-4">Perusahaan</th>
                    <th className="px-5 py-4">Lokasi & Model</th>
                    <th className="px-5 py-4">Pelamar</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#1E2B4D]">
                  {vacancies.data.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-12 text-center text-slate-400">
                        Tidak ada lowongan ditemukan.
                      </td>
                    </tr>
                  ) : (
                    vacancies.data.map((vacancy) => (
                      <tr
                        key={vacancy.id}
                        onClick={() => openVacancyDetails(vacancy)}
                        className="hover:bg-slate-50 dark:hover:bg-[#0E2254] cursor-pointer transition group"
                      >
                        {/* Judul Lowongan */}
                        <td className="px-5 py-4">
                          <div className="text-left space-y-1.5">
                            <span className="block font-bold text-slate-800 dark:text-white group-hover:text-[#1769E0] dark:group-hover:text-[#38BDF8] transition">
                              {vacancy.title}
                            </span>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <DisabilityFriendlyBadge isForDisability={vacancy.is_for_disability} />
                              <WorkModelBadge workModel={vacancy.work_model} />
                            </div>
                            <span className="block text-xs text-slate-500 dark:text-slate-400">
                              {new Date(vacancy.created_at).toLocaleDateString('id-ID', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                              })}
                            </span>
                          </div>
                        </td>

                        {/* Perusahaan (dengan Foto Profil / Logo) */}
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2.5">
                            <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg overflow-hidden border border-slate-200 dark:border-white/10 bg-white dark:bg-[#050E2E] shadow-2xs">
                              {getCompanyLogoUrl(vacancy.company_profile) ? (
                                <img
                                  src={getCompanyLogoUrl(vacancy.company_profile)!}
                                  alt={vacancy.company_profile?.company_name}
                                  className="h-full w-full object-cover object-center"
                                  onError={(e) => {
                                    (e.currentTarget as HTMLElement).style.display = 'none';
                                    (e.currentTarget.nextElementSibling as HTMLElement)?.classList.remove('hidden');
                                  }}
                                />
                              ) : null}
                              <span
                                className={`flex h-full w-full items-center justify-center bg-blue-50 dark:bg-blue-950/40 font-bold text-[10px] text-[#1769E0] dark:text-[#38BDF8] ${
                                  getCompanyLogoUrl(vacancy.company_profile) ? 'hidden' : ''
                                }`}
                              >
                                {initials(vacancy.company_profile?.company_name ?? 'P')}
                              </span>
                            </div>
                            <div>
                              <span className="block font-semibold text-slate-700 dark:text-slate-200">
                                {vacancy.company_profile?.company_name ?? 'Perusahaan'}
                              </span>
                              {vacancy.company_profile?.industry && (
                                <span className="block text-[11px] text-slate-400">
                                  {vacancy.company_profile.industry}
                                </span>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Lokasi & Model */}
                        <td className="px-5 py-4 text-slate-600 dark:text-slate-300">
                          <div className="space-y-1">
                            <WorkModelBadge workModel={vacancy.work_model} />
                            <span className="block text-xs text-slate-600 dark:text-slate-300">{vacancy.location}</span>
                          </div>
                        </td>

                        {/* Pelamar */}
                        <td className="px-5 py-4">
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 dark:bg-white/10 px-2.5 py-1 text-xs font-bold text-slate-700 dark:text-slate-200">
                            <Users className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                            {vacancy.applications_count}
                          </span>
                        </td>

                        {/* Status */}
                        <td className="px-5 py-4">{statusBadge(vacancy.status)}</td>

                        {/* Aksi: Menu Titik 3 */}
                        <td className="px-5 py-4 text-center" onClick={(e) => e.stopPropagation()}>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <button
                                type="button"
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10 hover:text-slate-800 dark:hover:text-white transition cursor-pointer"
                                aria-label={`Menu aksi untuk lowongan ${vacancy.title}`}
                              >
                                <MoreVertical className="h-4 w-4" />
                              </button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent
                              align="end"
                              side="bottom"
                              sideOffset={6}
                              className="w-48 rounded-xl border border-slate-100 dark:border-white/10 bg-white dark:bg-[#071336] p-1 text-left shadow-xl ring-1 ring-black/5"
                            >
                              <DropdownMenuItem
                                onSelect={() => openVacancyDetails(vacancy)}
                                onClick={() => openVacancyDetails(vacancy)}
                                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/10 cursor-pointer"
                              >
                                <Eye className="h-3.5 w-3.5 text-slate-400" />
                                Lihat Detail
                              </DropdownMenuItem>

                              <DropdownMenuItem asChild>
                                <a
                                  href={`/jobs/${vacancy.slug}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/10 cursor-pointer"
                                >
                                  <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
                                  Buka di Publik
                                </a>
                              </DropdownMenuItem>

                              {vacancy.status === 'active' ? (
                                <DropdownMenuItem
                                  onSelect={() => handleUpdateStatus(vacancy, 'closed')}
                                  onClick={() => handleUpdateStatus(vacancy, 'closed')}
                                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/30 cursor-pointer"
                                >
                                  <XCircle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                                  Tutup Lowongan
                                </DropdownMenuItem>
                              ) : (
                                <DropdownMenuItem
                                  onSelect={() => handleUpdateStatus(vacancy, 'active')}
                                  onClick={() => handleUpdateStatus(vacancy, 'active')}
                                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 cursor-pointer"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                                  Aktifkan Lowongan
                                </DropdownMenuItem>
                              )}

                              <DropdownMenuItem
                                onSelect={() => handleTakedown(vacancy.id, vacancy.title)}
                                onClick={() => handleTakedown(vacancy.id, vacancy.title)}
                                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400" />
                                Takedown Lowongan
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Links */}
            {vacancies.links && vacancies.links.length > 3 && (
              <div className="flex flex-wrap justify-center gap-1.5 border-t border-slate-100 dark:border-white/10 p-4">
                {vacancies.links.map((link, index) => (
                  <Link
                    key={index}
                    href={link.url ?? '#'}
                    dangerouslySetInnerHTML={{ __html: link.label }}
                    className={`flex min-h-10 min-w-10 items-center justify-center rounded-lg px-3 text-xs font-bold transition ${
                      link.active
                        ? 'bg-[#1769E0] text-white'
                        : link.url
                        ? 'border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 dark:hover:bg-white/10'
                        : 'bg-slate-50 dark:bg-white/5 text-slate-300 dark:text-slate-600'
                    }`}
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      </main>

      {/* Detail Lowongan Drawer (Full Height Above Header with Backdrop Blur) */}
      {selectedVacancy && (
        <div
          className="fixed inset-0 z-[60] flex justify-end bg-slate-900/50 animate-in fade-in duration-200"
          onClick={() => setSelectedVacancy(null)}
          aria-hidden="true"
        >
          <aside
            className="relative flex h-full w-full max-w-xl flex-col bg-white dark:bg-[#071336] shadow-2xl animate-in slide-in-from-right duration-300 border-l dark:border-white/10"
            onClick={(e) => e.stopPropagation()}
            aria-label="Detail lowongan kerja"
          >
            {/* Drawer Header */}
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/10 px-6 py-4 bg-slate-50/70 dark:bg-[#050E2E] shrink-0">
              <h2 className="text-base font-extrabold text-[#102B4B] dark:text-white">Detail Lowongan Pekerjaan</h2>
              <button
                type="button"
                onClick={() => setSelectedVacancy(null)}
                className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-200 dark:hover:bg-white/10 hover:text-slate-800 dark:hover:text-white transition cursor-pointer"
                aria-label="Tutup detail"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Profile Brief with Company Logo */}
            <div className="flex items-center gap-4 border-b border-slate-100 dark:border-white/10 px-6 py-5 shrink-0 bg-white dark:bg-[#071336]">
              <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl overflow-hidden border border-slate-200 dark:border-white/10 bg-white dark:bg-[#050E2E] shadow-xs p-0.5">
                {getCompanyLogoUrl(selectedVacancy.company_profile) ? (
                  <img
                    src={getCompanyLogoUrl(selectedVacancy.company_profile)!}
                    alt={selectedVacancy.company_profile?.company_name}
                    className="h-full w-full rounded-xl object-cover object-center"
                    onError={(e) => {
                      (e.currentTarget as HTMLElement).style.display = 'none';
                      (e.currentTarget.nextElementSibling as HTMLElement)?.classList.remove('hidden');
                    }}
                  />
                ) : null}
                <span
                  className={`flex h-full w-full items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/40 text-lg font-black text-[#1769E0] dark:text-[#38BDF8] ${
                    getCompanyLogoUrl(selectedVacancy.company_profile) ? 'hidden' : ''
                  }`}
                >
                  {initials(selectedVacancy.company_profile?.company_name ?? selectedVacancy.title)}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-base font-black text-[#102B4B] dark:text-white truncate">{selectedVacancy.title}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {selectedVacancy.company_profile?.company_name} &bull; {selectedVacancy.location}
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  {statusBadge(selectedVacancy.status)}
                  <DisabilityFriendlyBadge isForDisability={selectedVacancy.is_for_disability} />
                  <WorkModelBadge workModel={selectedVacancy.work_model} />
                  {selectedVacancy.job_type && (
                    <span className="text-[11px] font-semibold text-slate-400 capitalize">
                      {selectedVacancy.job_type}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Drawer Tabs (2 Tabs: Detail Lowongan & Perusahaan & Aksesibilitas) */}
            <nav className="flex border-b border-slate-100 dark:border-white/10 px-6 text-xs font-bold shrink-0 bg-white dark:bg-[#071336]" aria-label="Tab Detail Lowongan">
              <button
                type="button"
                onClick={() => setDrawerTab('details')}
                className={`py-3.5 border-b-2 mr-6 transition cursor-pointer ${
                  drawerTab === 'details'
                    ? 'border-[#1769E0] dark:border-[#38BDF8] text-[#1769E0] dark:text-[#38BDF8]'
                    : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
                }`}
              >
                Detail Lowongan
              </button>
              <button
                type="button"
                onClick={() => setDrawerTab('company')}
                className={`py-3.5 border-b-2 transition cursor-pointer ${
                  drawerTab === 'company'
                    ? 'border-[#1769E0] dark:border-[#38BDF8] text-[#1769E0] dark:text-[#38BDF8]'
                    : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
                }`}
              >
                Perusahaan & Aksesibilitas
              </button>
            </nav>

            {/* Drawer Body */}
            <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5 text-xs">
              {drawerTab === 'details' && (
                <>
                  {/* Quick Metric Cards */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-2xl border border-blue-100 dark:border-blue-900/40 bg-blue-50/50 dark:bg-blue-950/30 p-3.5 space-y-1">
                      <div className="flex items-center gap-1.5 text-blue-700 dark:text-blue-400">
                        <Users className="h-4 w-4" />
                        <span className="font-bold text-[11px] uppercase tracking-wider">Total Pelamar</span>
                      </div>
                      <p className="text-xl font-black text-[#102B4B] dark:text-white">
                        {selectedVacancy.applications_count} <span className="text-xs font-normal text-slate-500 dark:text-slate-400">orang</span>
                      </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/50 dark:bg-[#050E2E] p-3.5 space-y-1">
                      <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                        <Coins className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                        <span className="font-bold text-[11px] uppercase tracking-wider">Rentang Gaji</span>
                      </div>
                      <p className="text-xs font-extrabold text-slate-800 dark:text-white leading-tight">
                        {formatSalary(selectedVacancy.salary_min, selectedVacancy.salary_max, selectedVacancy.is_salary_public)}
                      </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/50 dark:bg-[#050E2E] p-3.5 space-y-1">
                      <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                        <MapPin className="h-4 w-4 text-[#1769E0] dark:text-[#38BDF8]" />
                        <span className="font-bold text-[11px] uppercase tracking-wider">Model Kerja</span>
                      </div>
                      <p className="text-xs font-extrabold text-slate-800 dark:text-white capitalize leading-tight">
                        {selectedVacancy.work_model} &bull; {selectedVacancy.location}
                      </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/50 dark:bg-[#050E2E] p-3.5 space-y-1">
                      <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                        <Calendar className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                        <span className="font-bold text-[11px] uppercase tracking-wider">Batas Lamaran</span>
                      </div>
                      <p className="text-xs font-extrabold text-slate-800 dark:text-white leading-tight">
                        {selectedVacancy.deadline
                          ? new Date(selectedVacancy.deadline).toLocaleDateString('id-ID', {
                              day: 'numeric',
                              month: 'long',
                              year: 'numeric',
                            })
                          : 'Tak Terbatas'}
                      </p>
                    </div>
                  </div>

                  {/* Deskripsi Pekerjaan */}
                  <section>
                    <h4 className="mb-2.5 flex items-center gap-2 font-bold text-[#102B4B] dark:text-white text-sm">
                      <FileText className="h-4 w-4 text-[#1769E0] dark:text-[#38BDF8]" />
                      Deskripsi Pekerjaan
                    </h4>
                    <div className="rounded-2xl bg-slate-50 dark:bg-[#050E2E] border border-slate-100 dark:border-white/10 p-4 text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line text-xs">
                      {selectedVacancy.description ?? 'Belum ada deskripsi pekerjaan yang ditambahkan.'}
                    </div>
                  </section>

                  {/* Kategori, Kuota & Tanggung Jawab Utama */}
                  {selectedSkillsMeta && (selectedSkillsMeta.category || selectedSkillsMeta.quota) && (
                    <div className="flex flex-wrap gap-2">
                      {selectedSkillsMeta.category && (
                        <span className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#050E2E] px-3 py-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-200">
                          Kategori: {selectedSkillsMeta.category}
                        </span>
                      )}
                      {selectedSkillsMeta.quota && (
                        <span className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#050E2E] px-3 py-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-200">
                          Kuota: {selectedSkillsMeta.quota} orang
                        </span>
                      )}
                    </div>
                  )}

                  {selectedSkillsMeta && selectedSkillsMeta.responsibilities.length > 0 && (
                    <section className="pt-2 border-t border-slate-100 dark:border-white/10">
                      <h4 className="mb-2.5 flex items-center gap-2 font-bold text-[#102B4B] dark:text-white text-sm">
                        <BriefcaseBusiness className="h-4 w-4 text-[#1769E0] dark:text-[#38BDF8]" />
                        Tanggung Jawab Pekerjaan
                      </h4>
                      <ul className="space-y-1.5">
                        {selectedSkillsMeta.responsibilities.map((resp, idx) => (
                          <li key={idx} className="flex items-start gap-2 text-slate-700 dark:text-slate-300">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#1769E0] dark:bg-[#38BDF8] mt-1.5 shrink-0" />
                            <span>{resp}</span>
                          </li>
                        ))}
                      </ul>
                    </section>
                  )}

                  {/* Kualifikasi & Persyaratan */}
                  {selectedRequirements.length > 0 && (
                    <section className="pt-2 border-t border-slate-100 dark:border-white/10">
                      <h4 className="mb-2.5 flex items-center gap-2 font-bold text-[#102B4B] dark:text-white text-sm">
                        <UserCheck className="h-4 w-4 text-[#1769E0] dark:text-[#38BDF8]" />
                        Persyaratan & Kualifikasi
                      </h4>
                      <ul className="space-y-1.5">
                        {selectedRequirements.map((req, idx) => (
                          <li key={idx} className="flex items-start gap-2 text-slate-700 dark:text-slate-300">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#1769E0] dark:bg-[#38BDF8] mt-1.5 shrink-0" />
                            <span>{req}</span>
                          </li>
                        ))}
                      </ul>
                    </section>
                  )}

                  {/* Keahlian yang Dibutuhkan */}
                  {selectedSkillsMeta && selectedSkillsMeta.skills.length > 0 && (
                    <section className="pt-2 border-t border-slate-100 dark:border-white/10">
                      <h4 className="mb-2.5 flex items-center gap-2 font-bold text-[#102B4B] dark:text-white text-sm">
                        <Tag className="h-4 w-4 text-[#1769E0] dark:text-[#38BDF8]" />
                        Keahlian yang Dibutuhkan
                      </h4>
                      <div className="flex flex-wrap gap-1.5">
                        {selectedSkillsMeta.skills.map((skill, idx) => (
                          <span
                            key={idx}
                            className="rounded-lg bg-blue-50 dark:bg-blue-950/40 px-2.5 py-1 text-[11px] font-bold text-[#1769E0] dark:text-[#38BDF8]"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </section>
                  )}
                </>
              )}

              {drawerTab === 'company' && (
                <div className="space-y-5">
                  {/* Profil Perusahaan Mitra (dengan Foto Profil / Logo) */}
                  <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#071336] p-4 space-y-4">
                    <div className="flex items-center gap-3.5">
                      <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl overflow-hidden border border-slate-200 dark:border-white/10 bg-white dark:bg-[#050E2E] shadow-xs p-1">
                        {getCompanyLogoUrl(selectedVacancy.company_profile) ? (
                          <img
                            src={getCompanyLogoUrl(selectedVacancy.company_profile)!}
                            alt={selectedVacancy.company_profile?.company_name}
                            className="h-full w-full rounded-xl object-contain object-center"
                          />
                        ) : (
                          <span className="flex h-full w-full items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/40 text-base font-black text-[#1769E0] dark:text-[#38BDF8]">
                            {initials(selectedVacancy.company_profile?.company_name ?? 'P')}
                          </span>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          Perusahaan Pemilik Lowongan
                        </p>
                        <h4 className="font-extrabold text-[#102B4B] dark:text-white text-sm truncate">
                          {selectedVacancy.company_profile?.company_name}
                        </h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {selectedVacancy.company_profile?.industry ?? 'Industri Umum'}
                        </p>
                      </div>
                    </div>

                    <dl className="space-y-2 pt-2 border-t border-slate-100 dark:border-white/10 text-xs">
                      <div className="flex justify-between gap-4">
                        <dt className="text-slate-500 dark:text-slate-400">Website</dt>
                        <dd className="font-semibold text-right">
                          {selectedVacancy.company_profile?.website ? (
                            <a
                              href={
                                selectedVacancy.company_profile.website.startsWith('http')
                                  ? selectedVacancy.company_profile.website
                                  : `https://${selectedVacancy.company_profile.website}`
                              }
                              target="_blank"
                              rel="noreferrer"
                              className="text-[#1769E0] dark:text-[#38BDF8] hover:underline inline-flex items-center gap-1"
                            >
                              {selectedVacancy.company_profile.website}
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          ) : (
                            <span className="text-slate-400">Tidak ada website</span>
                          )}
                        </dd>
                      </div>

                      <div className="flex justify-between gap-4">
                        <dt className="text-slate-500 dark:text-slate-400">Alamat</dt>
                        <dd className="font-semibold text-slate-800 dark:text-slate-200 text-right">
                          {selectedVacancy.company_profile?.address ?? selectedVacancy.location}
                        </dd>
                      </div>

                      {selectedVacancy.company_profile?.user && (
                        <>
                          <div className="flex justify-between gap-4">
                            <dt className="text-slate-500 dark:text-slate-400">PIC Akun</dt>
                            <dd className="font-semibold text-slate-800 dark:text-slate-200 text-right">
                              {selectedVacancy.company_profile.user.name}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-4">
                            <dt className="text-slate-500 dark:text-slate-400">Email PIC</dt>
                            <dd className="font-semibold text-slate-800 dark:text-slate-200 text-right">
                              <a
                                href={`mailto:${selectedVacancy.company_profile.user.email}`}
                                className="text-[#1769E0] dark:text-[#38BDF8] hover:underline inline-flex items-center gap-1"
                              >
                                {selectedVacancy.company_profile.user.email}
                                <Mail className="h-3 w-3" />
                              </a>
                            </dd>
                          </div>
                        </>
                      )}
                    </dl>
                  </div>

                  {/* Aksesibilitas Kerja */}
                  <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#071336] p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Accessibility className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                        <h4 className="font-bold text-[#102B4B] dark:text-white text-xs">Akomodasi & Aksesibilitas Disabilitas</h4>
                      </div>
                      <span className="rounded-full bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                        {selectedVacancy.accessibilities?.length ?? 0} Fasilitas
                      </span>
                    </div>

                    {selectedVacancy.accessibilities && selectedVacancy.accessibilities.length > 0 ? (
                      <ul className="space-y-2">
                        {selectedVacancy.accessibilities.map((acc) => (
                          <li
                            key={acc.id}
                            className="rounded-xl border border-emerald-100 dark:border-emerald-800/40 bg-emerald-50/40 dark:bg-emerald-950/20 p-3 space-y-1"
                          >
                            <p className="font-bold text-emerald-900 dark:text-emerald-300 flex items-center gap-1.5">
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                              {acc.accommodation_type}
                            </p>
                            {acc.description && (
                              <p className="text-slate-600 dark:text-slate-300 text-[11px] leading-relaxed pl-5">
                                {acc.description}
                              </p>
                            )}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="rounded-xl bg-slate-50 dark:bg-[#050E2E] p-3 text-slate-500 dark:text-slate-400 text-xs italic">
                        Lowongan ini belum mencantumkan rincian akomodasi khusus disabilitas.
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Sticky Drawer Footer Actions */}
            <div className="border-t border-slate-100 dark:border-white/10 p-5 shrink-0 flex flex-col gap-2.5 bg-white dark:bg-[#071336]">
              <div className="flex gap-2">
                {selectedVacancy.status === 'active' ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleUpdateStatus(selectedVacancy, 'closed')}
                    className="flex-1 rounded-xl text-xs font-bold border-amber-200 dark:border-amber-900/40 text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/20 min-h-11 cursor-pointer"
                  >
                    <XCircle className="mr-1.5 h-4 w-4 text-amber-600 dark:text-amber-400" />
                    Tutup Lowongan
                  </Button>
                ) : (
                  <Button
                    type="button"
                    onClick={() => handleUpdateStatus(selectedVacancy, 'active')}
                    className="flex-1 rounded-xl text-xs font-bold bg-[#1769E0] text-white hover:bg-[#1254B5] min-h-11 cursor-pointer shadow-sm"
                  >
                    <CheckCircle2 className="mr-1.5 h-4 w-4" />
                    Aktifkan Lowongan
                  </Button>
                )}

                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleTakedown(selectedVacancy.id, selectedVacancy.title)}
                  className="rounded-xl text-xs font-bold border-rose-200 dark:border-rose-900/40 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/20 min-h-11 px-4 cursor-pointer"
                  title="Takedown / Hapus Lowongan"
                >
                  <Trash2 className="h-4 w-4" />
                  <span className="ml-1.5 hidden sm:inline">Takedown</span>
                </Button>
              </div>

              <a
                href={`/jobs/${selectedVacancy.slug}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#050E2E] px-4 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/10 transition shadow-xs"
              >
                <ExternalLink className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                <span>Lihat di Katalog Publik</span>
              </a>
            </div>
          </aside>
        </div>
      )}

      {/* Modal Aktifkan Kembali Lowongan (Expired / Kuota Penuh) */}
      <Dialog open={Boolean(reactivatingVacancy)} onOpenChange={(open) => !open && setReactivatingVacancy(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-extrabold text-[#102B4B] dark:text-white">
              Aktifkan Kembali Lowongan
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Sesuaikan batas waktu atau kuota untuk membuka kembali lowongan{' '}
              <strong className="text-slate-700 dark:text-slate-200">{reactivatingVacancy?.title}</strong>.
            </DialogDescription>
          </DialogHeader>

          {reactivatingVacancy && (
            <form onSubmit={handleSubmitReactivate} className="space-y-4 py-1">
              {reactivatingVacancy.is_expired && (
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 space-y-3">
                  <div className="flex items-start gap-2 text-xs text-amber-800">
                    <Calendar className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
                    <div>
                      <p className="font-bold">Batas Akhir Lamaran Telah Berakhir</p>
                      <p className="text-[11px] text-amber-700 mt-0.5">
                        Perpanjang tanggal batas lamaran atau ubah menjadi Tak Terbatas agar lowongan dapat aktif kembali.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setReactivateDeadlineMode('unlimited')}
                      className={`h-9 rounded-lg border px-3 text-xs font-bold transition cursor-pointer ${
                        reactivateDeadlineMode === 'unlimited'
                          ? 'border-[#1769E0] bg-white text-[#1769E0] ring-1 ring-[#1769E0]'
                          : 'border-amber-200/80 bg-white/70 text-slate-600 hover:bg-white'
                      }`}
                    >
                      Tak Terbatas
                    </button>
                    <button
                      type="button"
                      onClick={() => setReactivateDeadlineMode('limited')}
                      className={`h-9 rounded-lg border px-3 text-xs font-bold transition cursor-pointer ${
                        reactivateDeadlineMode === 'limited'
                          ? 'border-[#1769E0] bg-white text-[#1769E0] ring-1 ring-[#1769E0]'
                          : 'border-amber-200/80 bg-white/70 text-slate-600 hover:bg-white'
                      }`}
                    >
                      Perpanjang Tanggal
                    </button>
                  </div>

                  {reactivateDeadlineMode === 'limited' && (
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Tanggal Batas Akhir Baru <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="date"
                        min={todayString}
                        value={reactivateDeadline}
                        onChange={(e) => setReactivateDeadline(e.target.value)}
                        className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 focus:border-[#1769E0] focus:outline-none"
                        required
                      />
                    </div>
                  )}
                </div>
              )}

              {reactivatingVacancy.is_quota_full && (
                <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-3.5 space-y-2.5">
                  <div className="flex items-start gap-2 text-xs text-blue-900">
                    <Users className="h-4 w-4 shrink-0 text-[#1769E0] mt-0.5" />
                    <div>
                      <p className="font-bold">Kuota Kebutuhan Sudah Terpenuhi</p>
                      <p className="text-[11px] text-blue-800 mt-0.5">
                        Sudah ada <strong>{reactivatingVacancy.hired_count}</strong> kandidat diterima dari kuota{' '}
                        <strong>{reactivatingVacancy.quota}</strong> orang. Tambah kuota baru untuk membuka kembali.
                      </p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Kuota Kebutuhan Baru (Min. {(reactivatingVacancy.hired_count ?? 0) + 1} orang)
                    </label>
                    <input
                      type="number"
                      min={(reactivatingVacancy.hired_count ?? 0) + 1}
                      value={reactivateQuota}
                      onChange={(e) => setReactivateQuota(e.target.value)}
                      className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-bold text-slate-800 focus:border-[#1769E0] focus:outline-none"
                      required
                    />
                  </div>
                </div>
              )}

              <DialogFooter className="pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setReactivatingVacancy(null)}
                  className="h-9 text-xs font-semibold"
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  disabled={isReactivating}
                  className="h-9 bg-[#1769E0] hover:bg-[#1258c2] text-white text-xs font-bold"
                >
                  {isReactivating ? 'Mengaktifkan...' : 'Simpan & Aktifkan Lowongan'}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
