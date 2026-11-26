import { Skeleton } from '@/components/ui/skeleton';
import type { ReactElement } from 'react';

export function JobListSkeleton({ count = 4 }: { count?: number }): ReactElement {
    return (
        <div className="space-y-3" aria-busy="true" aria-label="Memuat daftar lowongan...">
            {Array.from({ length: count }).map((_, idx) => (
                <div
                    key={idx}
                    className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#071336] p-4 sm:p-5 shadow-2xs"
                >
                    <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 flex-1">
                            <Skeleton className="h-11 w-11 rounded-xl shrink-0 bg-[#023D87]/10 dark:bg-white/10" />
                            <div className="space-y-2 flex-1 max-w-sm">
                                <Skeleton className="h-4 w-3/4 bg-[#023D87]/12 dark:bg-white/12" />
                                <Skeleton className="h-3 w-1/2 bg-[#023D87]/8 dark:bg-white/10" />
                            </div>
                        </div>
                        <Skeleton className="h-7 w-14 rounded-lg bg-[#023D87]/8 dark:bg-white/10" />
                    </div>
                    <div className="mt-4 flex flex-wrap gap-2">
                        <Skeleton className="h-5 w-24 rounded-full bg-[#00BFD1]/15" />
                        <Skeleton className="h-5 w-20 rounded-full bg-[#023D87]/8 dark:bg-white/10" />
                        <Skeleton className="h-5 w-28 rounded-full bg-[#023D87]/8 dark:bg-white/10" />
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 dark:border-white/5 pt-3">
                        <Skeleton className="h-3.5 w-32 bg-[#023D87]/10 dark:bg-white/10" />
                        <Skeleton className="h-3 w-20 bg-[#023D87]/8 dark:bg-white/10" />
                    </div>
                </div>
            ))}
        </div>
    );
}

export function TableRowsSkeleton({
    rows = 5,
    cols = 6,
    hasAvatar = true,
}: {
    rows?: number;
    cols?: number;
    hasAvatar?: boolean;
}): ReactElement {
    return (
        <>
            {Array.from({ length: rows }).map((_, rowIdx) => (
                <tr key={rowIdx} aria-busy="true">
                    {Array.from({ length: cols }).map((__, colIdx) => {
                        const showAvatar = hasAvatar && colIdx === 0;
                        return (
                            <td key={colIdx} className="py-4 px-4">
                                {showAvatar ? (
                                    <div className="flex items-center gap-3">
                                        <Skeleton className="h-9 w-9 rounded-full shrink-0 bg-[#023D87]/10 dark:bg-white/10" />
                                        <div className="space-y-1.5 flex-1">
                                            <Skeleton className="h-3.5 w-28 bg-[#023D87]/12 dark:bg-white/12" />
                                            <Skeleton className="h-2.5 w-20 bg-[#023D87]/8 dark:bg-white/10" />
                                        </div>
                                    </div>
                                ) : colIdx === cols - 1 ? (
                                    <div className="flex justify-center">
                                        <Skeleton className="h-7 w-20 rounded-xl bg-[#00BFD1]/15" />
                                    </div>
                                ) : (
                                    <Skeleton className="h-3.5 w-24 bg-[#023D87]/8 dark:bg-white/10" />
                                )}
                            </td>
                        );
                    })}
                </tr>
            ))}
        </>
    );
}
