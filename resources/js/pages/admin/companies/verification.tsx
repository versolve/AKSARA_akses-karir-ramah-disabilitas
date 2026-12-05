import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import AdminLayout from '@/layouts/admin-layout';
import { Head, Link, router } from '@inertiajs/react';
import {
  AlertCircle,
  Building2,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock3,
  ExternalLink,
  Eye,
  FileCheck,
  FileText,
  Globe2,
  Image as ImageIcon,
  Mail,
  MapPin,
  MoreVertical,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Store,
  UserCheck,
  UserRound,
  X,
  XCircle,
} from 'lucide-react';
import { useState, type ReactElement } from 'react';

interface FacilityProofItem {
  id: number;
  category: string;
  facility_key: string;
  facility_name: string;
  photo_path: string;
  photo_url?: string;
  caption?: string;
  is_approved: boolean;
}

interface LatestVerification {
  id: number;
  business_type: 'badan_usaha' | 'umkm';
  status: 'unsubmitted' | 'pending' | 'verified' | 'needs_revision' | 'rejected';
  nib_number?: string;
  npwp_number?: string;
  business_location_url?: string;
  pic_name?: string;
  pic_position?: string;
  pic_email?: string;
  pic_phone?: string;
  is_public_email?: boolean;
  facilities_data?: Record<string, boolean>;
  admin_notes?: string;
  submitted_at?: string;
  reviewed_at?: string;
  badge_legal_verified?: boolean;
  badge_accessible_workplace?: boolean;
  badge_inclusive_remote?: boolean;
  facility_proofs?: FacilityProofItem[];
}

interface CompanyItem {
  id: number;
  company_name: string;
  industry?: string;
  address?: string;
  website?: string;
  description?: string;
  logo_path?: string;
  logo_url?: string;
  is_approved: boolean;
  verification_status?: string;
  badge_legal_verified?: boolean;
  badge_accessible_workplace?: boolean;
  badge_inclusive_remote?: boolean;
  created_at: string;
  vacancies_count: number;
  document_urls?: Record<string, string>;
  latest_verification?: LatestVerification | null;
  user?: {
    name: string;
    email: string;
    avatar?: string;
    is_disabled: boolean;
  };
}

interface Props {
  companies: {
    data: CompanyItem[];
    links: Array<{ url: string | null; label: string; active: boolean }>;
  };
  filters: {
    status?: string;
    search?: string;
  };
  counts: {
    all: number;
    pending: number;
    verified: number;
    needs_revision: number;
    rejected: number;
  };
}

const numberFormat = new Intl.NumberFormat('id-ID');

function initials(name: string): string {
  return name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase();
}

function getCompanyLogoUrl(company?: CompanyItem | null): string | null {
  if (!company) return null;
  const raw = company.logo_url || company.logo_path || company.user?.avatar;
  if (!raw) return null;
  if (raw.startsWith('http://') || raw.startsWith('https://') || raw.startsWith('/')) {
    return raw;
  }
  return `/storage/${raw}`;
}

