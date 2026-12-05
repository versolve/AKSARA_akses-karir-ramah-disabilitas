import { router } from '@inertiajs/react';
import { useEffect, useState } from 'react';

interface UseNavigationLoadingOptions {
    /**
     * Jika diisi (misal `'/jobs'`), loading hanya aktif saat URL tujuan diawali prefix tersebut.
     * Berguna agar filter/pagination tabel langsung menampilkan Skeleton lokal.
     */
    pathPrefix?: string;
    /**
     * Tunda kemunculan indikator agar navigasi super cepat tidak terasa berkedip. Default `0` ms.
     */
    delayMs?: number;
}

export function useNavigationLoading({
    pathPrefix,
    delayMs = 0,
}: UseNavigationLoadingOptions = {}): boolean {
    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        let delayTimer: ReturnType<typeof setTimeout> | null = null;
        let safetyTimer: ReturnType<typeof setTimeout> | null = null;

        const clearTimers = () => {
            if (delayTimer) {
                clearTimeout(delayTimer);
                delayTimer = null;
            }
            if (safetyTimer) {
                clearTimeout(safetyTimer);
                safetyTimer = null;
            }
        };

        const removeStart = router.on('start', (event) => {
            const visit = event.detail.visit;
            if (!visit || visit.method !== 'get' || visit.prefetch || visit.showProgress === false) {
                return;
            }

            const targetPath = visit.url?.pathname || '';
            if (pathPrefix && !targetPath.startsWith(pathPrefix)) {
                return;
            }

            clearTimers();

            if (delayMs > 0) {
                delayTimer = setTimeout(() => {
                    setIsLoading(true);
                }, delayMs);
            } else {
                setIsLoading(true);
            }

            // Safety auto-reset jika request dibatalkan/timeout
            safetyTimer = setTimeout(() => {
                setIsLoading(false);
            }, 15000);
        });

        const stopLoading = () => {
            clearTimers();
            setIsLoading(false);
        };

        const removeFinish = router.on('finish', stopLoading);

        return () => {
            clearTimers();
            removeStart();
            removeFinish();
        };
    }, [pathPrefix, delayMs]);

    return isLoading;
}
