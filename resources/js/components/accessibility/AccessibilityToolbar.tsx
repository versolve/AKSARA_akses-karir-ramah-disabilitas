import { Button } from '@/components/ui/button';
import { TextScaleSelector } from './TextScaleSelector';
import { Contrast, Volume2, X, Sun, Moon } from 'lucide-react';
import { useEffect, useRef, useState, useCallback, type ReactElement } from 'react';
import { useAppearance } from '@/hooks/use-appearance';
import { useTTS } from '@/hooks/use-tts';

type ScaleValue = 80 | 90 | 100 | 110 | 125;

interface AccessibilityToolbarProps {
    variant?: 'floating' | 'header';
    showMovedNotice?: boolean;
    headerTone?: 'auto' | 'dark';
}

function AccessibilityFigureIcon({ className }: { className?: string }): ReactElement {
    return (
        <svg
            viewBox="0 0 24 24"
            fill="currentColor"
            className={className}
            aria-hidden="true"
        >
            <circle cx="12" cy="5" r="2.1" />
            <path d="M4.2 9.4c0-.66.54-1.2 1.2-1.2h13.2c.66 0 1.2.54 1.2 1.2s-.54 1.2-1.2 1.2h-4.3v3.5l2.25 6.05a1.15 1.15 0 1 1-2.16.8L12.6 16h-1.2l-1.79 4.95a1.15 1.15 0 1 1-2.16-.8L9.7 14.1v-3.5H5.4c-.66 0-1.2-.54-1.2-1.2Z" />
        </svg>
    );
}

