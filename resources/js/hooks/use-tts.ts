import { useEffect, useRef, useCallback } from 'react';
import { router } from '@inertiajs/react';

export interface UseTTSOptions {
    enabled: boolean;
    rate?: number;
    lang?: string;
    voiceURI?: string;
}

interface ExtractedContent {
    text: string;
    element: HTMLElement;
}

/**
 * Clean text from excess whitespace, newlines, and duplicate spaces.
 */
function cleanText(raw: string): string {
    return raw
        .replace(/[\r\n\t]+/g, ' ')
        .replace(/\s{2,}/g, ' ')
        .trim();
}

/**
 * Detects if an element is a Card or inside a Card.
 * Matches:
 * 1. [data-tts-card]
 * 2. article, [role="article"]
 * 3. .card, [data-card], [data-slot="card"]
 * 4. Distinct card containers with rounded-xl/2xl/3xl, border, padding, and shadow/cursor-pointer.
 */
function findCardContainer(el: HTMLElement | null): HTMLElement | null {
    if (!el || !(el instanceof HTMLElement)) return null;

    // Do not search inside toolbar or elements marked data-no-tts
    if (el.closest('[data-accessibility-toolbar]') || el.closest('[data-no-tts]')) {
        return null;
    }

    // 1. Explicit data-tts-card attribute
    const explicitCard = el.closest('[data-tts-card]') as HTMLElement | null;
    if (explicitCard) return explicitCard;

    // 2. Semantic article (often used for cards, stats, or listings)
    const article = el.closest('article, [role="article"]') as HTMLElement | null;
    if (article) return article;

    // 3. Class or structural card detection
    let cur: HTMLElement | null = el;
    while (cur && cur !== document.body && cur !== document.documentElement) {
        if (
            cur.tagName === 'MAIN' ||
            cur.id === 'main-content' ||
            cur.tagName === 'BODY' ||
            cur.tagName === 'HTML' ||
            cur.tagName === 'NAV' ||
            cur.tagName === 'HEADER' ||
            cur.tagName === 'ASIDE' ||
            cur.tagName === 'TABLE' ||
            cur.tagName === 'THEAD' ||
            cur.tagName === 'TBODY' ||
            cur.tagName === 'FORM'
        ) {
            break;
        }

        const className = typeof cur.className === 'string' ? cur.className : '';

        // Explicit card classes
        if (
            className.includes('job-card') ||
            className.includes('vacancy-card') ||
            className.includes('candidate-card') ||
            className.includes('notification-card') ||
            className.includes('stat-card')
        ) {
            return cur;
        }

        // Structural card pattern:
        // Container with rounded-xl/2xl/3xl + border + padding + (cursor-pointer or shadow or group or hover:border)
        const hasRounded =
            className.includes('rounded-2xl') ||
            className.includes('rounded-3xl') ||
            className.includes('rounded-xl');
        const hasBorder = className.includes('border');
        const hasPadding =
            className.includes('p-4') ||
            className.includes('p-5') ||
            className.includes('p-6') ||
            className.includes('p-3.5') ||
            className.includes('p-3');
        const isCardVisual =
            className.includes('cursor-pointer') ||
            className.includes('shadow-') ||
            className.includes('hover:shadow') ||
            className.includes('hover:border') ||
            className.includes('group');

        if (hasRounded && hasBorder && hasPadding && isCardVisual) {
            if (
                !['BUTTON', 'INPUT', 'SELECT', 'TEXTAREA', 'LABEL', 'SPAN', 'IMG', 'P', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6'].includes(
                    cur.tagName,
                )
            ) {
                const rect = cur.getBoundingClientRect();
                // Ensure realistic card size and not the full viewport
                if (rect.width >= 160 && rect.height >= 55 && rect.height < window.innerHeight * 0.85) {
                    return cur;
                }
            }
        }

        cur = cur.parentElement;
    }

    return null;
}

/**
 * Cleanly extracts a complete, natural narrative from a card container without skipping any content.
 */
