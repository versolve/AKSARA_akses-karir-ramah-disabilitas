import { router } from '@inertiajs/react';
import { useCallback, useEffect, useRef, useState } from 'react';

type PendingNavigation =
    | { type: 'visit'; url: string }
    | { type: 'back' };

export interface UseUnsavedChangesOptions {
    isDirty: boolean;
    isSubmitting?: boolean;
    onSave?: () => Promise<boolean>;
}

export interface UseUnsavedChangesResult {
    showModal: boolean;
    isSavingBeforeLeave: boolean;
    stayOnPage: () => void;
    confirmDiscardAndLeave: () => void;
    confirmSaveAndLeave: () => Promise<void>;
}

export function useUnsavedChanges({
    isDirty,
    isSubmitting = false,
    onSave,
}: UseUnsavedChangesOptions): UseUnsavedChangesResult {
    const [showModal, setShowModal] = useState(false);
    const [isSavingBeforeLeave, setIsSavingBeforeLeave] = useState(false);

    const isDirtyRef = useRef(isDirty);
    const isSubmittingRef = useRef(isSubmitting);
    const allowLeaveRef = useRef(false);
    const isMountedRef = useRef(true);
    const pendingNavigationRef = useRef<PendingNavigation | null>(null);
    const currentSnapshotRef = useRef<{ state: unknown; href: string } | null>(null);

    isDirtyRef.current = isDirty;
    isSubmittingRef.current = isSubmitting;

    useEffect(() => {
        isMountedRef.current = true;
        if (typeof window !== 'undefined') {
            currentSnapshotRef.current = {
                state: window.history.state,
                href: window.location.href,
            };
        }

        const unbindNavigate = router.on('navigate', () => {
            allowLeaveRef.current = false;
            if (typeof window !== 'undefined') {
                currentSnapshotRef.current = {
                    state: window.history.state,
                    href: window.location.href,
                };
            }
        });

        return () => {
            isMountedRef.current = false;
            unbindNavigate();
        };
    }, []);

    // Refresh / Close Tab / External Navigation Guard
    useEffect(() => {
        if (!isDirty || isSubmitting || allowLeaveRef.current) {
            return;
        }

        const handleBeforeUnload = (event: BeforeUnloadEvent): void => {
            if (!isDirtyRef.current || isSubmittingRef.current || allowLeaveRef.current) {
                return;
            }
            event.preventDefault();
            event.returnValue = '';
        };

        window.addEventListener('beforeunload', handleBeforeUnload);
        return () => {
            window.removeEventListener('beforeunload', handleBeforeUnload);
        };
    }, [isDirty, isSubmitting]);

    // In-app Inertia Links & Browser Back/Forward Guard
    useEffect(() => {
        const unbindBefore = router.on('before', (event) => {
            if (!isDirtyRef.current || isSubmittingRef.current || allowLeaveRef.current) {
                return;
            }

            const visit = event.detail.visit;
            if (visit.prefetch || visit.method !== 'get') {
                return;
            }

            if (typeof window !== 'undefined') {
                const targetUrl = visit.url.href;
                const currentComparable = window.location.pathname + window.location.search;
                const targetComparable = visit.url.pathname + visit.url.search;

                if (targetComparable === currentComparable) {
                    return;
                }

                event.preventDefault();
                pendingNavigationRef.current = { type: 'visit', url: targetUrl };
                setShowModal(true);
            }
        });

        const handlePopState = (event: PopStateEvent): void => {
            if (!isDirtyRef.current || isSubmittingRef.current || allowLeaveRef.current) {
                return;
            }

            event.stopImmediatePropagation();

            const snapshot = currentSnapshotRef.current;
            if (snapshot && typeof window !== 'undefined') {
                window.history.pushState(snapshot.state, '', snapshot.href);
            }

            pendingNavigationRef.current = { type: 'back' };
            setShowModal(true);
        };

        window.addEventListener('popstate', handlePopState, { capture: true });

        return () => {
            unbindBefore();
            window.removeEventListener('popstate', handlePopState, { capture: true });
        };
    }, []);

    const proceedToPending = useCallback(() => {
        const pending = pendingNavigationRef.current;
        pendingNavigationRef.current = null;
        allowLeaveRef.current = true;
        setShowModal(false);

        if (!pending || typeof window === 'undefined') {
            return;
        }

        if (pending.type === 'back') {
            window.history.back();
            return;
        }

        router.visit(pending.url);
    }, []);

    const stayOnPage = useCallback(() => {
        pendingNavigationRef.current = null;
        setShowModal(false);
    }, []);

    const confirmDiscardAndLeave = useCallback(() => {
        proceedToPending();
    }, [proceedToPending]);

    const confirmSaveAndLeave = useCallback(async () => {
        if (!onSave) {
            return;
        }

        setIsSavingBeforeLeave(true);
        const initialHref = currentSnapshotRef.current?.href;

        try {
            const saved = await onSave();
            if (!isMountedRef.current) {
                return;
            }

            setIsSavingBeforeLeave(false);

            if (saved) {
                if (typeof window !== 'undefined' && initialHref && window.location.href !== initialHref) {
                    setShowModal(false);
                    return;
                }
                proceedToPending();
            } else {
                // Tutup modal agar pengguna langsung melihat pesan validasi form
                setShowModal(false);
            }
        } catch {
            if (isMountedRef.current) {
                setIsSavingBeforeLeave(false);
                setShowModal(false);
            }
        }
    }, [onSave, proceedToPending]);

    return {
        showModal,
        isSavingBeforeLeave,
        stayOnPage,
        confirmDiscardAndLeave,
        confirmSaveAndLeave,
    };
}
