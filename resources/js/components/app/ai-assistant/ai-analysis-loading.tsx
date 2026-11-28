import { CheckCircle2, FileSearch, Loader2, Sparkles } from 'lucide-react';
import { useEffect, useState, type ReactElement } from 'react';

interface AiAnalysisLoadingCardProps {
    mode: 'cv_analysis' | 'job_match';
    targetLabel?: string;
    compact?: boolean;
}

const STEP_CONFIG: Record<
    AiAnalysisLoadingCardProps['mode'],
    {
        badge: string;
        title: string;
        subtitle: string;
        steps: string[];
    }
> = {
    cv_analysis: {
        badge: 'AI ATS Scanner Aktif',
        title: 'Sedang Menganalisis CV Anda...',
        subtitle:
            'Sistem sedang membedah struktur, kata kunci, dan kesiapan ATS CV Anda.',
        steps: [
            'Membaca struktur, pengalaman, dan ringkasan CV',
            'Mengevaluasi kompatibilitas ATS dan kata kunci target',
            'Menyusun skor kategori dan rekomendasi perbaikan',
        ],
    },
    job_match: {
        badge: 'AI Job Matching Aktif',
        title: 'Sedang Menganalisis Kecocokan Lowongan...',
        subtitle:
            'Sistem sedang membandingkan profil keahlian dan kebutuhan aksesibilitas Anda.',
        steps: [
            'Membandingkan kompetensi & pengalaman dengan syarat lowongan',
            'Mengevaluasi kesesuaian fasilitas aksesibilitas kerja',
            'Menghitung skor kecocokan & analisis skill gap',
        ],
    },
};

export function AiAnalysisLoadingCard({
    mode,
    targetLabel,
    compact = false,
}: AiAnalysisLoadingCardProps): ReactElement {
    const [activeStep, setActiveStep] = useState(0);
    const config = STEP_CONFIG[mode];

    useEffect(() => {
        setActiveStep(0);
        const timer = window.setInterval(() => {
            setActiveStep((prev) =>
                prev < config.steps.length - 1 ? prev + 1 : prev,
            );
        }, 1600);

        return () => window.clearInterval(timer);
    }, [mode, config.steps.length]);

    const progressPercent = Math.round(
        ((activeStep + 1) / config.steps.length) * 90,
    );

    return (
        <div
            role="status"
            aria-live="polite"
            aria-busy="true"
            className={`rounded-2xl border border-[#B8D6E5] dark:border-sky-800/50 bg-gradient-to-br from-[#F4FAFF] via-white to-[#EDF6FD] dark:from-[#0B1E48] dark:via-[#071336] dark:to-[#071336] shadow-sm ${
                compact ? 'p-4 sm:p-5' : 'p-5 sm:p-6'
            }`}
        >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-3.5">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#CFE6F7] dark:border-sky-700/50 bg-white dark:bg-[#050E2E] text-[#1674D1] dark:text-sky-400 shadow-xs">
                        <Loader2 className="h-6 w-6 animate-spin" />
                    </div>
                    <div className="min-w-0">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#CFE6F7] dark:border-sky-800/60 bg-white dark:bg-sky-950/60 px-2.5 py-0.5 text-[11px] font-bold text-[#15527E] dark:text-sky-300">
                            {mode === 'cv_analysis' ? (
                                <FileSearch className="h-3.5 w-3.5" />
                            ) : (
                                <Sparkles className="h-3.5 w-3.5" />
                            )}
                            {config.badge}
                        </span>
                        <h3 className="mt-2 text-base sm:text-lg font-extrabold text-[#102B4B] dark:text-white">
                            {config.title}
                        </h3>
                        <p className="mt-0.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                            {config.subtitle}
                        </p>
                        {targetLabel && (
                            <p className="mt-1.5 text-xs font-semibold text-[#1674D1] dark:text-sky-400">
                                Target: {targetLabel}
                            </p>
                        )}
                    </div>
                </div>

                <span className="shrink-0 self-start rounded-full bg-[#EAF4FF] dark:bg-sky-950/60 px-3 py-1 text-xs font-bold text-[#15527E] dark:text-sky-300">
                    Mohon tunggu...
                </span>
            </div>

            {/* Indikator Progres */}
            <div className="mt-5">
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#DCEAF2] dark:bg-white/10">
                    <div
                        className="h-full rounded-full bg-gradient-to-r from-[#15527E] via-[#1674D1] to-[#20B8C1] transition-all duration-700 ease-out"
                        style={{ width: `${progressPercent}%` }}
                    />
                </div>
            </div>

            {/* Tahapan Pekerjaan AI */}
            <ol className="mt-4 space-y-2.5">
                {config.steps.map((step, index) => {
                    const isCompleted = index < activeStep;
                    const isCurrent = index === activeStep;

                    return (
                        <li
                            key={step}
                            className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 text-xs sm:text-sm transition ${
                                isCurrent
                                    ? 'border-[#B8D6E5] dark:border-sky-700/60 bg-white dark:bg-[#050E2E] font-bold text-[#102B4B] dark:text-white shadow-2xs'
                                    : isCompleted
                                      ? 'border-emerald-200/80 dark:border-emerald-900/40 bg-emerald-50/70 dark:bg-emerald-950/20 font-semibold text-emerald-800 dark:text-emerald-300'
                                      : 'border-transparent bg-slate-100/70 dark:bg-white/5 text-slate-500 dark:text-slate-400'
                            }`}
                        >
                            {isCompleted ? (
                                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                            ) : isCurrent ? (
                                <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#1674D1] dark:text-sky-400" />
                            ) : (
                                <span className="flex h-4 w-4 shrink-0 items-center justify-center">
                                    <span className="h-2 w-2 rounded-full bg-slate-300 dark:bg-slate-600" />
                                </span>
                            )}
                            <span>{step}</span>
                        </li>
                    );
                })}
            </ol>

            {/* Skeleton Preview Hasil */}
            {!compact && (
                <div
                    aria-hidden="true"
                    className="mt-5 grid gap-3 border-t border-[#DCEAF2] dark:border-white/10 pt-5 sm:grid-cols-3 animate-pulse"
                >
                    <div className="h-16 rounded-xl bg-[#E7F1F8] dark:bg-white/5" />
                    <div className="h-16 rounded-xl bg-[#E7F1F8] dark:bg-white/5" />
                    <div className="h-16 rounded-xl bg-[#E7F1F8] dark:bg-white/5" />
                </div>
            )}
        </div>
    );
}