function extractCardText(cardEl: HTMLElement): string {
    const explicit = cardEl.getAttribute('data-tts-text');
    if (explicit) return cleanText(explicit);

    // Clone card to safely inspect text without modifying DOM
    const clone = cardEl.cloneNode(true) as HTMLElement;

    // Remove buttons, audio buttons, bookmark buttons, style, script, and hidden elements
    clone.querySelectorAll(
        'button, [role="button"], [aria-hidden="true"], [data-no-tts], svg, style, script',
    ).forEach((n) => n.remove());

    // Replace images with alt text if meaningful
    clone.querySelectorAll('img').forEach((img) => {
        const alt = img.getAttribute('alt');
        if (alt && !/logo/i.test(alt)) {
            img.replaceWith(document.createTextNode(` ${alt} `));
        } else {
            img.remove();
        }
    });

    // Walk all visible leaf text nodes in document order so nothing is skipped
    const segments: string[] = [];
    const walk = (node: Node) => {
        if (node.nodeType === Node.TEXT_NODE) {
            const val = cleanText(node.textContent || '');
            if (val && !/^[-—•*._★⭐\s]+$/.test(val)) {
                if (segments.length === 0 || segments[segments.length - 1] !== val) {
                    segments.push(val);
                }
            }
        } else if (node.nodeType === Node.ELEMENT_NODE) {
            const el = node as HTMLElement;
            if (el.getAttribute('aria-hidden') === 'true' || (el.offsetParent === null && el.tagName !== 'BODY')) {
                return;
            }
            for (let i = 0; i < el.childNodes.length; i++) {
                walk(el.childNodes[i]);
            }
        }
    };

    walk(clone);

    if (segments.length === 0) {
        return cleanText(cardEl.innerText || '');
    }

    let joined = segments.join('. ').replace(/\.\s*\.+/g, '.').replace(/\.\s*,/g, ',');

    const cardType = cardEl.getAttribute('data-tts-card') || '';
    if (cardType === 'job' || /lowongan|posisi|pekerjaan/i.test(cardEl.className) || cardEl.querySelector('[href*="/jobs/"]') !== null) {
        if (!/^lowongan/i.test(joined)) {
            joined = `Lowongan: ${joined}`;
        }
    } else if (cardType === 'notification' || /notif/i.test(cardEl.className)) {
        if (!/^notifikasi/i.test(joined)) {
            joined = `Notifikasi: ${joined}`;
        }
    }

    return joined.length > 800 ? `${joined.slice(0, 800)}...` : joined;
}

/**
 * Intelligent readable text extractor from any clicked/focused DOM element.
 */
