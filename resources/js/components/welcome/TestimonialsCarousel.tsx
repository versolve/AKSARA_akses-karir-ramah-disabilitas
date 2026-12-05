import { MotionCard, WordReveal } from '@/components/motion/MotionPrimitives';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Quote,
  UserCheck,
} from 'lucide-react';
import { useEffect, useMemo, useState, type ReactElement } from 'react';

interface TestimonialItem {
  id: string;
  name: string;
  initials: string;
  roleTitle: string;
  organization: string;
  audience: 'pelamar' | 'perusahaan';
  contextBadge: string;
  quote: string;
}

const TESTIMONIALS: TestimonialItem[] = [
  {
    id: 'raka-pratama',
    name: 'Raka Pratama',
    initials: 'RP',
    roleTitle: 'Frontend Engineer',
    organization: 'PT Inklusif Teknologi Nusantara',
    audience: 'pelamar',
    contextBadge: 'Ramah Screen Reader • Remote',
    quote:
      'Filter Ramah Screen Reader dan audit CV ATS di AI Career Assistant sangat membantu saya menemukan posisi yang benar-benar siap menerima alur kerja NVDA hingga akhirnya lolos bekerja.',
  },
  {
    id: 'nadia-kusuma',
    name: 'Nadia Kusuma',
    initials: 'NK',
    roleTitle: 'People & Culture Lead',
    organization: 'PT Nusantara Inklusif Digital',
    audience: 'perusahaan',
    contextBadge: 'Mitra Terverifikasi • 12 Talenta',
    quote:
      'Verifikasi fasilitas kerja dan rincian kebutuhan akomodasi pelamar membuat tim HR kami jauh lebih siap menyiapkan wawancara yang adil tanpa menebak-nebak dari awal.',
  },
  {
    id: 'dimas-saputra',
    name: 'Dimas Saputra',
    initials: 'DS',
    roleTitle: 'Staf Arsip & Administrasi',
    organization: 'CV Sinergi Karya Mandiri',
    audience: 'pelamar',
    contextBadge: 'Akses Kursi Roda • Terverifikasi',
    quote:
      'Saya tidak perlu khawatir soal akses gedung karena setiap lowongan mencantumkan ketersediaan ram dan lift prioritas. Fitur pesan ke rekruter juga memudahkan konfirmasi sebelum wawancara.',
  },
  {
    id: 'sinta-maharani',
    name: 'Sinta Maharani',
    initials: 'SM',
    roleTitle: 'UI/UX Designer',
    organization: 'Studio Ruang Setara',
    audience: 'pelamar',
    contextBadge: 'Komunikasi Tertulis • Hybrid',
    quote:
      'Label komunikasi kerja tertulis membantu saya berkomunikasi secara setara lewat chat dan catatan terstruktur. Proses lamarannya transparan dari awal dikirim hingga jadwal interview.',
  },
  {
    id: 'budiarta-wijaya',
    name: 'Budiarta Wijaya',
    initials: 'BW',
    roleTitle: 'Talent Acquisition Manager',
    organization: 'PT Karya Digital Mandiri',
    audience: 'perusahaan',
    contextBadge: 'Mitra Perusahaan • HR Portal',
    quote:
      'Skor kecocokan kompetensi dan akomodasi mempermudah kami memprioritaskan kandidat potensial. Pengelolaan tahap seleksi pelamar sampai penjadwalan wawancara jadi jauh lebih terukur.',
  },
  {
    id: 'aulia-rahma',
    name: 'Aulia Rahma',
    initials: 'AR',
    roleTitle: 'Junior Data Analyst',
    organization: 'PT Data Cipta Solusi',
    audience: 'pelamar',
    contextBadge: 'Kerja Remote • 100% WFH',
    quote:
      'Analisis kesenjangan keahlian di Prosera menunjukkan skill apa saja yang perlu saya lengkapi sebelum melamar. Dalam tiga minggu setelah memperbarui profil, saya mendapat undangan wawancara.',
  },
];

function getCardsPerSlide(width: number): number {
  if (width >= 1024) return 3;
  if (width >= 640) return 2;
  return 1;
}

