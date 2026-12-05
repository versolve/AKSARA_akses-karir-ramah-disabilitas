import { Link, usePage } from '@inertiajs/react';
import { ArrowRight, X } from 'lucide-react';
import { useState, type ReactElement } from 'react';

export function PasswordSetupNotice(): ReactElement | null {
    const page = usePage();
    const user = (page.props.auth as { user?: { id?: number; has_password?: boolean } })?.user;
    const hasPassword = user?.has_password ?? true;
    const isSecurityPage = page.url.startsWith('/settings/security');
    const [dismissed, setDismissed] = useState(false);

    if (!user || hasPassword || isSecurityPage || dismissed) {
        return null;
    }

    return (
        <div
            role="status"
            aria-live="polite"
            className="absolute right-0 top-full mt-2.5 z-50 w-[min(86vw,290px)] rounded-xl border border-[#2563EB]/35 bg-[#0F172A] p-3 text-white shadow-lg dark:border-[#60A5FA]/35 dark:bg-[#172554]"
        >
            <span
                aria-hidden="true"
                className="absolute right-5 -top-1.5 h-3 w-3 rotate-45 border-l border-t border-[#2563EB]/35 bg-[#0F172A] dark:border-[#60A5FA]/35 dark:bg-[#172554]"
            />
            <div className="relative flex items-start gap-2.5">
                <div className="flex-1 space-y-2">
                    <p className="text-xs leading-snug text-white/95">
                        Akun Google Anda belum memiliki kata sandi. Buat kata sandi di Pengaturan untuk keamanan akun.
                    </p>
                    <Link
                        href="/settings/security"
                        onClick={() => setDismissed(true)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#2563EB] px-2.5 py-1 text-[11px] font-bold text-white transition hover:bg-blue-500"
                    >
                        <span>Buat Kata Sandi</span>
                        <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </Link>
                </div>
                <button
                    type="button"
                    onClick={() => setDismissed(true)}
                    aria-label="Tutup pemberitahuan pembuatan kata sandi"
                    title="Tutup"
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-white/80 transition hover:bg-white/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
                >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
            </div>
        </div>
    );
}
