import { useUnsavedChanges } from '@/hooks/use-unsaved-changes';
import { AlertTriangle, Loader2, LogOut, Save, X } from 'lucide-react';
import { useEffect, type ReactElement } from 'react';

interface UnsavedChangesDialogProps {
    open: boolean;
    isSaving?: boolean;
    canSave?: boolean;
    saveLabel?: string;
    onStay: () => void;
    onDiscard: () => void;
    onSaveAndLeave?: () => void;
}

export function UnsavedChangesDialog({
    open,
    isSaving = false,
    canSave = false,
    saveLabel = 'Simpan & Lanjutkan',
    onStay,
    onDiscard,
    onSaveAndLeave,
}: UnsavedChangesDialogProps): ReactElement | null {
    useEffect(() => {
        if (!open) return;
        const handleKeyDown = (event: KeyboardEvent): void => {
            if (event.key === 'Escape' && !isSaving) {
                onStay();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [open, isSaving, onStay]);

    if (!open) {
        return null;
    }

    return (
        <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="unsaved-changes-title"
            aria-describedby="unsaved-changes-desc"
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-[2px]"
        >
            <div className="w-full max-w-md rounded-3xl border border-[#E2E8F0] dark:border-white/10 bg-white dark:bg-[#071336] p-6 shadow-2xl">
                <div className="flex items-start justify-between gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-amber-200 dark:border-amber-700/40 bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400">
                        <AlertTriangle className="h-6 w-6" />
                    </div>
                    <button
                        type="button"
                        onClick={onStay}
                        disabled={isSaving}
                        aria-label="Tutup peringatan"
                        className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-white/10 dark:hover:text-white transition disabled:opacity-50"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <h3
                    id="unsaved-changes-title"
                    className="mt-4 text-lg font-extrabold text-[#102B4B] dark:text-white"
                >
                    Perubahan Belum Disimpan
                </h3>
                <p
                    id="unsaved-changes-desc"
                    className="mt-1.5 text-xs sm:text-sm leading-relaxed text-[#475569] dark:text-slate-300"
                >
                    Anda telah mengisi atau mengubah data pada halaman ini. Simpan terlebih dahulu agar perubahan tidak hilang sebelum berpindah halaman.
                </p>

                <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:flex-wrap sm:justify-end">
                    <button
                        type="button"
                        onClick={onDiscard}
                        disabled={isSaving}
                        className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-rose-200 dark:border-rose-800/50 bg-rose-50/70 dark:bg-rose-950/30 px-4 py-2 text-xs font-bold text-rose-700 dark:text-rose-300 transition hover:bg-rose-100 dark:hover:bg-rose-950/60 disabled:opacity-50"
                    >
                        <LogOut className="h-3.5 w-3.5" />
                        <span>Jangan Simpan</span>
                    </button>

                    <button
                        type="button"
                        onClick={onStay}
                        disabled={isSaving}
                        className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-xl border border-[#E2E8F0] dark:border-white/15 bg-white dark:bg-white/5 px-4 py-2 text-xs font-bold text-[#102B4B] dark:text-white transition hover:bg-slate-50 dark:hover:bg-white/10 disabled:opacity-50"
                    >
                        <span>Tetap di Halaman</span>
                    </button>

                    {canSave && onSaveAndLeave && (
                        <button
                            type="button"
                            onClick={onSaveAndLeave}
                            disabled={isSaving}
                            className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#123B5D] dark:bg-[#1D64EC] px-5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#0C2742] dark:hover:bg-[#1769E0] disabled:opacity-60"
                        >
                            {isSaving ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                                <Save className="h-4 w-4" />
                            )}
                            <span>{isSaving ? 'Menyimpan...' : saveLabel}</span>
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}

interface UnsavedChangesGuardProps {
    isDirty: boolean;
    isSubmitting?: boolean;
    saveLabel?: string;
    onSave?: () => Promise<boolean>;
}

export function UnsavedChangesGuard({
    isDirty,
    isSubmitting = false,
    saveLabel,
    onSave,
}: UnsavedChangesGuardProps): ReactElement {
    const {
        showModal,
        isSavingBeforeLeave,
        stayOnPage,
        confirmDiscardAndLeave,
        confirmSaveAndLeave,
    } = useUnsavedChanges({
        isDirty,
        isSubmitting,
        onSave,
    });

    return (
        <UnsavedChangesDialog
            open={showModal}
            isSaving={isSavingBeforeLeave}
            canSave={Boolean(onSave)}
            saveLabel={saveLabel}
            onStay={stayOnPage}
            onDiscard={confirmDiscardAndLeave}
            onSaveAndLeave={onSave ? confirmSaveAndLeave : undefined}
        />
    );
}