function extractReadableContent(el: HTMLElement | null): ExtractedContent | null {
    if (!el || !(el instanceof HTMLElement)) return null;

    // Ignore toolbar itself and elements explicitly marked to skip TTS
    if (el.closest('[data-accessibility-toolbar]') || el.closest('[data-no-tts]')) {
        return null;
    }

    // Ignore invisible or hidden elements
    if (el.getAttribute('aria-hidden') === 'true' || el.offsetParent === null && el.tagName !== 'BODY') {
        return null;
    }

    // 0. CARD DETECTION FIRST:
    // If element is a card or inside a card (job, candidate, application, notification, stat card),
    // target the ENTIRE CARD as one cohesive entity!
    const card = findCardContainer(el);
    if (card) {
        const cardText = extractCardText(card);
        if (cardText) {
            return {
                text: cardText,
                element: card,
            };
        }
    }

    // Ignore raw SVGs and paths, let parent interactive element be selected
    if (el.tagName.toLowerCase() === 'svg' || el.tagName.toLowerCase() === 'path') {
        const interactiveParent = el.closest('button, a, [role="button"]') as HTMLElement | null;
        if (interactiveParent) {
            return extractReadableContent(interactiveParent);
        }
        return null;
    }

    // 1. Button or role="button"
    const buttonParent = (el.tagName === 'BUTTON' || el.getAttribute('role') === 'button'
        ? el
        : el.closest('button, [role="button"]')) as HTMLElement | null;

    if (buttonParent && !buttonParent.closest('[data-accessibility-toolbar]')) {
        const label =
            buttonParent.getAttribute('aria-label') ||
            buttonParent.getAttribute('title') ||
            buttonParent.innerText ||
            buttonParent.textContent ||
            '';
        const cleaned = cleanText(label);
        if (cleaned) {
            const prefix = /^tombol/i.test(cleaned) ? '' : 'Tombol ';
            return {
                text: `${prefix}${cleaned}`,
                element: buttonParent,
            };
        }
    }

    // 2. Anchor link
    const linkParent = (el.tagName === 'A' ? el : el.closest('a')) as HTMLElement | null;
    if (linkParent && !linkParent.closest('[data-accessibility-toolbar]')) {
        const label =
            linkParent.getAttribute('aria-label') ||
            linkParent.getAttribute('title') ||
            linkParent.innerText ||
            linkParent.textContent ||
            '';
        const cleaned = cleanText(label);
        if (cleaned) {
            const prefix = /^tautan/i.test(cleaned) ? '' : 'Tautan ';
            return {
                text: `${prefix}${cleaned}`,
                element: linkParent,
            };
        }
    }

    // 3. Form Inputs, Select, Textarea
    const tag = el.tagName.toUpperCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
        const inputEl = el as HTMLInputElement;
        const inputType = (inputEl.type || '').toLowerCase();

        if (inputType === 'checkbox') {
            const label =
                inputEl.getAttribute('aria-label') ||
                inputEl.closest('label')?.innerText ||
                '';
            const checkedState = inputEl.checked ? 'Centang' : 'Belum dicentang';
            return {
                text: cleanText(`Kotak centang ${label}. Status: ${checkedState}`),
                element: inputEl,
            };
        }

        if (inputType === 'radio') {
            const label =
                inputEl.getAttribute('aria-label') ||
                inputEl.closest('label')?.innerText ||
                '';
            const checkedState = inputEl.checked ? 'Dipilih' : 'Tidak dipilih';
            return {
                text: cleanText(`Pilihan radio ${label}. Status: ${checkedState}`),
                element: inputEl,
            };
        }

        if (inputType === 'submit' || inputType === 'button') {
            return {
                text: `Tombol ${inputEl.value || 'Kirim'}`,
                element: inputEl,
            };
        }

        const placeholder = inputEl.getAttribute('placeholder') || '';
        const ariaLabel = inputEl.getAttribute('aria-label') || '';
        const id = inputEl.id;
        const linkedLabel = id ? document.querySelector(`label[for="${id}"]`)?.textContent : '';
        const parentLabel = inputEl.closest('label')?.textContent || '';
        const labelText = cleanText(ariaLabel || linkedLabel || parentLabel || placeholder || inputType || 'isian');

        return {
            text: `Kolom input: ${labelText}${inputEl.value ? `. Terisi: ${inputEl.value}` : ''}`,
            element: inputEl,
        };
    }

    // 4. Image with alt or title
    if (tag === 'IMG') {
        const alt = el.getAttribute('alt') || el.getAttribute('title');
        if (alt && alt.trim()) {
            return {
                text: `Gambar: ${cleanText(alt)}`,
                element: el,
            };
        }
    }

    // 5. Headings (h1 - h6)
    if (/^H[1-6]$/.test(tag) || el.getAttribute('role') === 'heading') {
        const text = cleanText(el.innerText || el.textContent || '');
        if (text) {
            return {
                text: text,
                element: el,
            };
        }
    }

    // 6. Table cell (th, td)
    if (tag === 'TH' || tag === 'TD') {
        const text = cleanText(el.innerText || el.textContent || '');
        if (text) {
            return {
                text: text,
                element: el,
            };
        }
    }

    // 7. Paragraphs, List items, Blockquotes, Spans/Badges
    if (['P', 'LI', 'BLOCKQUOTE', 'LABEL', 'SPAN', 'STRONG', 'EM', 'B', 'I'].includes(tag)) {
        const fullText = cleanText(el.innerText || el.textContent || '');
        if (fullText && fullText.length > 0 && !/^[-—•*._\s]+$/.test(fullText)) {
            const truncated = fullText.length > 250 ? `${fullText.slice(0, 250)}...` : fullText;
            return {
                text: truncated,
                element: el,
            };
        }
    }

    // 8. Generic Divs / Containers with concise text
    if (['DIV', 'SECTION', 'ASIDE'].includes(tag)) {
        const raw = cleanText(el.innerText || el.textContent || '');
        if (raw && raw.length > 0 && raw.length <= 150 && !/^[-—•*._\s]+$/.test(raw)) {
            return {
                text: raw,
                element: el,
            };
        }
    }

    return null;
}

