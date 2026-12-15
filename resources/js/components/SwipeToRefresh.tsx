import { router } from '@inertiajs/react';
import { useEffect } from 'react';
import { toast } from 'sonner';

const scrollRegion = '[data-swipe-refresh]';
const interactiveArea =
    'button, input, select, textarea, [contenteditable], [role="dialog"], [role="menu"], [role="listbox"], header, nav, aside';
const swipeDistance = 72;

function isAtBottom(region: Element): boolean {
    return region.scrollHeight - region.clientHeight - region.scrollTop <= 2;
}

export function SwipeToRefresh() {
    useEffect(() => {
        const mobile = window.matchMedia('(hover: none) and (pointer: coarse)');
        let gesture: { start: Touch; region: Element; url: string } | null =
            null;
        let refreshing = false;

        const cancelGesture = () => {
            gesture = null;
        };

        const startGesture = (event: TouchEvent) => {
            cancelGesture();

            const target = event.target;
            if (
                refreshing ||
                !mobile.matches ||
                event.defaultPrevented ||
                event.touches.length !== 1 ||
                !(target instanceof Element) ||
                target.closest(interactiveArea)
            ) {
                return;
            }

            const region =
                target.closest(scrollRegion) ??
                (document.querySelector(scrollRegion)
                    ? null
                    : document.scrollingElement);

            if (!region || !isAtBottom(region)) {
                return;
            }

            // Leave scrolling inside panels and chat threads to those controls.
            for (
                let element: Element | null = target;
                element && element !== region;
                element = element.parentElement
            ) {
                if (
                    element.scrollHeight > element.clientHeight &&
                    /^(auto|scroll)$/.test(getComputedStyle(element).overflowY)
                ) {
                    return;
                }
            }

            gesture = {
                start: event.touches[0],
                region,
                url: window.location.href,
            };
        };

        const endGesture = (event: TouchEvent) => {
            const pending = gesture;
            cancelGesture();

            const end = event.changedTouches[0];
            if (
                !pending ||
                event.defaultPrevented ||
                event.touches.length !== 0 ||
                end?.identifier !== pending.start.identifier ||
                window.location.href !== pending.url ||
                !pending.region.isConnected ||
                !isAtBottom(pending.region)
            ) {
                return;
            }

            const distance = pending.start.clientY - end.clientY;
            if (
                distance < swipeDistance ||
                distance <= Math.abs(pending.start.clientX - end.clientX)
            ) {
                return;
            }

            const showError = () => {
                toast.error('Halaman gagal diperbarui. Coba lagi.');
                return false;
            };

            router.reload({
                preserveErrors: true,
                showProgress: true,
                onStart: () => {
                    refreshing = true;
                },
                onSuccess: () => {
                    toast.success('Halaman diperbarui.');
                },
                onHttpException: showError,
                onNetworkError: showError,
                onFinish: () => {
                    refreshing = false;
                },
            });
        };

        document.addEventListener('touchstart', startGesture, {
            passive: true,
        });
        document.addEventListener('touchend', endGesture, { passive: true });
        document.addEventListener('touchcancel', cancelGesture, {
            passive: true,
        });

        return () => {
            document.removeEventListener('touchstart', startGesture);
            document.removeEventListener('touchend', endGesture);
            document.removeEventListener('touchcancel', cancelGesture);
        };
    }, []);

    return null;
}
