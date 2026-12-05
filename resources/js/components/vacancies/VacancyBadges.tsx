import { cn } from '@/lib/utils';
import { Accessibility, Building2, Globe, Laptop } from 'lucide-react';
import type { ReactElement } from 'react';

interface DisabilityBadgeProps {
    isForDisability?: boolean | null;
    className?: string;
}

interface WorkModelBadgeProps {
    workModel?: string | null;
    className?: string;
}

const WORK_MODEL_CONFIG: Record<string, { label: string; classes: string; icon: typeof Laptop }> = {
    remote: {
        label: 'Remote',
        classes:
            'border-cyan-200 bg-[#E0F9FB] text-[#008899] dark:border-cyan-800/50 dark:bg-cyan-950/60 dark:text-cyan-300',
        icon: Globe,
    },
    hybrid: {
        label: 'Hybrid',
        classes:
            'border-blue-200 bg-blue-50 text-[#1769E0] dark:border-blue-800/50 dark:bg-blue-950/60 dark:text-[#38BDF8]',
        icon: Laptop,
    },
    onsite: {
        label: 'Onsite',
        classes:
            'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/50 dark:bg-amber-950/60 dark:text-amber-300',
        icon: Building2,
    },
};

/**
 * Displays whether a vacancy is inclusive for persons with disabilities or non-disability general.
 */
export function DisabilityFriendlyBadge({ isForDisability, className }: DisabilityBadgeProps): ReactElement {
    const inclusive = isForDisability !== false;

    return inclusive ? (
        <span
            className={cn(
                'inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700 whitespace-nowrap dark:border-emerald-800/40 dark:bg-emerald-950/60 dark:text-emerald-400',
                className,
            )}
        >
            <Accessibility className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>Ramah Disabilitas</span>
        </span>
    ) : (
        <span
            className={cn(
                'inline-flex items-center rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300',
                className,
            )}
        >
            <span>Non-Disabilitas</span>
        </span>
    );
}

/**
 * Displays the vacancy work arrangement (Remote, Hybrid, or Onsite) consistently across Company and Admin views.
 */
export function WorkModelBadge({ workModel, className }: WorkModelBadgeProps): ReactElement | null {
    if (!workModel) return null;

    const normalized = workModel.trim().toLowerCase();
    const config = WORK_MODEL_CONFIG[normalized];
    const Icon = config?.icon ?? Building2;
    const label = config?.label ?? workModel;
    const classes =
        config?.classes ??
        'border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300';

    return (
        <span
            className={cn(
                'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-bold whitespace-nowrap capitalize',
                classes,
                className,
            )}
        >
            <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>{label}</span>
        </span>
    );
}
