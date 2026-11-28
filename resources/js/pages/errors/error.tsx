import { BrandLogo } from '@/components/BrandLogo';
import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowLeft, Home, LayoutDashboard, LockKeyhole, SearchX, ServerCrash, Wrench } from 'lucide-react';
import type { ReactElement } from 'react';

interface ErrorPageProps {
    status: number;
    message?: string;
}

const ERROR_META: Record<
    number,
    {
        badge: string;
        title: string;
        description: string;
        toneClass: string;
    }
> = {
    403: {
        badge: 'Akses Dibatasi',
        title: 'Anda Tidak Memiliki Izin Akses',
        description:
            'Maaf, halaman ini hanya dapat diakses oleh peran pengguna tertentu atau akun dengan otorisasi yang sesuai.',
        toneClass: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/50',
    },
    404: {
        badge: 'Tidak Ditemukan',
        title: 'Halaman Tidak Ditemukan',
        description:
            'Tautan yang Anda buka mungkin telah berubah, dihapus, atau alamat URL kurang tepat.',
        toneClass: 'bg-[#EBF5FA] text-[#123B5D] border-[#D0E5F0] dark:bg-sky-950/40 dark:text-[#38BDF8] dark:border-sky-800/50',
    },
    503: {
        badge: 'Pemeliharaan Sistem',
        title: 'Layanan Sedang Dalam Pemeliharaan',
        description:
            'Prosera sedang melakukan pembaruan untuk meningkatkan kenyamanan dan aksesibilitas. Silakan kembali beberapa saat lagi.',
        toneClass: 'bg-[#EBF5FA] text-[#123B5D] border-[#D0E5F0] dark:bg-sky-950/40 dark:text-[#38BDF8] dark:border-sky-800/50',
    },
    500: {
        badge: 'Gangguan Server',
        title: 'Terjadi Kesalahan pada Sistem',
        description:
            'Permintaan Anda belum dapat diproses saat ini. Silakan coba kembali beberapa saat lagi.',
        toneClass: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/50',
    },
};

function renderStatusIcon(status: number): ReactElement {
    if (status === 403) {
        return <LockKeyhole className="h-9 w-9 text-[#023D87] dark:text-[#38BDF8]" />;
    }
    if (status === 404) {
        return <SearchX className="h-9 w-9 text-[#023D87] dark:text-[#38BDF8]" />;
    }
    if (status === 503) {
        return <Wrench className="h-9 w-9 text-[#023D87] dark:text-[#38BDF8]" />;
    }
    return <ServerCrash className="h-9 w-9 text-rose-600 dark:text-rose-400" />;
}

export default function ErrorPage({ status, message }: ErrorPageProps): ReactElement {
    const page = usePage();
    const user = (page.props.auth as { user?: { role?: string } | null } | undefined)?.user;

    const meta = ERROR_META[status] ?? {
        badge: `Kode ${status}`,
        title: 'Halaman Tidak Dapat Ditampilkan',
        description: 'Terjadi kendala saat memuat halaman ini.',
        toneClass: 'bg-[#EBF5FA] text-[#123B5D] border-[#D0E5F0] dark:bg-sky-950/40 dark:text-[#38BDF8] dark:border-sky-800/50',
    };

    const dashboardHref =
        user?.role === 'admin'
            ? '/admin/dashboard'
            : user?.role === 'perusahaan'
              ? '/company/dashboard'
              : user?.role === 'pelamar'
                ? '/app/dashboard'
                : '/';

    return (
        <>
            <Head title={`${status} - ${meta.title} | Prosera`} />
            <div className="min-h-screen bg-[#F4F8FC] dark:bg-[#020B3C] flex flex-col items-center justify-center px-4 py-12 text-[#102B4B] dark:text-white">
                <div className="mb-8">
                    <Link href="/" aria-label="Kembali ke beranda Prosera">
                        <BrandLogo surface="auto" className="h-10 w-auto object-contain" />
                    </Link>
                </div>

                <main className="w-full max-w-lg rounded-3xl border border-[#E2E8F0] dark:border-white/10 bg-white dark:bg-[#071336] p-8 sm:p-10 shadow-sm text-center">
                    <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-3xl border border-[#D0E5F0] dark:border-white/10 bg-[#EBF5FA] dark:bg-white/5">
                        {renderStatusIcon(status)}
                    </div>

                    <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold tracking-wide ${meta.toneClass}`}
                    >
                        <span>{status}</span>
                        <span>•</span>
                        <span>{meta.badge}</span>
                    </span>

                    <h1 className="mt-4 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#023D87] dark:text-white">
                        {meta.title}
                    </h1>

                    <p className="mt-3 text-sm leading-relaxed text-[#475569] dark:text-slate-300">
                        {message || meta.description}
                    </p>

                    <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
                        <Link
                            href={dashboardHref}
                            className="inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-[#123B5D] hover:bg-[#0C2742] dark:bg-[#1D64EC] dark:hover:bg-[#1769E0] px-6 py-2.5 text-sm font-bold text-white shadow-xs transition"
                        >
                            {user ? (
                                <>
                                    <LayoutDashboard className="h-4 w-4" />
                                    <span>Kembali ke Dashboard</span>
                                </>
                            ) : (
                                <>
                                    <Home className="h-4 w-4" />
                                    <span>Ke Beranda Prosera</span>
                                </>
                            )}
                        </Link>

                        <button
                            type="button"
                            onClick={() => {
                                if (typeof window !== 'undefined' && window.history.length > 1) {
                                    window.history.back();
                                } else if (typeof window !== 'undefined') {
                                    window.location.href = dashboardHref;
                                }
                            }}
                            className="inline-flex min-h-[44px] w-full sm:w-auto cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] dark:border-white/15 bg-white dark:bg-white/5 hover:bg-slate-50 dark:hover:bg-white/10 px-5 py-2.5 text-sm font-bold text-[#102B4B] dark:text-white transition"
                        >
                            <ArrowLeft className="h-4 w-4" />
                            <span>Halaman Sebelumnya</span>
                        </button>
                    </div>
                </main>

                <p className="mt-6 text-xs text-[#64748B] dark:text-slate-400">
                    Prosera (Profesi Setara) • Portal Karier Inklusif
                </p>
            </div>
        </>
    );
}
