import AppLayout from '@/layouts/app-layout';
import { Head, Link, router } from '@inertiajs/react';
import {
  Check,
  ChevronRight,
  Clock,
  Download,
  MapPin,
  Search,
  Send,
  X,
} from 'lucide-react';
import { useState, type ReactElement } from 'react';

interface CompanyItem {
  id: number;
  company_name: string;
}

interface VacancyItem {
  id: number;
  title: string;
  slug: string;
  location: string;
  work_model: string;
  job_type: string;
  company_profile: CompanyItem;
}

interface ApplicationItem {
  id: number;
  status: 'submitted' | 'reviewed' | 'interview' | 'rejected' | 'hired' | 'withdrawn';
  status_notes?: string;
  applied_at: string;
  cv_path: string;
  vacancy: VacancyItem;
}

interface StatsData {
  total: number;
  in_progress: number;
  hired: number;
  rejected: number;
}

interface Props {
  applications: {
    data: ApplicationItem[];
    total?: number;
    from?: number;
    to?: number;
    links: Array<{ url: string | null; label: string; active: boolean }>;
  };
  stats?: StatsData;
  filters?: {
    search?: string;
    status?: string;
    sort?: string;
  };
}

export default function ApplicationsIndex({
  applications,
  stats = { total: 0, in_progress: 0, hired: 0, rejected: 0 },
  filters = {},
}: Props): ReactElement {
  // Guard against Inertia returning an empty array instead of filter object.
  const safeFilters = filters && !Array.isArray(filters) ? filters : {};
  const [search, setSearch] = useState(safeFilters.search ?? '');
  const [status, setStatus] = useState(safeFilters.status ?? '');
  const [sort, setSort] = useState(safeFilters.sort ?? 'newest');

  const summary = [
    { label: 'Total', value: stats.total, Icon: Send, color: 'bg-[#EBF5FA] text-[#1674D1] dark:bg-sky-950/40 dark:text-sky-400' },
    { label: 'Diproses', value: stats.in_progress, Icon: Clock, color: 'bg-[#FEF9C3] text-[#A16207] dark:bg-amber-950/40 dark:text-amber-300' },
    { label: 'Diterima', value: stats.hired, Icon: Check, color: 'bg-[#DCFCE7] text-[#15803D] dark:bg-emerald-950/40 dark:text-emerald-400' },
    { label: 'Ditolak', value: stats.rejected, Icon: X, color: 'bg-[#FEE2E2] text-[#B91C1C] dark:bg-rose-950/40 dark:text-rose-400' },
  ];

  const hasApplications = applications.data.length > 0;

  const applyFilters = (nextStatus = status, nextSort = sort): void => {
    router.get(
      '/app/applications',
      {
        search: search || undefined,
        status: nextStatus || undefined,
        sort: nextSort || undefined,
      },
      { preserveState: true }
    );
  };

  const handleExport = (): void => {
    // Generate CSV export directly in browser
    if (!hasApplications) {
      alert('Belum ada data lamaran untuk diekspor.');
      return;
    }

    const headers = ['No', 'Posisi', 'Perusahaan', 'Lokasi', 'Tanggal Melamar', 'Status'];
    const rows = applications.data.map((app, idx) => [
      idx + 1,
      `"${app.vacancy.title}"`,
      `"${app.vacancy.company_profile.company_name}"`,
      `"${app.vacancy.location}"`,
      new Date(app.applied_at).toLocaleDateString('id-ID'),
      app.status,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `riwayat_lamaran_prosera_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getStatusBadge = (st: ApplicationItem['status']) => {
    switch (st) {
      case 'hired':
        return (
          <span className="inline-block rounded-md bg-[#DCFCE7] dark:bg-emerald-950/50 text-[#15803D] dark:text-emerald-400 dark:border dark:border-emerald-800/40 font-bold px-3 py-1 text-xs">
            Diterima
          </span>
        );
      case 'rejected':
      case 'withdrawn':
        return (
          <span className="inline-block rounded-md bg-[#FEE2E2] dark:bg-rose-950/50 text-[#B91C1C] dark:text-rose-400 dark:border dark:border-rose-800/40 font-bold px-3 py-1 text-xs">
            Ditolak
          </span>
        );
      case 'submitted':
      case 'reviewed':
      case 'interview':
      default:
        return (
          <span className="inline-block rounded-md bg-[#FEF9C3] dark:bg-amber-950/50 text-[#A16207] dark:text-amber-300 dark:border dark:border-amber-800/40 font-bold px-3 py-1 text-xs">
            Dalam Proses
          </span>
        );
    }
  };

  return (
    <AppLayout>
      <Head title="Lamaran Saya - Prosera" />

      <div className="space-y-4 py-5 sm:space-y-6 sm:py-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-2xl font-extrabold tracking-tight text-[#102B4B] sm:text-3xl dark:text-white">
            Lamaran Saya
          </h1>
          <button
            type="button"
            onClick={handleExport}
            aria-label="Ekspor riwayat lamaran"
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm font-bold text-[#176C98] hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-[#1674D1] dark:border-white/10 dark:bg-[#071336] dark:text-sky-400 dark:hover:bg-white/10"
          >
            <Download className="size-4 shrink-0" aria-hidden="true" />
            Ekspor
          </button>
        </div>

        <dl aria-label="Ringkasan lamaran" className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-4">
          {summary.map(({ label, value, Icon, color }) => (
            <div key={label} className="relative min-w-0 rounded-2xl border border-[#E2E8F0] bg-white py-3 pr-2.5 pl-11 shadow-xs dark:border-white/10 dark:bg-[#071336]">
              <dt className="text-xs font-medium wrap-anywhere text-[#52677A] dark:text-slate-300">
                <span className={`absolute top-1/2 left-2.5 grid size-7 -translate-y-1/2 place-items-center rounded-full ${color}`}>
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                {label}
              </dt>
              <dd className="text-xl leading-tight font-extrabold wrap-anywhere text-[#102B4B] tabular-nums dark:text-white">{value}</dd>
            </div>
          ))}
        </dl>

        <div className="flex flex-wrap gap-2.5 sm:gap-3">
          <form
            role="search"
            onSubmit={(event) => {
              event.preventDefault();
              applyFilters();
            }}
            className="relative min-w-0 basis-full sm:flex-1"
          >
            <input
              type="search"
              enterKeyHint="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Cari posisi atau perusahaan"
              placeholder="Cari lamaran"
              className="min-h-11 w-full rounded-xl border border-[#E2E8F0] bg-white py-2 pr-12 pl-3 text-base text-[#102B4B] placeholder:text-[#64748B] focus-visible:outline-2 focus-visible:outline-[#1674D1] sm:text-sm dark:border-white/10 dark:bg-[#071336] dark:text-white dark:placeholder:text-slate-400"
            />
            <button
              type="submit"
              aria-label="Cari"
              className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-xl text-[#176C98] hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-[#1674D1] dark:text-sky-400 dark:hover:bg-white/10"
            >
              <Search className="size-4" aria-hidden="true" />
            </button>
          </form>

          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              applyFilters(e.target.value);
            }}
            aria-label="Filter berdasarkan status"
            className="min-h-11 min-w-0 flex-1 basis-28 cursor-pointer rounded-xl border border-[#E2E8F0] bg-white px-2.5 text-base text-[#102B4B] focus-visible:outline-2 focus-visible:outline-[#1674D1] sm:flex-none sm:basis-44 sm:text-sm dark:border-white/10 dark:bg-[#071336] dark:text-white"
          >
            <option value="">Semua Status</option>
            <option value="submitted">Terkirim</option>
            <option value="reviewed">Ditinjau</option>
            <option value="interview">Wawancara</option>
            <option value="hired">Diterima</option>
            <option value="rejected">Ditolak</option>
          </select>

          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              applyFilters(status, e.target.value);
            }}
            aria-label="Urutkan lamaran"
            className="min-h-11 min-w-0 flex-1 basis-28 cursor-pointer rounded-xl border border-[#E2E8F0] bg-white px-2.5 text-base text-[#102B4B] focus-visible:outline-2 focus-visible:outline-[#1674D1] sm:flex-none sm:basis-36 sm:text-sm dark:border-white/10 dark:bg-[#071336] dark:text-white"
          >
            <option value="newest">Terbaru</option>
            <option value="oldest">Terlama</option>
          </select>
        </div>

        <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-xs dark:border-white/10 dark:bg-[#071336]">
          {hasApplications ? (
            <ul role="list" aria-label="Daftar lamaran" className="divide-y divide-[#E2E8F0] lg:hidden dark:divide-white/10">
              {applications.data.map((app) => (
                <li key={app.id}>
                  <Link
                    href={`/app/applications/${app.id}`}
                    className="block p-3.5 hover:bg-slate-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#1674D1] dark:hover:bg-white/5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h2 className="text-sm font-extrabold wrap-anywhere text-[#102B4B] dark:text-white">{app.vacancy.title}</h2>
                        <p className="mt-0.5 text-sm wrap-anywhere text-[#52677A] dark:text-slate-300">{app.vacancy.company_profile.company_name}</p>
                      </div>
                      <ChevronRight className="mt-0.5 size-4 shrink-0 text-[#64748B] dark:text-slate-400" aria-hidden="true" />
                    </div>
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                      {getStatusBadge(app.status)}
                      <time dateTime={app.applied_at} className="text-xs text-[#52677A] dark:text-slate-300">
                        {new Date(app.applied_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </time>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-4 py-8 text-center text-sm text-[#52677A] dark:text-slate-300">Tidak ada lamaran yang sesuai.</p>
          )}

          {hasApplications && (
            <div className="hidden overflow-x-auto lg:block">
              <table aria-label="Daftar lamaran" className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-[#EBF5FA] dark:bg-white/5 text-[#102B4B] dark:text-white font-extrabold border-b border-[#E2E8F0] dark:border-white/10">
                    <th className="py-4 px-6 w-16">NO</th>
                    <th className="py-4 px-6">Posisi yang Dilamar</th>
                    <th className="py-4 px-6">Perusahaan</th>
                    <th className="py-4 px-6">Tanggal Melamar</th>
                    <th className="py-4 px-6">Status</th>
                    <th className="py-4 px-6 text-center w-28">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9] dark:divide-white/10 text-[#102B4B] dark:text-white">
                  {applications.data.map((app, index) => {
                    const rowNumber = (applications.from ?? 1) + index;
                    const dateObj = new Date(app.applied_at);
                    const formattedDate = dateObj.toLocaleDateString('id-ID', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    });
                    const formattedTime = dateObj.toLocaleTimeString('id-ID', {
                      hour: '2-digit',
                      minute: '2-digit',
                    });

                    return (
                      <tr key={app.id} className="hover:bg-slate-50/70 dark:hover:bg-white/5 transition">
                        <td className="py-4 px-6 font-bold text-slate-500 dark:text-slate-400">{rowNumber}</td>
                        <td className="py-4 px-6">
                          <Link
                            href={`/app/applications/${app.id}`}
                            className="font-extrabold text-sm text-[#102B4B] dark:text-white hover:text-[#1674D1] dark:hover:text-sky-400"
                          >
                            {app.vacancy.title}
                          </Link>
                          <div className="flex items-center gap-1.5 mt-1">
                            <span className="rounded-md bg-[#EBF5FA] dark:bg-sky-950/40 text-[#1674D1] dark:text-sky-300 font-semibold px-2 py-0.5 text-[10px] capitalize">
                              {app.vacancy.work_model}
                            </span>
                            <span className="rounded-md bg-[#F1F5F9] dark:bg-white/10 text-[#475569] dark:text-slate-300 font-medium px-2 py-0.5 text-[10px] capitalize">
                              {app.vacancy.job_type}
                            </span>
                          </div>
                        </td>
                        <td className="py-4 px-6">
                          <div className="font-bold text-[#102B4B] dark:text-white">
                            {app.vacancy.company_profile.company_name}
                          </div>
                          <div className="flex items-center gap-1 text-[11px] text-[#64748B] dark:text-slate-400 mt-0.5">
                            <MapPin className="h-3 w-3 text-slate-400 shrink-0" />
                            <span>{app.vacancy.location}</span>
                          </div>
                        </td>
                        <td className="py-4 px-6">
                          <div className="font-medium text-[#102B4B] dark:text-white">{formattedDate}</div>
                          <div className="text-[10px] text-slate-400">{formattedTime}</div>
                        </td>
                        <td className="py-4 px-6">{getStatusBadge(app.status)}</td>
                        <td className="py-4 px-6 text-center">
                          <Link
                            href={`/app/applications/${app.id}`}
                            className="inline-flex items-center justify-center rounded-xl border border-[#1674D1] text-[#1674D1] dark:text-sky-400 hover:bg-blue-50 dark:hover:bg-white/10 font-bold px-3.5 py-1.5 text-xs transition min-h-[36px]"
                          >
                            Detail
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {hasApplications && applications.links && applications.links.length > 3 && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] px-3.5 py-2.5 text-xs text-[#52677A] dark:border-white/10 dark:text-slate-300">
              <p>{applications.from ?? 0}–{applications.to ?? 0} dari {applications.total ?? 0} lamaran</p>
              <nav aria-label="Halaman lamaran" className="flex flex-wrap gap-1">
                {applications.links.map((link, idx) => (
                  <Link
                    key={idx}
                    href={link.url ?? '#'}
                    aria-current={link.active ? 'page' : undefined}
                    aria-disabled={!link.url || undefined}
                    tabIndex={link.url ? undefined : -1}
                    dangerouslySetInnerHTML={{ __html: link.label }}
                    className={`flex min-h-11 min-w-11 items-center justify-center rounded-lg px-2 text-xs font-bold transition ${link.active
                      ? 'bg-brand-cta text-white'
                      : link.url
                        ? 'border border-[#E2E8F0] bg-white text-[#102B4B] hover:bg-slate-50 dark:border-white/10 dark:bg-[#071336] dark:text-slate-200 dark:hover:bg-white/10'
                        : 'pointer-events-none text-slate-400 dark:text-slate-500'}`}
                  />
                ))}
              </nav>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