export function useTTS({ enabled, rate = 1.0, lang = 'id-ID', voiceURI }: UseTTSOptions) {
    const currentHighlightRef = useRef<HTMLElement | null>(null);
    const isSpeakingRef = useRef(false);
    const lastSpokenTextRef = useRef('');
    const lastSpokenElRef = useRef<HTMLElement | null>(null);

    // Explore-by-touch / Double-Click pattern tracker:
    // Click 1: Read aloud & Highlight element (action prevented)
    // Click 2 (within 6s): Execute button/link/card action!
    const activeSelectedElRef = useRef<HTMLElement | null>(null);
    const selectionTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const clearHighlight = useCallback(() => {
        if (currentHighlightRef.current) {
            currentHighlightRef.current.classList.remove('tts-reading-highlight');
            currentHighlightRef.current = null;
        }
    }, []);

    const setHighlight = useCallback((el: HTMLElement) => {
        if (currentHighlightRef.current && currentHighlightRef.current !== el) {
            currentHighlightRef.current.classList.remove('tts-reading-highlight');
        }
        currentHighlightRef.current = el;
        el.classList.add('tts-reading-highlight');
    }, []);

    const clearSelectionTimeout = useCallback(() => {
        if (selectionTimeoutRef.current) {
            clearTimeout(selectionTimeoutRef.current);
            selectionTimeoutRef.current = null;
        }
    }, []);

    const getBestVoice = useCallback((): SpeechSynthesisVoice | null => {
        if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
        const voices = window.speechSynthesis.getVoices();
        if (!voices || voices.length === 0) return null;

        // 1. User explicit voice preference (if selected from toolbar)
        if (voiceURI && voiceURI !== 'auto') {
            const chosen = voices.find((v) => v.voiceURI === voiceURI || v.name === voiceURI);
            if (chosen) return chosen;
        }

        // 2. High-quality Indonesian Natural / Online Neural voice
        const idNatural = voices.find(
            (v) =>
                (v.lang.toLowerCase().startsWith('id') || v.name.toLowerCase().includes('indonesia')) &&
                (v.name.includes('Natural') || v.name.includes('Online') || v.name.includes('Google') || v.name.includes('Neural')),
        );
        if (idNatural) return idNatural;

        // 3. Any Indonesian voice
        const anyId = voices.find(
            (v) => v.lang.toLowerCase().startsWith('id') || v.name.toLowerCase().includes('indonesia'),
        );
        if (anyId) return anyId;

        // 4. English Natural Neural voice (excellent pronunciation of IT, job titles, and bilingual text)
        const enNatural = voices.find(
            (v) =>
                v.lang.toLowerCase().startsWith('en') &&
                (v.name.includes('Natural') || v.name.includes('Online') || v.name.includes('Google') || v.name.includes('Neural')),
        );
        if (enNatural) return enNatural;

        // 5. Default browser voice
        return voices.find((v) => v.default) || voices[0] || null;
    }, [voiceURI]);

    const stop = useCallback(() => {
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
            window.speechSynthesis.cancel();
        }
        clearHighlight();
        isSpeakingRef.current = false;
    }, [clearHighlight]);

    const speak = useCallback(
        (text: string, targetEl?: HTMLElement | null) => {
            if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
            if (!text || !text.trim()) return;

            const trimmed = cleanText(text);
            if (!trimmed) return;

            // Immediately cancel previous utterance
            window.speechSynthesis.cancel();
            clearHighlight();

            const utterance = new SpeechSynthesisUtterance(trimmed);
            utterance.rate = rate;
            utterance.volume = 1.0;

            const voice = getBestVoice();
            if (voice) {
                utterance.voice = voice;
                // If user selected an English natural voice, adapt language tag
                if (voice.lang.toLowerCase().startsWith('en')) {
                    utterance.lang = voice.lang;
                } else {
                    utterance.lang = 'id-ID';
                }
            } else {
                utterance.lang = lang;
            }

            utterance.onstart = () => {
                isSpeakingRef.current = true;
                if (targetEl && targetEl.isConnected) {
                    setHighlight(targetEl);
                }
            };

            utterance.onend = () => {
                isSpeakingRef.current = false;
                clearHighlight();
            };

            utterance.onerror = () => {
                isSpeakingRef.current = false;
                clearHighlight();
            };

            lastSpokenTextRef.current = trimmed;
            lastSpokenElRef.current = targetEl || null;

            window.speechSynthesis.speak(utterance);
        },
        [clearHighlight, getBestVoice, lang, rate, setHighlight],
    );

    // Expose programmatic speak helper on window for direct component calls (e.g., Notification speech)
    useEffect(() => {
        if (typeof window !== 'undefined') {
            (window as any).profabelSpeak = (text: string, targetEl?: HTMLElement | null) => {
                if (enabled) {
                    speak(text, targetEl);
                }
            };
        }
        return () => {
            if (typeof window !== 'undefined') {
                delete (window as any).profabelSpeak;
            }
        };
    }, [enabled, speak]);

    // 1. Page Navigation Announcer (Inertia.js Router) with 750ms intentional delay
    useEffect(() => {
        if (!enabled) return;

        const unbind = router.on('navigate', () => {
            stop();
            activeSelectedElRef.current = null;
            clearSelectionTimeout();

            // 350ms responsive delay so page DOM is mounted and audio plays promptly
            const timer = setTimeout(() => {
                if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
                    window.speechSynthesis.resume();
                }

                const heading = document.querySelector('main h1, h1, [role="main"] h1');
                const rawTitle =
                    heading?.textContent?.trim() ||
                    document.title?.replace(/[-|]\s*Profabel.*$/i, '').trim() ||
                    'Halaman baru';
                const pageTitle = cleanText(rawTitle);

                speak(`Membuka halaman ${pageTitle}`);
            }, 350);

            return () => clearTimeout(timer);
        });

        return () => {
            unbind();
        };
    }, [enabled, speak, stop, clearSelectionTimeout]);

    // 2. Interactive Click Capture (2x Click Pattern: 1x to read, 2x to execute)
    useEffect(() => {
        if (!enabled) {
            stop();
            activeSelectedElRef.current = null;
            clearSelectionTimeout();
            return;
        }

        const handleClickCapture = (e: MouseEvent) => {
            const target = e.target as HTMLElement | null;
            if (!target) return;

            // 1. Never intercept toolbar buttons or controls marked data-no-tts
            if (target.closest('[data-accessibility-toolbar]') || target.closest('[data-no-tts]')) {
                return;
            }

            // 2. Identify if target belongs to a card or actionable element (button, link, input)
            const card = findCardContainer(target);
            const actionable =
                card ||
                (target.closest(
                    'button, a[href], input, select, textarea, [role="button"], [role="link"], [role="checkbox"], [role="radio"]',
                ) as HTMLElement | null);

            if (actionable) {
                // Check if this actionable item was ALREADY selected and read -> CLICK 2 (EXECUTE ACTION!)
                if (activeSelectedElRef.current === actionable) {
                    activeSelectedElRef.current = null;
                    clearSelectionTimeout();
                    // Allow the click to proceed naturally to trigger React's onClick or Link navigation!
                    return;
                }

                // First click on this actionable item -> CLICK 1 (READ ALOUD & HIGHLIGHT ONLY)
                e.preventDefault();
                e.stopPropagation();
                e.stopImmediatePropagation();

                activeSelectedElRef.current = actionable;

                // Auto-reset selection after 6 seconds if user doesn't click again
                clearSelectionTimeout();
                selectionTimeoutRef.current = setTimeout(() => {
                    activeSelectedElRef.current = null;
                }, 6000);

                const extracted = extractReadableContent(target);
                if (extracted && extracted.text) {
                    speak(extracted.text, extracted.element);
                }
                return;
            }

            // 3. For non-actionable elements (plain text, headings, badges, table cells)
            const extracted = extractReadableContent(target);
            if (extracted && extracted.text) {
                activeSelectedElRef.current = null;
                clearSelectionTimeout();
                speak(extracted.text, extracted.element);
            }
        };

        const handleFocusIn = (e: FocusEvent) => {
            const target = e.target as HTMLElement | null;
            if (!target || target.closest('[data-accessibility-toolbar]')) return;

            const extracted = extractReadableContent(target);
            if (extracted && extracted.text) {
                speak(extracted.text, extracted.element);
            }
        };

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                stop();
                activeSelectedElRef.current = null;
                clearSelectionTimeout();
            }
        };

        // Capture phase for click ensures we intercept before React's onClick or native link navigation!
        document.addEventListener('click', handleClickCapture, { capture: true });
        document.addEventListener('focusin', handleFocusIn, { passive: true });
        window.addEventListener('keydown', handleKeyDown);

        return () => {
            document.removeEventListener('click', handleClickCapture, { capture: true });
            document.removeEventListener('focusin', handleFocusIn);
            window.removeEventListener('keydown', handleKeyDown);
            clearSelectionTimeout();
            stop();
        };
    }, [enabled, speak, stop, clearSelectionTimeout]);

    return {
        speak,
        stop,
        isSpeaking: isSpeakingRef.current,
    };
}