export default function CompanyVerification({ companies, filters, counts }: Props): ReactElement {
  const [search, setSearch] = useState(filters.search ?? '');
  const [selectedCompany, setSelectedCompany] = useState<CompanyItem | null>(null);
  const [drawerTab, setDrawerTab] = useState<'info' | 'legal_pic' | 'facilities'>('info');

  // Review Form States
  const [actionType, setActionType] = useState<'approve' | 'needs_revision' | 'reject' | null>(null);
  const [adminNotes, setAdminNotes] = useState('');
  const [badgeLegal, setBadgeLegal] = useState(true);
  const [badgeAccessible, setBadgeAccessible] = useState(false);
  const [badgeRemote, setBadgeRemote] = useState(false);
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);

  const activeStatus = filters.status ?? '';

  const applyFilters = (status = activeStatus): void => {
    router.get('/admin/companies/verification', { status: status || undefined, search: search || undefined }, { preserveState: true, preserveScroll: true });
  };

  const openCompanyDetails = (company: CompanyItem): void => {
    setSelectedCompany(company);
    setDrawerTab('info');
    setActionType(null);
    setAdminNotes(company.latest_verification?.admin_notes || '');
    setBadgeLegal(company.badge_legal_verified ?? true);
    setBadgeAccessible(company.badge_accessible_workplace ?? false);
    setBadgeRemote(company.badge_inclusive_remote ?? false);
  };

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCompany?.latest_verification || !actionType) return;

    setIsSubmittingReview(true);
    router.post(
      `/admin/companies/verification/${selectedCompany.latest_verification.id}/review`,
      {
        action: actionType,
        admin_notes: adminNotes,
        badge_legal_verified: badgeLegal,
        badge_accessible_workplace: badgeAccessible,
        badge_inclusive_remote: badgeRemote,
      },
      {
        preserveScroll: true,
        onSuccess: () => {
          setIsSubmittingReview(false);
          setActionType(null);
          // Update selectedCompany local state
          setSelectedCompany((prev) => {
            if (!prev) return null;
            const isApproved = actionType === 'approve';
            return {
              ...prev,
              is_approved: isApproved,
              verification_status: actionType === 'approve' ? 'verified' : actionType,
              badge_legal_verified: isApproved ? badgeLegal : false,
              badge_accessible_workplace: isApproved ? badgeAccessible : false,
              badge_inclusive_remote: isApproved ? badgeRemote : false,
            };
          });
        },
        onError: () => {
          setIsSubmittingReview(false);
        },
      }
    );
  };

  const vStatus = (company: CompanyItem): string => {
    if (company.is_approved && (!company.verification_status || company.verification_status === 'unsubmitted')) {
      return 'verified';
    }
    if (company.verification_status) return company.verification_status;
    return company.is_approved ? 'verified' : 'pending';
  };

  return (
    <AdminLayout>
      <Head title="Verifikasi Perusahaan - Prosera" />
      <main className="min-h-screen bg-[#F4F5F7] dark:bg-[#0A0F1A] px-4 py-6 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-[1440px]">
          <header className="mb-6">
            <p className="mb-2 text-sm font-semibold text-blue-600 dark:text-blue-400">Pusat Kepatuhan & Kepercayaan</p>
            <h1 className="text-3xl font-extrabold tracking-tight text-[#102B4B] dark:text-white sm:text-4xl">Verifikasi Perusahaan</h1>
            <p className="mt-2 max-w-3xl text-sm text-slate-500 dark:text-slate-400">
              Tinjau dokumen legalitas OSS, penanggung jawab (PIC), dan bukti foto fasilitas ramah disabilitas sebelum menerbitkan lencana inklusif resmi.
            </p>
          </header>

          <section className="mb-6 grid gap-4 sm:grid-cols-4" aria-label="Ringkasan verifikasi">
            {[
              { label: 'Menunggu Review', value: counts.pending, icon: Clock3, tone: 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400' },
              { label: 'Perlu Revisi', value: counts.needs_revision, icon: AlertCircle, tone: 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400' },
              { label: 'Terverifikasi Resmi', value: counts.verified, icon: CheckCircle2, tone: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400' },
              { label: 'Total Perusahaan', value: counts.all, icon: Building2, tone: 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400' },
            ].map(({ label, value, icon: Icon, tone }) => (
              <article key={label} className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#071336] p-5 shadow-[0_8px_24px_rgba(31,65,114,0.05)]">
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

          <section className="overflow-hidden rounded-2xl border border-slate-200/80 dark:border-[#1E2B4D] bg-white dark:bg-[#050E2E] shadow-[0_8px_24px_rgba(31,65,114,0.05)]">
            <nav className="flex overflow-x-auto border-b border-slate-100 dark:border-[#1E2B4D] px-4 sm:px-6" aria-label="Status verifikasi">
              {[
                { label: `Semua (${counts.all})`, value: '' },
                { label: `Menunggu Review (${counts.pending})`, value: 'pending' },
                { label: `Perlu Revisi (${counts.needs_revision})`, value: 'needs_revision' },
                { label: `Terverifikasi (${counts.verified})`, value: 'verified' },
                { label: `Ditolak (${counts.rejected})`, value: 'rejected' },
              ].map((tab) => (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => applyFilters(tab.value)}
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

            <div className="flex flex-col gap-3 border-b border-slate-100 dark:border-[#1E2B4D] p-4 sm:flex-row sm:p-5">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                <Input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  onKeyDown={(event) => event.key === 'Enter' && applyFilters()}
                  placeholder="Cari nama perusahaan, industri, atau email..."
                  aria-label="Cari perusahaan"
                  className="min-h-11 rounded-xl pl-10 dark:border-[#1E2B4D] dark:bg-[#050E2E] dark:text-white dark:placeholder:text-slate-500"
                />
              </div>
              <Button onClick={() => applyFilters()} className="min-h-11 rounded-xl bg-[#1769E0] px-5 hover:bg-[#1254B5] text-white">
                Cari
              </Button>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-[900px] w-full text-left text-sm">
                <thead className="bg-[#F8FBFF] dark:bg-[#050E2E] border-b border-slate-200/80 dark:border-[#1E2B4D] text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="px-5 py-4">Perusahaan</th>
                    <th className="px-5 py-4">Entitas Usaha</th>
                    <th className="px-5 py-4">PIC Terdaftar</th>
                    <th className="px-5 py-4">Lencana Aktif</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#1E2B4D]">
                  {companies.data.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-12 text-center text-slate-400">
                        Tidak ada perusahaan yang cocok dengan filter.
                      </td>
                    </tr>
                  ) : (
                    companies.data.map((company) => {
                      const curStatus = vStatus(company);
                      const verif = company.latest_verification;
                      return (
                        <tr
                          key={company.id}
                          onClick={() => openCompanyDetails(company)}
                          className="hover:bg-slate-50 dark:hover:bg-[#0E2254] cursor-pointer transition group"
                        >
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3 text-left">
                              <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl overflow-hidden border border-slate-200 dark:border-white/10 bg-white dark:bg-[#050E2E] shadow-xs group-hover:border-[#1769E0]/50 transition">
                                {getCompanyLogoUrl(company) ? (
                                  <img
                                    src={getCompanyLogoUrl(company)!}
                                    alt={company.company_name}
                                    className="h-full w-full object-cover object-center"
                                  />
                                ) : (
                                  <span className="flex h-full w-full items-center justify-center bg-blue-50 dark:bg-blue-950/40 font-extrabold text-xs text-[#1769E0] dark:text-[#38BDF8]">
                                    {initials(company.company_name)}
                                  </span>
                                )}
                              </div>
                              <div>
                                <span className="block font-bold text-slate-800 dark:text-white group-hover:text-[#1769E0] dark:group-hover:text-[#38BDF8] transition">
                                  {company.company_name}
                                </span>
                                <span className="block text-xs text-slate-500 dark:text-slate-400">
                                  {company.industry ?? 'Industri Umum'} • {company.vacancies_count} lowongan
                                </span>
                              </div>
                            </div>
                          </td>
                          <td className="px-5 py-4 text-slate-600 dark:text-slate-300">
                            {verif?.business_type === 'umkm' ? (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                                <Store className="h-3.5 w-3.5" /> UMKM / Perorangan
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-blue-400">
                                <Building2 className="h-3.5 w-3.5" /> Badan Usaha (PT/CV)
                              </span>
                            )}
                          </td>
                          <td className="px-5 py-4 text-slate-600 dark:text-slate-300">
                            <p className="font-semibold text-slate-800 dark:text-white text-xs">
                              {verif?.pic_name || company.user?.name || '-'}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              {verif?.pic_email || company.user?.email || '-'}
                            </p>
                          </td>
                          <td className="px-5 py-4">
                            <div className="flex flex-wrap gap-1">
                              {(company.badge_legal_verified || (curStatus === 'verified' && !company.badge_accessible_workplace && !company.badge_inclusive_remote)) && (
                                <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 dark:bg-blue-950/50 px-2 py-0.5 text-[10px] font-bold text-blue-700 dark:text-blue-300" title="Verified Legal Employer">
                                  <ShieldCheck className="h-3 w-3" /> Legal
                                </span>
                              )}
                              {company.badge_accessible_workplace && (
                                <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300" title="Accessible Workplace">
                                  <CheckCircle2 className="h-3 w-3" /> Fisik
                                </span>
                              )}
                              {company.badge_inclusive_remote && (
                                <span className="inline-flex items-center gap-1 rounded-md bg-[#EEF2FF] dark:bg-[#172554] px-2 py-0.5 text-[10px] font-bold text-[#1D4ED8] dark:text-[#93C5FD]" title="Inclusive Remote">
                                  <Building2 className="h-3 w-3" /> Remote
                                </span>
                              )}
                              {curStatus !== 'verified' && !company.badge_legal_verified && !company.badge_accessible_workplace && !company.badge_inclusive_remote && (
                                <span className="text-xs text-slate-400">-</span>
                              )}
                            </div>
                          </td>
                          <td className="px-5 py-4">
                            {curStatus === 'verified' && (
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 dark:border dark:border-emerald-800/40 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Terverifikasi
                              </span>
                            )}
                            {curStatus === 'pending' && (
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 dark:bg-amber-950/60 dark:border dark:border-amber-800/40 px-3 py-1 text-xs font-bold text-amber-700 dark:text-amber-400">
                                <Clock3 className="h-3.5 w-3.5" />
                                Menunggu Review
                              </span>
                            )}
                            {curStatus === 'needs_revision' && (
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 dark:bg-rose-950/60 dark:border dark:border-rose-800/40 px-3 py-1 text-xs font-bold text-rose-700 dark:text-rose-400">
                                <AlertCircle className="h-3.5 w-3.5" />
                                Perlu Revisi
                              </span>
                            )}
                            {curStatus === 'rejected' && (
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 dark:bg-slate-800 px-3 py-1 text-xs font-bold text-slate-700 dark:text-slate-300">
                                <XCircle className="h-3.5 w-3.5" />
                                Ditolak
                              </span>
                            )}
                            {curStatus === 'unsubmitted' && (
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 dark:bg-slate-800 px-3 py-1 text-xs font-bold text-slate-700 dark:text-slate-300">
                                <Clock3 className="h-3.5 w-3.5" />
                                Belum Mengajukan
                              </span>
                            )}
                          </td>
                          <td className="px-5 py-4 text-center" onClick={(e) => e.stopPropagation()}>
                            <Button
                              type="button"
                              onClick={() => openCompanyDetails(company)}
                              className="rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/50 text-xs font-bold px-3 py-1.5 h-auto cursor-pointer"
                            >
                              <Eye className="mr-1 h-3.5 w-3.5" />
                              Tinjau Berkas
                            </Button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {companies.links.length > 3 && (
              <div className="flex flex-wrap justify-center gap-1.5 border-t border-slate-100 dark:border-white/10 p-4">
                {companies.links.map((link, index) => (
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

      {/* Review & Detail Drawer */}
      {selectedCompany && (
        <div
          className="fixed inset-0 z-[60] flex justify-end bg-slate-900/50 animate-in fade-in duration-200"
          onClick={() => setSelectedCompany(null)}
          aria-hidden="true"
        >
          <aside
            className="relative flex h-full w-full max-w-2xl flex-col bg-white dark:bg-[#071336] shadow-2xl animate-in slide-in-from-right duration-300 border-l dark:border-white/10"
            onClick={(e) => e.stopPropagation()}
            aria-label="Detail verifikasi berkas perusahaan"
          >
            {/* Drawer Header */}
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/10 px-6 py-4 bg-slate-50/70 dark:bg-[#050E2E] shrink-0">
              <h2 className="text-base font-extrabold text-[#102B4B] dark:text-white flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-[#1769E0]" />
                Pemeriksaan Berkas Verifikasi Perusahaan
              </h2>
              <button
                type="button"
                onClick={() => setSelectedCompany(null)}
                className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-200 dark:hover:bg-white/10 hover:text-slate-800 dark:hover:text-white transition cursor-pointer"
                aria-label="Tutup detail"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Profile Brief */}
            <div className="flex items-center gap-4 border-b border-slate-100 dark:border-white/10 px-6 py-5 shrink-0 bg-white dark:bg-[#071336]">
              <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl overflow-hidden border border-slate-200 dark:border-white/10 bg-white dark:bg-[#050E2E] shadow-xs p-0.5">
                {getCompanyLogoUrl(selectedCompany) ? (
                  <img
                    src={getCompanyLogoUrl(selectedCompany)!}
                    alt={selectedCompany.company_name}
                    className="h-full w-full rounded-xl object-cover object-center"
                  />
                ) : (
                  <span className="flex h-full w-full items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/40 text-lg font-black text-[#1769E0] dark:text-[#38BDF8]">
                    {initials(selectedCompany.company_name)}
                  </span>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-base font-black text-[#102B4B] dark:text-white truncate">{selectedCompany.company_name}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {selectedCompany.industry ?? 'Industri Umum'} &bull; {selectedCompany.vacancies_count} Lowongan Aktif
                </p>
                <div className="mt-1 flex items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      selectedCompany.is_approved
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200'
                        : 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200'
                    }`}
                  >
                    {selectedCompany.is_approved ? 'Terverifikasi' : 'Menunggu Review'}
                  </span>
                </div>
              </div>
            </div>

            {/* 3 Drawer Tabs */}
            <nav className="flex border-b border-slate-100 dark:border-white/10 px-6 text-xs font-bold shrink-0 bg-white dark:bg-[#071336]" aria-label="Tab Detail Verifikasi">
              <button
                type="button"
                onClick={() => setDrawerTab('info')}
                className={`py-3.5 border-b-2 mr-6 transition cursor-pointer ${
                  drawerTab === 'info'
                    ? 'border-[#1769E0] text-[#1769E0] dark:text-[#38BDF8]'
                    : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-white'
                }`}
              >
                1. Info Perusahaan
              </button>
              <button
                type="button"
                onClick={() => setDrawerTab('legal_pic')}
                className={`py-3.5 border-b-2 mr-6 transition cursor-pointer ${
                  drawerTab === 'legal_pic'
                    ? 'border-[#1769E0] text-[#1769E0] dark:text-[#38BDF8]'
                    : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-white'
                }`}
              >
                2. Dokumen Legalitas & PIC
              </button>
              <button
                type="button"
                onClick={() => setDrawerTab('facilities')}
                className={`py-3.5 border-b-2 transition cursor-pointer ${
                  drawerTab === 'facilities'
                    ? 'border-[#1769E0] text-[#1769E0] dark:text-[#38BDF8]'
                    : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-white'
                }`}
              >
                3. Fasilitas Disabilitas ({selectedCompany.latest_verification?.facility_proofs?.length || 0})
              </button>
            </nav>

            {/* Drawer Body */}
            <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5 text-xs">
              {/* TAB 1: INFO PERUSAHAAN */}
              {drawerTab === 'info' && (
                <div className="space-y-5">
                  <dl className="space-y-3 bg-slate-50/60 dark:bg-[#050E2E] p-4 rounded-xl border border-slate-200/80 dark:border-white/10">
                    <div className="flex justify-between gap-4">
                      <dt className="text-slate-500 dark:text-slate-400">Nama Resmi</dt>
                      <dd className="font-bold text-slate-800 dark:text-slate-200 text-right">{selectedCompany.company_name}</dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-slate-500 dark:text-slate-400">Industri</dt>
                      <dd className="font-semibold text-slate-800 dark:text-slate-200 text-right">{selectedCompany.industry ?? 'Belum diisi'}</dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-slate-500 dark:text-slate-400">Alamat Kantor</dt>
                      <dd className="font-semibold text-slate-800 dark:text-slate-200 text-right">{selectedCompany.address ?? 'Belum diisi'}</dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-slate-500 dark:text-slate-400">Website</dt>
                      <dd className="font-semibold text-right">
                        {selectedCompany.website ? (
                          <a
                            href={selectedCompany.website.startsWith('http') ? selectedCompany.website : `https://${selectedCompany.website}`}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[#1769E0] hover:underline inline-flex items-center gap-1"
                          >
                            {selectedCompany.website} <ExternalLink className="h-3 w-3" />
                          </a>
                        ) : (
                          <span className="text-slate-400">Belum dicantumkan</span>
                        )}
                      </dd>
                    </div>
                  </dl>

                  {/* Profil Deskripsi */}
                  <div className="space-y-2">
                    <h4 className="font-bold text-[#102B4B] dark:text-white text-xs">Deskripsi Perusahaan</h4>
                    <p className="rounded-xl bg-slate-50 dark:bg-[#050E2E] p-3 text-slate-600 dark:text-slate-300 leading-relaxed border border-slate-200/80 dark:border-white/10">
                      {selectedCompany.description ?? 'Belum ada deskripsi profil.'}
                    </p>
                  </div>
                </div>
              )}

              {/* TAB 2: DOKUMEN LEGALITAS & PIC */}
              {drawerTab === 'legal_pic' && (
                <div className="space-y-5">
                  {selectedCompany.latest_verification ? (
                    <>
                      {/* Jalur Entitas */}
                      <div className="rounded-xl border border-blue-200 dark:border-blue-900/40 bg-blue-50/40 dark:bg-blue-950/20 p-4">
                        <div className="flex items-center justify-between">
                          <p className="font-extrabold text-[#102B4B] dark:text-white text-xs uppercase tracking-wider">
                            Jalur Pendaftaran: {selectedCompany.latest_verification.business_type === 'umkm' ? 'Jalur UMKM / Usaha Perorangan' : 'Badan Usaha (PT/CV/Yayasan)'}
                          </p>
                          <span className="text-[11px] text-slate-500">
                            Diajukan: {selectedCompany.latest_verification.submitted_at ? new Date(selectedCompany.latest_verification.submitted_at).toLocaleDateString('id-ID') : '-'}
                          </span>
                        </div>
                      </div>

                      {/* Dokumen Badan Usaha */}
                      {selectedCompany.latest_verification.business_type === 'badan_usaha' ? (
                        <div className="space-y-3">
                          <h4 className="font-bold text-[#102B4B] dark:text-white text-xs flex items-center gap-1.5">
                            <Building2 className="h-4 w-4 text-[#1769E0]" /> Berkas Legalitas Badan Usaha
                          </h4>

                          <div className="rounded-xl border border-slate-200 dark:border-white/10 p-3.5 space-y-2 bg-slate-50/50 dark:bg-[#050E2E]">
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="font-bold text-slate-800 dark:text-white">Nomor Induk Berusaha (NIB)</p>
                                <p className="text-xs text-slate-500 font-mono mt-0.5">{selectedCompany.latest_verification.nib_number || '-'}</p>
                              </div>
                              {selectedCompany.document_urls?.nib_file_path ? (
                                <a
                                  href={selectedCompany.document_urls.nib_file_path}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700 transition"
                                >
                                  <FileText className="h-3.5 w-3.5" /> Buka PDF OSS
                                </a>
                              ) : (
                                <span className="text-rose-500 text-xs">Belum diunggah</span>
                              )}
                            </div>
                          </div>

                          <div className="rounded-xl border border-slate-200 dark:border-white/10 p-3.5 space-y-2 bg-slate-50/50 dark:bg-[#050E2E]">
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="font-bold text-slate-800 dark:text-white">NPWP Badan Usaha (16 Digit)</p>
                                <p className="text-xs text-slate-500 font-mono mt-0.5">{selectedCompany.latest_verification.npwp_number || '-'}</p>
                              </div>
                              {selectedCompany.document_urls?.npwp_file_path ? (
                                <a
                                  href={selectedCompany.document_urls.npwp_file_path}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700 transition"
                                >
                                  <FileText className="h-3.5 w-3.5" /> Buka Berkas NPWP
                                </a>
                              ) : (
                                <span className="text-rose-500 text-xs">Belum diunggah</span>
                              )}
                            </div>
                          </div>

                          {selectedCompany.document_urls?.akta_file_path && (
                            <div className="rounded-xl border border-slate-200 dark:border-white/10 p-3.5 flex items-center justify-between bg-slate-50/50 dark:bg-[#050E2E]">
                              <div>
                                <p className="font-bold text-slate-800 dark:text-white">Akta Pendirian & SK AHU</p>
                                <p className="text-[11px] text-slate-400">Dokumen legalitas badan hukum</p>
                              </div>
                              <a
                                href={selectedCompany.document_urls.akta_file_path}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-white/10 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-200 transition"
                              >
                                <FileText className="h-3.5 w-3.5" /> Buka Akta
                              </a>
                            </div>
                          )}

                          {selectedCompany.document_urls?.operational_license_file_path && (
                            <div className="rounded-xl border border-slate-200 dark:border-white/10 p-3.5 flex items-center justify-between bg-slate-50/50 dark:bg-[#050E2E]">
                              <div>
                                <p className="font-bold text-slate-800 dark:text-white">Izin Khusus / LPTKS Disnaker</p>
                                <p className="text-[11px] text-slate-400">Izin resmi penyalur tenaga kerja</p>
                              </div>
                              <a
                                href={selectedCompany.document_urls.operational_license_file_path}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-white/10 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-200 transition"
                              >
                                <FileText className="h-3.5 w-3.5" /> Buka Izin
                              </a>
                            </div>
                          )}
                        </div>
                      ) : (
                        /* Dokumen UMKM */
                        <div className="space-y-3">
                          <h4 className="font-bold text-[#102B4B] dark:text-white text-xs flex items-center gap-1.5">
                            <Store className="h-4 w-4 text-emerald-600" /> Berkas Jalur UMKM
                          </h4>

                          <div className="grid grid-cols-2 gap-3">
                            <div className="rounded-xl border border-slate-200 dark:border-white/10 p-3 space-y-2 bg-slate-50/50 dark:bg-[#050E2E]">
                              <p className="font-bold text-slate-800 dark:text-white">KTP Pemilik</p>
                              {selectedCompany.document_urls?.owner_ktp_file_path ? (
                                <a
                                  href={selectedCompany.document_urls.owner_ktp_file_path}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:underline"
                                >
                                  <FileText className="h-3.5 w-3.5" /> Buka KTP
                                </a>
                              ) : (
                                <span className="text-rose-500 text-[11px]">Belum diunggah</span>
                              )}
                            </div>

                            <div className="rounded-xl border border-slate-200 dark:border-white/10 p-3 space-y-2 bg-slate-50/50 dark:bg-[#050E2E]">
                              <p className="font-bold text-slate-800 dark:text-white">NPWP Pemilik</p>
                              {selectedCompany.document_urls?.owner_npwp_file_path ? (
                                <a
                                  href={selectedCompany.document_urls.owner_npwp_file_path}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:underline"
                                >
                                  <FileText className="h-3.5 w-3.5" /> Buka NPWP
                                </a>
                              ) : (
                                <span className="text-rose-500 text-[11px]">Belum diunggah</span>
                              )}
                            </div>
                          </div>

                          <div className="rounded-xl border border-slate-200 dark:border-white/10 p-3 space-y-2 bg-slate-50/50 dark:bg-[#050E2E]">
                            <p className="font-bold text-slate-800 dark:text-white">Tautan Lokasi / Usaha</p>
                            {selectedCompany.latest_verification.business_location_url ? (
                              <a
                                href={selectedCompany.latest_verification.business_location_url}
                                target="_blank"
                                rel="noreferrer"
                                className="text-blue-600 hover:underline inline-flex items-center gap-1 text-xs truncate max-w-full"
                              >
                                {selectedCompany.latest_verification.business_location_url} <ExternalLink className="h-3 w-3 shrink-0" />
                              </a>
                            ) : (
                              <span className="text-slate-400">-</span>
                            )}
                          </div>

                          <div className="grid grid-cols-2 gap-3 pt-2">
                            {selectedCompany.document_urls?.business_photo_1_path && (
                              <a
                                href={selectedCompany.document_urls.business_photo_1_path}
                                target="_blank"
                                rel="noreferrer"
                                className="block rounded-xl border border-slate-200 p-2 text-center text-xs font-bold text-blue-600 hover:bg-slate-50"
                              >
                                Foto Tampak Depan
                              </a>
                            )}
                            {selectedCompany.document_urls?.business_photo_2_path && (
                              <a
                                href={selectedCompany.document_urls.business_photo_2_path}
                                target="_blank"
                                rel="noreferrer"
                                className="block rounded-xl border border-slate-200 p-2 text-center text-xs font-bold text-blue-600 hover:bg-slate-50"
                              >
                                Foto Aktivitas Usaha
                              </a>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Verifikasi PIC */}
                      <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-white/10">
                        <h4 className="font-bold text-[#102B4B] dark:text-white text-xs flex items-center gap-1.5">
                          <UserCheck className="h-4 w-4 text-[#1769E0]" /> Data Penanggung Jawab (PIC)
                        </h4>

                        <dl className="space-y-2 bg-slate-50/60 dark:bg-[#050E2E] p-3.5 rounded-xl border border-slate-200/80 dark:border-white/10">
                          <div className="flex justify-between">
                            <dt className="text-slate-500">Nama Lengkap</dt>
                            <dd className="font-bold text-slate-800 dark:text-white">{selectedCompany.latest_verification.pic_name || '-'}</dd>
                          </div>
                          <div className="flex justify-between">
                            <dt className="text-slate-500">Jabatan</dt>
                            <dd className="font-semibold text-slate-800 dark:text-white">{selectedCompany.latest_verification.pic_position || '-'}</dd>
                          </div>
                          <div className="flex justify-between">
                            <dt className="text-slate-500">Email PIC</dt>
                            <dd className="font-semibold text-slate-800 dark:text-white">
                              {selectedCompany.latest_verification.pic_email || '-'}
                              {selectedCompany.latest_verification.is_public_email && (
                                <span className="ml-1 text-[10px] text-amber-600 font-bold">(Email Publik)</span>
                              )}
                            </dd>
                          </div>
                          <div className="flex justify-between">
                            <dt className="text-slate-500">No. Telepon / WA</dt>
                            <dd className="font-semibold text-slate-800 dark:text-white">{selectedCompany.latest_verification.pic_phone || '-'}</dd>
                          </div>
                        </dl>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                          <div className="rounded-xl border border-slate-200 dark:border-white/10 p-3 bg-slate-50/50 dark:bg-[#050E2E] flex items-center justify-between">
                            <span className="font-bold text-slate-800 dark:text-white text-xs">KTP / ID Card PIC</span>
                            {selectedCompany.document_urls?.pic_id_card_path ? (
                              <a
                                href={selectedCompany.document_urls.pic_id_card_path}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 rounded-md bg-blue-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-blue-700"
                              >
                                Buka KTP
                              </a>
                            ) : (
                              <span className="text-rose-500 text-[11px]">Belum ada</span>
                            )}
                          </div>

                          <div className="rounded-xl border border-slate-200 dark:border-white/10 p-3 bg-slate-50/50 dark:bg-[#050E2E] flex items-center justify-between">
                            <span className="font-bold text-slate-800 dark:text-white text-xs">Surat Kuasa PIC</span>
                            {selectedCompany.document_urls?.pic_auth_letter_path ? (
                              <a
                                href={selectedCompany.document_urls.pic_auth_letter_path}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 rounded-md bg-blue-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-blue-700"
                              >
                                Buka Surat
                              </a>
                            ) : (
                              <span className="text-slate-400 text-[11px]">Tidak dilampirkan</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="p-8 text-center text-slate-400">
                      Perusahaan belum mengirimkan berkas formulir verifikasi legalitas.
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: FASILITAS AKSESIBILITAS DISABILITAS */}
              {drawerTab === 'facilities' && (
                <div className="space-y-4">
                  {selectedCompany.latest_verification?.facility_proofs && selectedCompany.latest_verification.facility_proofs.length > 0 ? (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between border-b pb-2">
                        <p className="font-bold text-slate-700 dark:text-slate-300">
                          Galeri Bukti Foto Fasilitas Inklusif
                        </p>
                        <span className="text-xs text-slate-400">
                          {selectedCompany.latest_verification.facility_proofs.length} Foto
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {selectedCompany.latest_verification.facility_proofs.map((proof) => (
                          <div
                            key={proof.id}
                            className="rounded-xl border border-slate-200 dark:border-white/10 overflow-hidden bg-slate-50/50 dark:bg-[#050E2E]"
                          >
                            <div className="relative aspect-video bg-slate-200 dark:bg-slate-800">
                              <img
                                src={proof.photo_url || `/storage/${proof.photo_path}`}
                                alt={proof.facility_name}
                                className="h-full w-full object-cover"
                              />
                            </div>
                            <div className="p-3">
                              <p className="font-bold text-xs text-[#102B4B] dark:text-white">
                                {proof.facility_name}
                              </p>
                              <span className="text-[10px] uppercase font-bold text-blue-600 dark:text-blue-400 tracking-wider">
                                {proof.category}
                              </span>
                              {proof.caption && (
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 italic">
                                  &quot;{proof.caption}&quot;
                                </p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="p-8 text-center text-slate-400 border border-dashed rounded-xl">
                      Belum ada foto fasilitas aksesibilitas yang diunggah.
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Drawer Footer Actions & Review System */}
            <div className="border-t border-slate-100 dark:border-white/10 p-5 shrink-0 bg-white dark:bg-[#071336] space-y-4">
              {/* Form Review Actions */}
              {actionType ? (
                <form onSubmit={handleReviewSubmit} className="space-y-4 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#050E2E] p-4">
                  <div className="flex items-center justify-between border-b border-slate-200/80 pb-2">
                    <h4 className="font-extrabold text-xs uppercase tracking-wider text-slate-700 dark:text-slate-300">
                      {actionType === 'approve' && 'Persetujuan Verifikasi & Penerbitan Lencana'}
                      {actionType === 'needs_revision' && 'Kirim Permintaan Revisi Dokumen'}
                      {actionType === 'reject' && 'Tolak Pengajuan Verifikasi'}
                    </h4>
                    <button
                      type="button"
                      onClick={() => setActionType(null)}
                      className="text-xs text-slate-400 hover:text-slate-600"
                    >
                      Batal
                    </button>
                  </div>

                  {actionType === 'approve' && (
                    <div className="space-y-2">
                      <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                        Pilih Lencana yang Diterbitkan:
                      </p>
                      <div className="space-y-1.5">
                        <label className="flex items-center gap-2 text-xs cursor-pointer">
                          <input
                            type="checkbox"
                            checked={badgeLegal}
                            onChange={(e) => setBadgeLegal(e.target.checked)}
                            className="rounded text-blue-600"
                          />
                          <span className="font-semibold text-blue-700 dark:text-blue-300">Verified Legal Employer (Centang Biru)</span>
                        </label>
                        <label className="flex items-center gap-2 text-xs cursor-pointer">
                          <input
                            type="checkbox"
                            checked={badgeAccessible}
                            onChange={(e) => setBadgeAccessible(e.target.checked)}
                            className="rounded text-emerald-600"
                          />
                          <span className="font-semibold text-emerald-700 dark:text-emerald-300">Verified Accessible Workplace (Fasilitas Fisik)</span>
                        </label>
                        <label className="flex items-center gap-2 text-xs cursor-pointer">
                          <input
                            type="checkbox"
                            checked={badgeRemote}
                            onChange={(e) => setBadgeRemote(e.target.checked)}
                            className="rounded text-cyan-600"
                          />
                          <span className="font-semibold text-[#023D87] dark:text-cyan-300">Inclusive Remote Workplace (Kebijakan Remote)</span>
                        </label>
                      </div>
                    </div>
                  )}

                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                      {actionType === 'approve' ? 'Catatan Tambahan (Opsional)' : 'Catatan untuk Perusahaan (Wajib)'}
                    </label>
                    <textarea
                      value={adminNotes}
                      onChange={(e) => setAdminNotes(e.target.value)}
                      placeholder={actionType === 'needs_revision' ? 'Sebutkan dokumen yang harus diperbaiki, contoh: Foto NIB buram...' : 'Tulis catatan review...'}
                      rows={3}
                      required={actionType !== 'approve'}
                      className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#071336] p-2.5 text-xs dark:text-white"
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setActionType(null)}
                      className="rounded-xl text-xs h-9 cursor-pointer"
                    >
                      Batal
                    </Button>
                    <Button
                      type="submit"
                      disabled={isSubmittingReview}
                      className={`rounded-xl text-xs h-9 font-bold text-white cursor-pointer ${
                        actionType === 'approve' ? 'bg-emerald-600 hover:bg-emerald-700' : actionType === 'needs_revision' ? 'bg-amber-600 hover:bg-amber-700' : 'bg-rose-600 hover:bg-rose-700'
                      }`}
                    >
                      {isSubmittingReview ? 'Memproses...' : 'Kirim Keputusan Review'}
                    </Button>
                  </div>
                </form>
              ) : (
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    onClick={() => setActionType('approve')}
                    className="flex-1 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white min-h-10 cursor-pointer shadow-sm"
                  >
                    <CheckCircle2 className="mr-1.5 h-4 w-4" />
                    Setujui & Terbitkan Lencana
                  </Button>
                  <Button
                    type="button"
                    onClick={() => setActionType('needs_revision')}
                    className="flex-1 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white min-h-10 cursor-pointer shadow-sm"
                  >
                    <AlertCircle className="mr-1.5 h-4 w-4" />
                    Minta Revisi
                  </Button>
                  <Button
                    type="button"
                    onClick={() => setActionType('reject')}
                    variant="outline"
                    className="rounded-xl text-xs font-bold border-rose-200 text-rose-600 hover:bg-rose-50 min-h-10 cursor-pointer"
                  >
                    <XCircle className="h-4 w-4" />
                  </Button>
                </div>
              )}

              {selectedCompany.user?.email && (
                <a
                  href={`mailto:${selectedCompany.user.email}`}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#050E2E] px-4 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/10 transition shadow-xs"
                >
                  <Mail className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                  <span>Kirim Pesan Email ke Perusahaan</span>
                </a>
              )}
            </div>
          </aside>
        </div>
      )}
    </AdminLayout>
  );
}
