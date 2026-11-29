import { useInitials } from '@/hooks/use-initials';
import { cn } from '@/lib/utils';
import { useEffect, useState, type ReactElement, type ReactNode } from 'react';

interface ChatAvatarProps {
    src?: string | null;
    name: string;
    className?: string;
    fallbackClassName?: string;
    fallbackIcon?: ReactNode;
}

/**
 * Displays an account profile photo for chat lists, headers, and message bubbles,
 * falling back to an icon or user initials when no photo is set or loading fails.
 */
export function ChatAvatar({
    src,
    name,
    className,
    fallbackClassName,
    fallbackIcon,
}: ChatAvatarProps): ReactElement {
    const getInitials = useInitials();
    const [imgFailed, setImgFailed] = useState(false);

    useEffect(() => {
        setImgFailed(false);
    }, [src]);

    const normalizedName = name.trim() || 'Pengguna';
    const initials = getInitials(normalizedName) || normalizedName.substring(0, 2).toUpperCase();
    const showImage = Boolean(src) && !imgFailed;

    return (
        <div
            className={cn(
                'relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#E2EAF3] bg-[#F0F7FF] text-[#1769E0] dark:border-white/15 dark:bg-[#0D2352] dark:text-[#38BDF8]',
                className,
            )}
        >
            {showImage ? (
                <img
                    src={src as string}
                    alt={normalizedName}
                    onError={() => setImgFailed(true)}
                    className="h-full w-full object-cover object-center"
                />
            ) : (
                <span
                    className={cn(
                        'flex h-full w-full items-center justify-center text-xs font-extrabold',
                        fallbackClassName,
                    )}
                >
                    {fallbackIcon ?? initials}
                </span>
            )}
        </div>
    );
}
