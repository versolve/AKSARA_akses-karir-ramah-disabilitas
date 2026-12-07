import Lenis from 'lenis';
import { motion, useReducedMotion, type HTMLMotionProps } from 'motion/react';
import { useEffect, type ReactElement, type ReactNode } from 'react';

export interface WordSegment {
    text: string;
    className?: string;
    breakAfter?: boolean;
}

interface WordRevealProps {
    as?: 'h1' | 'h2' | 'h3' | 'p';
    segments: WordSegment[];
    className?: string;
    stagger?: number;
    immediate?: boolean;
}

const EASE_OUT_EXPO: [number, number, number, number] = [0.22, 1, 0.36, 1];

/**
 * Accessible word-by-word reveal heading powered by Motion.
 * Exposes full readable text via aria-label while hiding split word spans from screen readers.
 */
export function WordReveal({
    as = 'h2',
    segments,
    className = '',
    stagger = 0.04,
    immediate = false,
}: WordRevealProps): ReactElement {
    const prefersReducedMotion = useReducedMotion();
    const fullText = segments.map((s) => s.text).join(' ');

    if (prefersReducedMotion) {
        const Tag = as;
        return (
            <Tag className={className}>
                {segments.map((seg, sIdx) => (
                    <span key={sIdx}>
                        <span className={seg.className}>{seg.text}</span>
                        {seg.breakAfter ? <br className="hidden sm:inline" /> : null}
                        {sIdx < segments.length - 1 ? ' ' : ''}
                    </span>
                ))}
            </Tag>
        );
    }

    const MotionTag = motion[as];

    let wordCounter = 0;

    return (
        <MotionTag
            aria-label={fullText}
            className={className}
            initial={{ opacity: 1 }}
            {...(immediate
                ? { animate: { opacity: 1 } }
                : { whileInView: { opacity: 1 }, viewport: { once: true, amount: 0.25 } })}
        >
            {segments.map((seg, segIdx) => {
                const words = seg.text.trim().split(/\s+/);
                return (
                    <span key={segIdx} aria-hidden="true">
                        <span className={seg.className}>
                            {words.map((word, wIdx) => {
                                const idx = wordCounter++;
                                return (
                                    <span key={`${segIdx}-${wIdx}`} className="inline-block overflow-hidden align-bottom">
                                        <motion.span
                                            className="inline-block"
                                            initial={{ opacity: 0, y: '0.45em' }}
                                            {...(immediate
                                                ? { animate: { opacity: 1, y: '0em' } }
                                                : {
                                                      whileInView: { opacity: 1, y: '0em' },
                                                      viewport: { once: true, amount: 0.25 },
                                                  })}
                                            transition={{
                                                duration: 0.42,
                                                delay: Math.min(idx * stagger, 0.48),
                                                ease: EASE_OUT_EXPO,
                                            }}
                                        >
                                            {word}
                                        </motion.span>
                                        {wIdx < words.length - 1 ? '\u00A0' : ''}
                                    </span>
                                );
                            })}
                        </span>
                        {seg.breakAfter ? <br className="hidden sm:inline" /> : null}
                        {segIdx < segments.length - 1 ? '\u00A0' : ''}
                    </span>
                );
            })}
        </MotionTag>
    );
}

interface MotionCardProps extends HTMLMotionProps<'div'> {
    children: ReactNode;
    index?: number;
    hoverLift?: boolean;
    immediate?: boolean;
}

/**
 * Reusable card animation wrapper with fast staggered entrance and optional hover lift.
 */
export function MotionCard({
    children,
    index = 0,
    hoverLift = true,
    immediate = false,
    className = '',
    ...props
}: MotionCardProps): ReactElement {
    const prefersReducedMotion = useReducedMotion();

    if (prefersReducedMotion) {
        return (
            <motion.div className={className} {...props}>
                {children}
            </motion.div>
        );
    }

    return (
        <motion.div
            initial={{ opacity: 0, y: 12 }}
            {...(immediate
                ? { animate: { opacity: 1, y: 0 } }
                : { whileInView: { opacity: 1, y: 0 }, viewport: { once: true, amount: 0.12 } })}
            whileHover={hoverLift ? { y: -3 } : undefined}
            transition={{
                duration: 0.34,
                delay: Math.min(index * 0.045, 0.25),
                ease: EASE_OUT_EXPO,
            }}
            className={className}
            {...props}
        >
            {children}
        </motion.div>
    );
}

/**
 * Attaches Lenis smooth scrolling strictly to the public landing page,
 * automatically disabling itself if the user prefers reduced motion.
 */
export function useLandingSmoothScroll(containerRef?: React.RefObject<HTMLElement | null>): void {
    useEffect(() => {
        if (typeof window === 'undefined') return;

        const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
        if (mediaQuery.matches) return;

        const wrapper = containerRef?.current ?? undefined;
        const content = (wrapper?.firstElementChild as HTMLElement | null) ?? undefined;

        const lenis = new Lenis({
            ...(wrapper ? { wrapper, content } : {}),
            duration: 1.05,
            easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
            smoothWheel: true,
        });

        let rafId = 0;
        const raf = (time: number): void => {
            lenis.raf(time);
            rafId = window.requestAnimationFrame(raf);
        };
        rafId = window.requestAnimationFrame(raf);

        const handleMotionChange = (e: MediaQueryListEvent): void => {
            if (e.matches) {
                window.cancelAnimationFrame(rafId);
                lenis.destroy();
            }
        };

        mediaQuery.addEventListener('change', handleMotionChange);

        return () => {
            mediaQuery.removeEventListener('change', handleMotionChange);
            window.cancelAnimationFrame(rafId);
            lenis.destroy();
        };
    }, []);
}