export function AccessibilityToolbar({
    variant = 'floating',
    showMovedNotice = false,
    headerTone = 'auto',
}: AccessibilityToolbarProps = {}): ReactElement {
    const isHeader = variant === 'header';
    const isDarkHeader = isHeader && headerTone === 'dark';
    const containerRef = useRef<HTMLDivElement>(null);
    const { resolvedAppearance, updateAppearance } = useAppearance();
    const [showMovedNoticeBanner, setShowMovedNoticeBanner] = useState<boolean>(
        Boolean(isHeader && showMovedNotice),
    );

    const [textScale, setTextScale] = useState<number>(() => {
        if (typeof window === 'undefined') return 100;
        const stored = localStorage.getItem('prosera-text-scale');
        return stored ? Number.parseInt(stored, 10) : 100;
    });

    const [highContrast, setHighContrast] = useState<boolean>(() => {
        if (typeof window === 'undefined') return false;
        return localStorage.getItem('prosera-high-contrast') === 'true';
    });

    const [showSettings, setShowSettings] = useState<boolean>(false);

    const [ttsEnabled, setTtsEnabled] = useState<boolean>(() => {
        if (typeof window === 'undefined') return false;
        return localStorage.getItem('prosera-tts-enabled') === 'true';
    });

    const [ttsRate, setTtsRate] = useState<number>(() => {
        if (typeof window === 'undefined') return 1.0;
        const stored = localStorage.getItem('prosera-tts-rate');
        return stored ? Number.parseFloat(stored) : 1.0;
    });

    const [selectedVoice, setSelectedVoice] = useState<string>(() => {
        if (typeof window === 'undefined') return 'auto';
        return localStorage.getItem('prosera-tts-voice') || 'auto';
    });

    const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);

    const { speak, stop } = useTTS({
        enabled: ttsEnabled,
        rate: ttsRate,
        voiceURI: selectedVoice,
    });

    // Populate installed browser voices (Indonesian & high quality English)
    useEffect(() => {
        if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

        const loadVoices = () => {
            const allVoices = window.speechSynthesis.getVoices();
            if (!allVoices || allVoices.length === 0) return;

            const relevant = allVoices.filter((v) => {
                const lang = v.lang.toLowerCase();
                const isId = lang.startsWith('id') || v.name.toLowerCase().includes('indonesia');
                const isEn = lang.startsWith('en') && (
                    v.name.includes('Natural') ||
                    v.name.includes('Online') ||
                    v.name.includes('Google') ||
                    v.default
                );
                return isId || isEn;
            });

            setAvailableVoices(relevant);
        };

        loadVoices();
        window.speechSynthesis.onvoiceschanged = loadVoices;

        return () => {
            if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
                window.speechSynthesis.onvoiceschanged = null;
            }
        };
    }, []);

    const applyFontScale = useCallback((scale: number): void => {
        document.documentElement.style.setProperty(
            '--font-scale',
            `${scale / 100}`,
        );
        localStorage.setItem('prosera-text-scale', String(scale));
        setTextScale(scale);
    }, []);

    const toggleHighContrast = useCallback(() => {
        const newValue = !highContrast;
        if (newValue) {
            document.body.classList.add('high-contrast');
            document.body.setAttribute('data-contrast-theme', resolvedAppearance);
        } else {
            document.body.classList.remove('high-contrast');
            document.body.removeAttribute('data-contrast-theme');
        }
        localStorage.setItem('prosera-high-contrast', String(newValue));
        setHighContrast(newValue);
    }, [highContrast, resolvedAppearance]);

    const toggleTts = useCallback(() => {
        const newValue = !ttsEnabled;
        localStorage.setItem('prosera-tts-enabled', String(newValue));
        setTtsEnabled(newValue);

        if (newValue) {
            const heading = document.querySelector('main h1, h1, [role="main"] h1');
            const pageTitle =
                heading?.textContent?.trim() ||
                document.title?.replace(/[-|]\s*Prosera.*$/i, '').trim() ||
                'Prosera';
            speak(
                `Fitur Text-to-Speech aktif. Mode 2 kali klik diaktifkan. Klik 1 kali untuk mendengarkan, klik ke-2 kali untuk aksi tombol atau kartu. Halaman: ${pageTitle}. Tekan Escape untuk berhenti.`,
            );
        } else {
            stop();
        }
    }, [ttsEnabled, speak, stop]);

    const updateTtsRate = useCallback((rate: number) => {
        setTtsRate(rate);
        localStorage.setItem('prosera-tts-rate', String(rate));
    }, []);

    const updateTtsVoice = useCallback((uri: string) => {
        setSelectedVoice(uri);
        localStorage.setItem('prosera-tts-voice', uri);
        setTimeout(() => {
            speak('Pilihan suara berhasil diubah');
        }, 150);
    }, [speak]);

    useEffect(() => {
        applyFontScale(textScale);
    }, [textScale, applyFontScale]);

    useEffect(() => {
        if (highContrast) {
            document.body.classList.add('high-contrast');
            document.body.setAttribute('data-contrast-theme', resolvedAppearance);
        } else {
            document.body.classList.remove('high-contrast');
            document.body.removeAttribute('data-contrast-theme');
        }
    }, [highContrast, resolvedAppearance]);

    useEffect(() => {
        setShowMovedNoticeBanner(Boolean(isHeader && showMovedNotice));
    }, [isHeader, showMovedNotice]);

    useEffect(() => {
        if (!showMovedNoticeBanner) return;

        const dismissNotice = () => setShowMovedNoticeBanner(false);
        window.addEventListener('click', dismissNotice, { capture: true, once: true });
        return () => window.removeEventListener('click', dismissNotice, true);
    }, [showMovedNoticeBanner]);

    // Tutup panel jika klik di luar atau menekan Escape saat ditempatkan di header
    useEffect(() => {
        if (!showSettings) return;

        const handlePointerDown = (e: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setShowSettings(false);
            }
        };
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setShowSettings(false);
            }
        };

        document.addEventListener('mousedown', handlePointerDown);
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('mousedown', handlePointerDown);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [showSettings]);

    const idVoices = availableVoices.filter(
        (v) => v.lang.toLowerCase().startsWith('id') || v.name.toLowerCase().includes('indonesia'),
    );
    const enVoices = availableVoices.filter((v) => v.lang.toLowerCase().startsWith('en'));

    return (
        <div
            ref={containerRef}
            className={isHeader ? 'relative inline-flex items-center' : 'fixed right-6 bottom-[calc(var(--seeker-nav-height,0px)_+_1.5rem)] z-50'}
            data-accessibility-toolbar="true"
        >
            {!showSettings || isHeader ? (
                <button
                    type="button"
                    onClick={() => {
                        setShowMovedNoticeBanner(false);
                        setShowSettings((prev) => !prev);
                    }}
                    aria-label="Buka preferensi aksesibilitas"
                    aria-expanded={showSettings}
                    title="Preferensi Aksesibilitas"
                    className={
                        isHeader
                            ? isDarkHeader
                                ? `relative flex h-10 w-10 items-center justify-center rounded-full transition hover:bg-white/12 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA] ${
                                      showMovedNoticeBanner && !showSettings
                                          ? 'bg-white/15 text-white ring-2 ring-white/40'
                                          : 'text-white'
                                  }`
                                : `relative flex h-10 w-10 items-center justify-center rounded-full transition hover:bg-slate-100 dark:hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                                      showMovedNoticeBanner && !showSettings
                                          ? 'bg-[#EEF2FF] text-[#1D4ED8] ring-2 ring-[#1D4ED8]/35 dark:bg-[#172554] dark:text-[#60A5FA] dark:ring-[#60A5FA]/40'
                                          : 'text-[#111827] dark:text-slate-200'
                                  }`
                            : 'relative flex items-center justify-center rounded-full bg-brand-cta text-white shadow-xl ring-2 ring-white transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA] active:scale-95'
                    }
                    style={isHeader ? undefined : { width: '56px', height: '56px' }}
                >
                    <AccessibilityFigureIcon className={isHeader ? 'h-5 w-5' : 'h-7 w-7'} />
                    {isHeader && showMovedNoticeBanner && !showSettings && !ttsEnabled && (
                        <span
                            aria-hidden="true"
                            className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#1D4ED8] dark:bg-[#60A5FA]"
                        />
                    )}
                    {ttsEnabled && (
                        <span
                            className={
                                isHeader
                                    ? 'absolute right-1.5 top-1.5 flex h-2.5 w-2.5'
                                    : 'absolute -top-1 -right-1 flex h-4 w-4'
                            }
                            title="Mode suara TTS aktif"
                        >
                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                            <span
                                className={
                                    isHeader
                                        ? 'relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400 border border-[#0F172A]'
                                        : 'relative inline-flex h-4 w-4 rounded-full bg-emerald-500 border-2 border-white dark:border-[#0A0F1A]'
                                }
                            />
                        </span>
                    )}
                </button>
            ) : null}

            {isHeader && showMovedNoticeBanner && !showSettings && (
                <div
                    role="status"
                    aria-live="polite"
                    className="absolute -right-20 sm:right-0 top-full mt-2.5 z-40 w-[min(85vw,270px)] rounded-xl border border-[#2563EB]/35 bg-[#0F172A] p-3 text-white shadow-lg dark:border-[#60A5FA]/35 dark:bg-[#172554]"
                >
                    <span
                        aria-hidden="true"
                        className="absolute right-[5.9rem] sm:right-3.5 -top-1.5 h-3 w-3 rotate-45 border-l border-t border-[#2563EB]/35 bg-[#0F172A] dark:border-[#60A5FA]/35 dark:bg-[#172554]"
                    />
                    <div className="relative flex items-start gap-2.5">
                        <p className="text-xs leading-snug text-white/95">
                            Tombol aksesibilitas dipindah ke header agar tidak menutupi tombol kirim pesan.
                        </p>
                        <button
                            type="button"
                            onClick={() => setShowMovedNoticeBanner(false)}
                            aria-label="Tutup pemberitahuan aksesibilitas"
                            title="Tutup"
                            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-white/80 transition hover:bg-white/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
                        >
                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                    </div>
                </div>
            )}

            {showSettings && (
                <div
                    role="dialog"
                    aria-label="Preferensi aksesibilitas"
                    className={
                        isHeader
                            ? 'fixed inset-x-4 top-[4.25rem] sm:inset-x-auto sm:absolute sm:right-0 sm:top-full sm:mt-2.5 z-50 sm:w-[min(92vw,360px)] rounded-2xl border border-[#D1D5DB] bg-white p-6 text-left text-[#111827] shadow-2xl dark:border-[#2B3750] dark:bg-[#131B2E] dark:text-white max-h-[82vh] overflow-y-auto'
                            : 'w-[calc(100vw-3rem)] max-w-sm rounded-2xl border border-[#D1D5DB] bg-white p-6 text-left text-[#111827] shadow-2xl dark:border-[#2B3750] dark:bg-[#131B2E] dark:text-white max-h-[min(90vh,calc(100dvh_-_var(--seeker-nav-height,0px)_-_3rem))] overflow-y-auto'
                    }
                >
                    <div className="mb-4 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <h3 className="text-lg font-semibold text-[#111827] dark:text-white">
                                Aksesibilitas
                            </h3>
                            {ttsEnabled && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
                                    <Volume2 className="h-3 w-3" /> Suara Aktif
                                </span>
                            )}
                        </div>
                        <button
                            type="button"
                            onClick={() => setShowSettings(false)}
                            aria-label="Tutup preferensi"
                            className="flex items-center justify-center rounded-full hover:bg-[#EEF2FF] dark:hover:bg-[#1B253B] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                            style={{ minWidth: '44px', minHeight: '44px' }}
                        >
                            <X className="h-5 w-5" aria-hidden="true" />
                        </button>
                    </div>

                    {/* Mode Tampilan */}
                    <div className="mb-4">
                        <span className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                            Mode Tampilan
                        </span>
                        <div className="grid grid-cols-2 gap-2">
                            <Button
                                type="button"
                                variant={resolvedAppearance === 'light' ? 'default' : 'outline'}
                                onClick={() => updateAppearance('light')}
                                aria-pressed={resolvedAppearance === 'light'}
                                className="w-full justify-center"
                                style={{ minHeight: '38px' }}
                            >
                                <Sun className="mr-1.5 h-4 w-4 text-amber-500" />
                                Terang
                            </Button>
                            <Button
                                type="button"
                                variant={resolvedAppearance === 'dark' ? 'default' : 'outline'}
                                onClick={() => updateAppearance('dark')}
                                aria-pressed={resolvedAppearance === 'dark'}
                                className="w-full justify-center"
                                style={{ minHeight: '38px' }}
                            >
                                <Moon className="mr-1.5 h-4 w-4 text-sky-500 dark:text-[#38BDF8]" />
                                Gelap
                            </Button>
                        </div>
                    </div>

                    {/* Ukuran Teks */}
                    <div className="mb-4">
                        <span
                            className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300"
                            id="text-scale-label"
                        >
                            Ukuran Teks
                        </span>
                        <TextScaleSelector
                            currentScale={textScale as ScaleValue}
                            onUpdate={(scale) => applyFontScale(scale)}
                        />
                    </div>

                    {/* Text-to-Speech */}
                    <div className="mb-4 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-900/50 space-y-3">
                        <div className="flex items-center justify-between">
                            <span className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                                Text-to-Speech (Suara)
                            </span>
                            {ttsEnabled && (
                                <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                                    ON
                                </span>
                            )}
                        </div>
                        <Button
                            type="button"
                            variant={ttsEnabled ? 'default' : 'outline'}
                            onClick={toggleTts}
                            aria-pressed={ttsEnabled}
                            style={{ minHeight: '40px' }}
                            className={`w-full justify-center font-medium ${
                                ttsEnabled ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : ''
                            }`}
                        >
                            <Volume2
                                className={`mr-2 h-4 w-4 ${ttsEnabled ? 'animate-pulse' : ''}`}
                                aria-hidden="true"
                            />
                            {ttsEnabled ? 'Matikan Suara (TTS)' : 'Aktifkan Suara (TTS)'}
                        </Button>

                        {ttsEnabled && (
                            <div className="space-y-3 border-t border-slate-200/60 pt-3 dark:border-slate-700/60">
                                {/* Pilihan Karakter Suara */}
                                <div className="space-y-1.5">
                                    <label htmlFor="tts-voice-select" className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                                        Pilihan Suara (Indonesia & Inggris):
                                    </label>
                                    <select
                                        id="tts-voice-select"
                                        value={selectedVoice}
                                        onChange={(e) => updateTtsVoice(e.target.value)}
                                        aria-label="Pilih karakter suara pembaca"
                                        className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-800 outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white cursor-pointer"
                                    >
                                        <option value="auto">✨ Rekomendasi Otomatis (Natural AI)</option>
                                        {idVoices.length > 0 && (
                                            <optgroup label="Bahasa Indonesia">
                                                {idVoices.map((v) => (
                                                    <option key={v.voiceURI || v.name} value={v.voiceURI || v.name}>
                                                        🇮🇩 {v.name.replace(/Microsoft |Google |Online \(Natural\) - |\(Indonesia\)/g, '').trim() || v.name}
                                                    </option>
                                                ))}
                                            </optgroup>
                                        )}
                                        {enVoices.length > 0 && (
                                            <optgroup label="Bilingual / English (Istilah Tech & Karir)">
                                                {enVoices.map((v) => (
                                                    <option key={v.voiceURI || v.name} value={v.voiceURI || v.name}>
                                                        🇬🇧/🇺🇸 {v.name.replace(/Microsoft |Google |Online \(Natural\) - |\(United States\)|\(United Kingdom\)/g, '').trim() || v.name}
                                                    </option>
                                                ))}
                                            </optgroup>
                                        )}
                                    </select>
                                </div>

                                {/* Kecepatan Bicara */}
                                <div className="flex items-center justify-between pt-1">
                                    <span className="text-xs text-slate-600 dark:text-slate-400">
                                        Kecepatan Bicara:
                                    </span>
                                    <div className="flex items-center gap-1">
                                        {[
                                            { label: '0.8x', val: 0.8 },
                                            { label: '1.0x', val: 1.0 },
                                            { label: '1.2x', val: 1.25 },
                                        ].map((item) => (
                                            <button
                                                key={item.label}
                                                type="button"
                                                onClick={() => updateTtsRate(item.val)}
                                                className={`rounded-md px-2 py-1 text-[11px] font-semibold transition ${
                                                    ttsRate === item.val
                                                        ? 'bg-emerald-600 text-white shadow-xs'
                                                        : 'bg-white text-slate-600 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-300'
                                                }`}
                                            >
                                                {item.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Petunjuk Navigasi 2x Klik */}
                                <div className="rounded-lg bg-emerald-50/80 p-2.5 text-[11px] leading-relaxed text-emerald-950 dark:bg-emerald-950/40 dark:text-emerald-200 border border-emerald-200/60 dark:border-emerald-900/50">
                                    <p className="font-semibold mb-0.5">📌 Navigasi Aksesibel (2x Klik):</p>
                                    <ul className="list-disc list-inside space-y-0.5 text-[10.5px] opacity-90">
                                        <li><strong>Klik ke-1:</strong> Membacakan suara & menyorot kartu/tombol.</li>
                                        <li><strong>Klik ke-2:</strong> Menjalankan aksi tombol atau membuka lowongan.</li>
                                        <li>Tekan <kbd className="rounded border border-emerald-300 bg-white px-1 py-0.2 text-[9px] font-mono text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200">Esc</kbd> untuk hening seketika.</li>
                                    </ul>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Kontras Tinggi */}
                    <div>
                        <div className="mb-2 flex items-center justify-between">
                            <span className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                                Kontras Tinggi
                            </span>
                            {highContrast && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-semibold text-blue-800 dark:bg-blue-900/60 dark:text-blue-300">
                                    {resolvedAppearance === 'dark' ? (
                                        <>
                                            <Moon className="h-3 w-3" /> Mode Gelap
                                        </>
                                    ) : (
                                        <>
                                            <Sun className="h-3 w-3" /> Mode Terang
                                        </>
                                    )}
                                </span>
                            )}
                        </div>
                        <Button
                            type="button"
                            variant={highContrast ? 'default' : 'outline'}
                            onClick={toggleHighContrast}
                            aria-pressed={highContrast}
                            style={{ minHeight: '40px' }}
                            className="w-full justify-center font-medium"
                        >
                            <Contrast
                                className="mr-2 h-4 w-4"
                                aria-hidden="true"
                            />
                            {highContrast ? 'On' : 'Off'}
                        </Button>
                    </div>
                </div>
            )}
        </div>
    );
}
