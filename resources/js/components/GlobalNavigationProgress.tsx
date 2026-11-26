import { useNavigationLoading } from '@/hooks/use-navigation-loading';
import { LoaderCircle } from 'lucide-react';
import { useEffect, type ReactElement } from 'react';

/**
 * Indikator loading non-blokir yang muncul otomatis hanya ketika navigasi/fetch
 * memakan waktu > 180ms (misalnya di jaringan internet lambat saat hosting),
 * sehingga pengguna mendapat umpan balik visual yang jelas dan tidak merasa website macet.
 */
export function GlobalNavigationProgress(): ReactElement | null {
    const isSlowNavigating = useNavigationLoading({ delayMs: 180 });

    useEffect(() => {
        if (typeof document === 'undefined') return;
        if (isSlowNavigating) {
            document.documentElement.setAttribute('data-nav-loading', 'true');
        } else {
            document.documentElement.removeAttribute('data-nav-loading');
        }
        return () => {
            document.documentElement.removeAttribute('data-nav-loading');
        };
    }, [isSlowNavigating]);

    if (!isSlowNavigating) {
        return null;
    }

    return (
        <div
            role="status"
            aria-live="polite"
            className="pointer-events-none fixed top-20 left-1/2 z-[100] -translate-x-1/2"
        >
            <div className="inline-flex items-center gap-2 rounded-full border border-[#00BFD1]/40 bg-[#023D87] px-4 py-1.5 text-xs font-bold text-white shadow-lg">
                <LoaderCircle className="h-3.5 w-3.5 animate-spin text-[#00BFD1]" aria-hidden="true" />
                <span>Memuat data...</span>
            </div>
        </div>
    );
}