export function TestimonialsCarousel(): ReactElement {
  const shouldReduceMotion = useReducedMotion();
  const [cardsPerSlide, setCardsPerSlide] = useState<number>(() =>
    typeof window !== 'undefined' ? getCardsPerSlide(window.innerWidth) : 3,
  );
  const [currentSlide, setCurrentSlide] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [isPausedByUser, setIsPausedByUser] = useState(false);
  const [isHoveredOrFocused, setIsHoveredOrFocused] = useState(false);

  useEffect(() => {
    const handleResize = (): void => {
      setCardsPerSlide(getCardsPerSlide(window.innerWidth));
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const totalSlides = Math.max(1, Math.ceil(TESTIMONIALS.length / cardsPerSlide));
  const safeSlideIndex = currentSlide % totalSlides;

  const visibleTestimonials = useMemo(() => {
    const start = safeSlideIndex * cardsPerSlide;
    return TESTIMONIALS.slice(start, start + cardsPerSlide);
  }, [safeSlideIndex, cardsPerSlide]);

  useEffect(() => {
    if (shouldReduceMotion || isPausedByUser || isHoveredOrFocused || totalSlides <= 1) {
      return;
    }

    const timer = window.setInterval(() => {
      setDirection(1);
      setCurrentSlide((prev) => (prev + 1) % totalSlides);
    }, 6500);

    return () => window.clearInterval(timer);
  }, [shouldReduceMotion, isPausedByUser, isHoveredOrFocused, totalSlides]);

  const handlePrev = (): void => {
    setDirection(-1);
    setCurrentSlide((prev) => (prev - 1 + totalSlides) % totalSlides);
  };

  const handleNext = (): void => {
    setDirection(1);
    setCurrentSlide((prev) => (prev + 1) % totalSlides);
  };

  const handleSelectSlide = (index: number): void => {
    setDirection(index >= safeSlideIndex ? 1 : -1);
    setCurrentSlide(index);
  };

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Testimoni Pelamar Disabilitas dan Perusahaan Mitra"
      onMouseEnter={() => setIsHoveredOrFocused(true)}
      onMouseLeave={() => setIsHoveredOrFocused(false)}
      onFocusCapture={() => setIsHoveredOrFocused(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setIsHoveredOrFocused(false);
        }
      }}
      className="border-t border-[#D1D5DB] bg-brand-section-white py-16 sm:py-22 dark:border-[#2B3750]"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Header + Controls */}
        <div className="flex flex-col justify-between gap-5 mb-10 sm:flex-row sm:items-end">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#1D4ED8] dark:text-[#60A5FA]">
              Suara Komunitas Prosera
            </span>
            <WordReveal
              as="h2"
              className="mt-1 text-2xl font-black text-[#111827] sm:text-3xl dark:text-white"
              segments={[{ text: 'Cerita Nyata Talenta & Mitra Inklusif' }]}
            />
            <p className="mt-2 max-w-2xl text-sm text-[#4B5563] dark:text-slate-300">
              Pengalaman para pelamar, talenta disabilitas, dan perwakilan perusahaan yang membangun proses rekrutmen setara bersama Prosera.
            </p>
          </div>

          {/* Accessible Prev / Pause / Next Controls (min 44x44px) */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsPausedByUser((prev) => !prev)}
              aria-label={isPausedByUser ? 'Lanjutkan putar otomatis testimoni' : 'Jeda putar otomatis testimoni'}
              aria-pressed={isPausedByUser}
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#D1D5DB] bg-[#F4F5F7] text-[#111827] transition hover:border-[#2563EB] hover:bg-[#EEF2FF] hover:text-[#1D4ED8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] cursor-pointer dark:border-[#2B3750] dark:bg-[#131B2E] dark:text-slate-200 dark:hover:border-[#60A5FA]"
              title={isPausedByUser ? 'Putar Otomatis' : 'Jeda Slide'}
            >
              {isPausedByUser ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={handlePrev}
              aria-label="Testimoni sebelumnya"
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#D1D5DB] bg-white text-[#111827] shadow-xs transition hover:border-[#2563EB] hover:bg-[#EEF2FF] hover:text-[#1D4ED8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] cursor-pointer dark:border-[#2B3750] dark:bg-[#131B2E] dark:text-white dark:hover:border-[#60A5FA]"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={handleNext}
              aria-label="Testimoni berikutnya"
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-brand-cta text-white shadow-xs transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] cursor-pointer"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Screen Reader Live Region */}
        <p className="sr-only" aria-live="polite">
          Menampilkan kelompok testimoni {safeSlideIndex + 1} dari {totalSlides}.
        </p>

        {/* Slides Viewport */}
        <div className="overflow-hidden py-1">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={`${safeSlideIndex}-${cardsPerSlide}`}
              initial={
                shouldReduceMotion
                  ? { opacity: 1 }
                  : { opacity: 0, x: direction * 24 }
              }
              animate={{ opacity: 1, x: 0 }}
              exit={
                shouldReduceMotion
                  ? { opacity: 1 }
                  : { opacity: 0, x: direction * -24 }
              }
              transition={{ duration: shouldReduceMotion ? 0 : 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
            >
              {visibleTestimonials.map((item, idx) => {
                const isCompany = item.audience === 'perusahaan';

                return (
                  <MotionCard key={item.id} index={idx} immediate className="h-full">
                    <article
                      data-tts-card="testimonial"
                      data-tts-text={`Testimoni dari ${item.name}, ${item.roleTitle} di ${item.organization}. ${item.quote}`}
                      className="flex h-full flex-col justify-between rounded-2xl border border-[#D1D5DB] bg-[#F4F5F7]/75 p-6 shadow-xs transition hover:border-[#2563EB] hover:bg-white hover:shadow-md dark:border-[#2B3750] dark:bg-[#131B2E] dark:hover:border-[#60A5FA]"
                    >
                      <div>
                        {/* Top Row: Quote Icon + Audience Role Badge */}
                        <div className="flex items-center justify-between gap-2 mb-4">
                          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#1D4ED8] dark:bg-[#172554] dark:text-[#60A5FA]">
                            <Quote className="h-4 w-4" aria-hidden="true" />
                          </span>

                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold ${
                              isCompany
                                ? 'bg-[#EEF2FF] text-[#1E3A8A] dark:bg-[#172554] dark:text-[#93C5FD]'
                                : 'bg-white border border-[#D1D5DB] text-[#111827] dark:bg-[#1B253B] dark:border-[#2B3750] dark:text-slate-200'
                            }`}
                          >
                            {isCompany ? (
                              <Briefcase className="h-3 w-3" aria-hidden="true" />
                            ) : (
                              <UserCheck className="h-3 w-3" aria-hidden="true" />
                            )}
                            <span>{isCompany ? 'Perusahaan Mitra' : 'Pelamar Disabilitas'}</span>
                          </span>
                        </div>

                        {/* Quote Text */}
                        <blockquote className="text-sm leading-relaxed text-[#374151] dark:text-slate-200">
                          “{item.quote}”
                        </blockquote>
                      </div>

                      {/* Footer: Context Pill & Author Info */}
                      <div className="mt-5 pt-4 border-t border-[#D1D5DB]/70 dark:border-[#2B3750] space-y-3">
                        <span className="inline-block rounded-lg border border-[#D1D5DB] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#111827] dark:border-[#2B3750] dark:bg-[#0F172A] dark:text-[#93C5FD]">
                          {item.contextBadge}
                        </span>

                        <div className="flex items-center gap-3">
                          <div
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-extrabold text-white ${
                              isCompany ? 'bg-[#0F172A] dark:bg-[#2563EB]' : 'bg-[#1D4ED8]'
                            }`}
                            aria-hidden="true"
                          >
                            {item.initials}
                          </div>
                          <div className="min-w-0">
                            <div className="truncate text-sm font-bold text-[#111827] dark:text-white">
                              {item.name}
                            </div>
                            <div className="truncate text-xs text-[#4B5563] dark:text-slate-400">
                              {item.roleTitle} • {item.organization}
                            </div>
                          </div>
                        </div>
                      </div>
                    </article>
                  </MotionCard>
                );
              })}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Slide Indicators */}
        {totalSlides > 1 && (
          <div className="mt-7 flex items-center justify-center gap-2">
            {Array.from({ length: totalSlides }).map((_, idx) => {
              const isActive = idx === safeSlideIndex;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSelectSlide(idx)}
                  aria-label={`Tampilkan slide testimoni ${idx + 1}`}
                  aria-current={isActive ? 'true' : 'false'}
                  className="inline-flex h-8 min-w-[32px] items-center justify-center rounded-full px-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] cursor-pointer"
                >
                  <span
                    className={`block h-2.5 rounded-full transition-all duration-200 ${
                      isActive
                        ? 'w-7 bg-[#1D4ED8] dark:bg-[#60A5FA]'
                        : 'w-2.5 bg-[#CBD5E1] hover:bg-[#94A3B8] dark:bg-slate-700 dark:hover:bg-slate-500'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
