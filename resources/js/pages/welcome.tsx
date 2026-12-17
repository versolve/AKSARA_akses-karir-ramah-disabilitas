import { AccessibilityToolbar } from '@/components/accessibility/AccessibilityToolbar';
import { AppHeader } from '@/components/app-header';
import { MotionCard, useLandingSmoothScroll, WordReveal } from '@/components/motion/MotionPrimitives';
import { TestimonialsCarousel } from '@/components/welcome/TestimonialsCarousel';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Head, Link, router } from '@inertiajs/react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import {
  Accessibility,
  ArrowRight,
  Bot,
  Building2,
  CheckCircle2,
  ChevronRight,
  Globe,
  Search,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useRef, useState, type FormEvent, type ReactElement } from 'react';

interface WelcomeHeroBanner {
  id: number;
  title: string;
  subtitle: string | null;
  image_url: string | null;
  image_position: string;
  image_scale: number;
  bg_gradient: string;
  text_color: 'dark' | 'light';
}

interface WelcomeProps {
  heroBanner?: WelcomeHeroBanner | null;
  showcaseBanner?: WelcomeHeroBanner | null;
}

const ACCESSIBILITY_CATEGORIES = [
  {
    key: 'remote_option',
    label: 'Kerja Remote (100% WFH)',
    count: 'Lowongan Fleksibel',
    description: 'Bekerja penuh dari rumah tanpa kendala mobilitas fisik.',
  },
  {
    key: 'screen_reader_software',
    label: 'Ramah Screen Reader',
    count: 'Disabilitas Netra',
    description: 'Dokumen & alur kerja teruji ramah software NVDA/JAWS.',
  },
  {
    key: 'ramp_access',
    label: 'Ram & Akses Kursi Roda',
    count: 'Disabilitas Fisik',
    description: 'Kantor dengan ram landai, lift prioritas, dan toilet khusus.',
  },
  {
    key: 'written_communication',
    label: 'Komunikasi Kerja Tertulis',
    count: 'Disabilitas Rungu / Wicara',
    description: 'Koordinasi kerja berbasis chat, email, dan teks tanpa telepon.',
  },
];

export default function Welcome({
  heroBanner = null,
  showcaseBanner = null,
}: WelcomeProps): ReactElement {
  const [keyword, setKeyword] = useState('');
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLElement>(null);
  const showcaseRef = useRef<HTMLElement>(null);
  const shouldReduceMotion = useReducedMotion();
  useLandingSmoothScroll(scrollContainerRef);

  const { scrollYProgress } = useScroll({
    container: scrollContainerRef,
    target: heroRef,
    offset: ['start start', 'end start'],
  });

  const { scrollYProgress: showcaseScroll } = useScroll({
    container: scrollContainerRef,
    target: showcaseRef,
    offset: ['start end', 'end start'],
  });

  const parallaxBgY = useTransform(scrollYProgress, [0, 1], ['0%', shouldReduceMotion ? '0%' : '20%']);
  const parallaxBgScale = useTransform(scrollYProgress, [0, 1], [1.05, shouldReduceMotion ? 1.05 : 1.16]);
  const parallaxOrbY = useTransform(scrollYProgress, [0, 1], [0, shouldReduceMotion ? 0 : 90]);
  const parallaxCardY = useTransform(scrollYProgress, [0, 1], [0, shouldReduceMotion ? 0 : -18]);

  const showcaseBgY = useTransform(showcaseScroll, [0, 1], ['-10%', shouldReduceMotion ? '-10%' : '10%']);
  const showcaseBgScale = useTransform(showcaseScroll, [0, 1], [1.08, shouldReduceMotion ? 1.08 : 1.15]);
  const showcaseOrbY = useTransform(showcaseScroll, [0, 1], [-40, shouldReduceMotion ? -40 : 40]);

  const hasHeroPhoto = Boolean(heroBanner?.image_url);
  const isLightOverlayHero = hasHeroPhoto && heroBanner?.text_color === 'light';
  const isHeroDarkSurface = !hasHeroPhoto || isLightOverlayHero;
  const heroScale = heroBanner?.image_scale && heroBanner.image_scale > 100 ? heroBanner.image_scale / 100 : 1;

  const hasShowcasePhoto = Boolean(showcaseBanner?.image_url);
  const isLightOverlayShowcase = hasShowcasePhoto && showcaseBanner?.text_color === 'light';
  const showcaseScale =
    showcaseBanner?.image_scale && showcaseBanner.image_scale > 100 ? showcaseBanner.image_scale / 100 : 1;

  const handleSearch = (e: FormEvent): void => {
    e.preventDefault();
    router.get('/jobs', {
      search: keyword || undefined,
    });
  };

  return (
    <>
      <Head title="Prosera - Profesi Setara, Portal Karier Inklusif" />
      <div className="h-dvh overflow-hidden bg-[#F4F5F7] text-[#111827] flex flex-col font-sans selection:bg-[#1D4ED8]/20 selection:text-[#1E3A8A] dark:bg-[#0A0F1A] dark:text-[#F9FAFB] selection:dark:bg-blue-900 selection:dark:text-white">
        {/* Header Konsisten Pelamar / Platform */}
        <AppHeader isWelcome />

        <div
          ref={scrollContainerRef}
          data-swipe-refresh
          className="custom-scrollbar min-h-0 flex-1 overflow-y-auto overflow-x-clip"
        >
        <div className="flex min-h-full flex-col">
        <main className="flex-1">
          {/* Hero Section (Deep Slate-Sapphire Gradient + Optional Parallax Photo) */}
          <section
            ref={heroRef}
            data-banner-root={isHeroDarkSurface ? 'true' : undefined}
            className={`relative overflow-hidden pt-8 pb-12 sm:pt-14 sm:pb-20 ${
              !hasHeroPhoto ? 'bg-brand-hero text-white'
                : isLightOverlayHero ? 'bg-[#0F172A]' : 'bg-[#F4F5F7] dark:bg-[#0A0F1A]'
            }`}
          >
            {/* Parallax Background Photo Layer (Admin configurable in Kelola Banner) */}
            {hasHeroPhoto && heroBanner?.image_url ? (
              <>
                <motion.div
                  style={{ y: parallaxBgY, scale: parallaxBgScale }}
                  className="pointer-events-none absolute -top-10 -bottom-16 inset-x-0 z-0 will-change-transform"
                >
                  <img
                    src={heroBanner.image_url}
                    data-welcome-hero
                    fetchPriority="high"
                    alt=""
                    aria-hidden="true"
                    style={{
                      objectPosition: heroBanner.image_position || '50% 50%',
                      transform: heroScale > 1 ? `scale(${heroScale})` : undefined,
                      transformOrigin: heroBanner.image_position || '50% 50%',
                    }}
                    className="h-full w-full object-cover"
                  />
                </motion.div>
                <div
                  className={`pointer-events-none absolute inset-0 z-0 ${
                    isLightOverlayHero
                      ? 'bg-gradient-to-r from-[#0F172A]/88 from-15% via-[#172554]/52 via-48% to-[#0F172A]/12 to-90% dark:from-[#05080F]/90 dark:via-[#0F172A]/58 dark:to-[#05080F]/18'
                      : 'bg-gradient-to-r from-[#F4F5F7]/92 from-15% via-[#F4F5F7]/55 via-48% to-[#F4F5F7]/8 to-90% dark:from-[#0A0F1A]/88 dark:via-[#0A0F1A]/56 dark:to-[#0A0F1A]/15'
                  }`}
                />
              </>
            ) : (
              /* Ambient Parallax Sapphire Glows when no custom background photo is active */
              <motion.div
                style={{ y: parallaxOrbY }}
                className="pointer-events-none absolute inset-0 z-0 will-change-transform"
              >
                <div className="absolute -top-24 right-0 h-[620px] w-[620px] rounded-full bg-gradient-to-br from-[#3B82F6]/25 via-[#1D4ED8]/15 to-transparent blur-3xl" />
                <div className="absolute top-1/2 -left-32 h-[420px] w-[420px] rounded-full bg-gradient-to-tr from-[#60A5FA]/15 to-transparent blur-3xl" />
              </motion.div>
            )}

            <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="max-w-3xl py-4 sm:py-6">
                {/* Hero Copy + CTA Buttons */}
                <div>
                  {/* Pill Badge */}
                  <div
                    className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold ${
                      isHeroDarkSurface
                        ? 'bg-white/12 text-white border border-white/25'
                        : 'bg-[#EEF2FF] text-[#1E3A8A] border border-[#BFDBFE] dark:bg-[#172554]/90 dark:border-[#1E3A8A] dark:text-[#93C5FD]'
                    }`}
                  >
                    <Users className={`h-3.5 w-3.5 ${isHeroDarkSurface ? 'text-[#93C5FD]' : 'text-[#1D4ED8] dark:text-[#60A5FA]'}`} />
                    <span>Prosera • Profesi Setara</span>
                  </div>

                  {/* Main Headline */}
                  <WordReveal
                    as="h1"
                    immediate
                    className={`mt-5 text-4xl font-black tracking-tight sm:text-5xl lg:text-[56px] leading-[1.12] ${
                      isHeroDarkSurface ? 'text-white' : 'text-[#111827] dark:text-white'
                    }`}
                    segments={[
                      { text: 'Kesempatan Kerja Setara', breakAfter: true },
                      { text: 'untuk' },
                      {
                        text: 'Semua Talenta',
                        className: isHeroDarkSurface
                          ? 'text-[#93C5FD] underline decoration-[#60A5FA] decoration-4 underline-offset-8'
                          : 'text-[#1D4ED8] underline decoration-[#2563EB] decoration-4 underline-offset-8 dark:text-[#60A5FA]',
                      },
                    ]}
                  />

                  {/* Subtitle Description */}
                  <p
                    className={`mt-6 max-w-xl text-base sm:text-lg leading-relaxed ${
                      isHeroDarkSurface ? 'text-slate-200' : 'text-[#374151] dark:text-slate-300'
                    }`}
                  >
                    Prosera (Profesi Setara) menghubungkan pencari kerja umum dan talenta disabilitas dengan perusahaan inklusif yang menyediakan akomodasi kerja nyata.
                  </p>

                  {/* Hero CTA Buttons */}
                  <div className="mt-8 flex flex-wrap items-center gap-4">
                    <Link
                      href="/jobs"
                      className={
                        isHeroDarkSurface
                          ? 'inline-flex items-center gap-2.5 rounded-xl bg-white px-7 py-3.5 text-sm font-extrabold text-[#111827] shadow-lg hover:bg-slate-100 transition min-h-[44px]'
                          : 'inline-flex items-center gap-2.5 rounded-xl bg-brand-cta px-7 py-3.5 text-sm font-extrabold text-white shadow-md transition min-h-[44px]'
                      }
                      data-keep-light={isHeroDarkSurface ? 'true' : undefined}
                    >
                      <Search className="h-4 w-4" />
                      <span>Cari Lowongan</span>
                    </Link>
                    <Link
                      href="/register"
                      className={`inline-flex items-center gap-2.5 rounded-xl border px-7 py-3.5 text-sm font-bold shadow-xs transition min-h-[44px] ${
                        isHeroDarkSurface
                          ? 'border-white/35 bg-white/10 text-white hover:bg-white/20'
                          : 'border-[#D1D5DB] bg-white text-[#111827] hover:border-[#1D4ED8] hover:text-[#1D4ED8] dark:border-[#2B3750] dark:bg-transparent dark:text-white dark:hover:bg-white/10'
                      }`}
                    >
                      <Building2 className="h-4 w-4" />
                      <span>Daftarkan Perusahaan</span>
                    </Link>
                  </div>
                </div>
              </div>

              {/* 3-Features Gradient Cards (Unified Biru Safir Palette) */}
              <motion.div style={{ y: parallaxCardY }} className="will-change-transform">
                <div
                  data-banner-root="true"
                  className="mt-12 sm:mt-16 grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5"
                >
                  {/* Item 1: Inklusif */}
                  <MotionCard
                    immediate
                    index={0}
                    className="bg-feature-card flex items-center gap-4.5 rounded-2xl border border-white/20 p-6 text-white shadow-[0_18px_38px_-12px_rgba(29,78,216,0.40)]"
                  >
                    <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl border border-white/25 bg-white/15 text-white">
                      <Accessibility className="size-7 text-white" strokeWidth={2.2} />
                    </div>
                    <div>
                      <h2 className="text-xl font-black tracking-tight text-white">
                        Inklusif
                      </h2>
                      <p className="mt-1 text-sm font-medium text-white leading-snug">
                        Kesempatan kerja tanpa diskriminasi.
                      </p>
                    </div>
                  </MotionCard>

                  {/* Item 2: Terpercaya */}
                  <MotionCard
                    immediate
                    index={1}
                    className="bg-feature-card flex items-center gap-4.5 rounded-2xl border border-white/20 p-6 text-white shadow-[0_18px_38px_-12px_rgba(29,78,216,0.40)]"
                  >
                    <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl border border-white/25 bg-white/15 text-white">
                      <ShieldCheck className="size-7 text-white" strokeWidth={2.2} />
                    </div>
                    <div>
                      <h2 className="text-xl font-black tracking-tight text-white">
                        Terpercaya
                      </h2>
                      <p className="mt-1 text-sm font-medium text-white leading-snug">
                        Proses rekrutmen yang aman dan transparan.
                      </p>
                    </div>
                  </MotionCard>

                  {/* Item 3: Mudah Digunakan */}
                  <MotionCard
                    immediate
                    index={2}
                    className="bg-feature-card flex items-center gap-4.5 rounded-2xl border border-white/20 p-6 text-white shadow-[0_18px_38px_-12px_rgba(29,78,216,0.40)]"
                  >
                    <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl border border-white/25 bg-white/15 text-white">
                      <CheckCircle2 className="size-7 text-white" strokeWidth={2.2} />
                    </div>
                    <div>
                      <h2 className="text-xl font-black tracking-tight text-white">
                        Mudah Digunakan
                      </h2>
                      <p className="mt-1 text-sm font-medium text-white leading-snug">
                        Akses praktis untuk pelamar dan perusahaan.
                      </p>
                    </div>
                  </MotionCard>
                </div>
              </motion.div>
            </div>
          </section>

          {/* Quick Search & Filter Section */}
          <section className="border-y border-[#D1D5DB] bg-brand-surface-gradient py-14 sm:py-18 dark:border-[#2B3750] dark:bg-[#0D1424]">
            <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 text-center">
              {/* SDG & WCAG Badges */}
              <div className="mb-6 flex flex-wrap items-center justify-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D1D5DB] bg-white px-3.5 py-1 text-xs font-bold text-[#111827] dark:border-[#2B3750] dark:bg-[#131B2E] dark:text-slate-200">
                  <Globe className="h-3.5 w-3.5 text-[#1D4ED8] dark:text-[#60A5FA]" />
                  Mendukung SDG 8 (Pekerjaan Layak) & SDG 10 (Pengurangan Kesenjangan)
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF2FF] border border-[#BFDBFE] px-3.5 py-1 text-xs font-bold text-[#1E3A8A] dark:border-[#1E3A8A] dark:bg-[#172554] dark:text-[#93C5FD]">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#1D4ED8] dark:text-[#60A5FA]" />
                  Standar Aksesibilitas WCAG 2.1
                </span>
              </div>

              <WordReveal
                as="h2"
                className="text-2xl sm:text-3xl font-extrabold text-[#111827] tracking-tight dark:text-white"
                segments={[{ text: 'Temukan Peluang yang Sesuai dengan Kebutuhan Anda' }]}
              />
              <p className="mx-auto mt-2 max-w-2xl text-sm sm:text-base text-[#4B5563] dark:text-slate-400">
                Cari lowongan dengan akomodasi tempat kerja spesifik untuk mendukung produktivitas maksimal Anda.
              </p>

              {/* Quick Search Bar */}
              <form
                onSubmit={handleSearch}
                className="mx-auto mt-8 flex max-w-2xl flex-col gap-2 rounded-2xl border border-[#D1D5DB] bg-white p-2.5 shadow-md sm:flex-row sm:items-center dark:border-[#2B3750] dark:bg-[#131B2E]"
              >
                <div className="relative flex-1">
                  <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                  <Input
                    type="text"
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                    placeholder="Cari keahlian, posisi, atau lokasi (contoh: React, Bandung, Remote)..."
                    aria-label="Cari lowongan pekerjaan"
                    className="border-none pl-10 text-sm shadow-none focus-visible:ring-0 min-h-[44px] dark:bg-transparent dark:text-white dark:placeholder-slate-400"
                  />
                </div>
                <Button
                  type="submit"
                  className="bg-brand-cta text-white font-extrabold px-6 min-h-[44px] rounded-xl cursor-pointer shadow-xs"
                >
                  Cari Lowongan
                </Button>
              </form>

              {/* Quick Navigation Pills */}
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs text-[#4B5563] dark:text-slate-400">
                <span className="font-medium">Pencarian Cepat:</span>
                <Link
                  href="/jobs?work_model=remote"
                  className="rounded-lg border border-[#D1D5DB] bg-white px-3 py-1 font-semibold text-[#111827] hover:border-[#2563EB] hover:bg-[#EEF2FF] hover:text-[#1D4ED8] transition dark:border-[#2B3750] dark:bg-[#131B2E] dark:text-slate-200 dark:hover:border-[#60A5FA] dark:hover:text-[#60A5FA]"
                >
                  Kerja Remote
                </Link>
                <Link
                  href="/jobs?accessibility=screen_reader_software"
                  className="rounded-lg border border-[#D1D5DB] bg-white px-3 py-1 font-semibold text-[#111827] hover:border-[#2563EB] hover:bg-[#EEF2FF] hover:text-[#1D4ED8] transition dark:border-[#2B3750] dark:bg-[#131B2E] dark:text-slate-200 dark:hover:border-[#60A5FA] dark:hover:text-[#60A5FA]"
                >
                  Ramah Netra
                </Link>
                <Link
                  href="/jobs?accessibility=ramp_access"
                  className="rounded-lg border border-[#D1D5DB] bg-white px-3 py-1 font-semibold text-[#111827] hover:border-[#2563EB] hover:bg-[#EEF2FF] hover:text-[#1D4ED8] transition dark:border-[#2B3750] dark:bg-[#131B2E] dark:text-slate-200 dark:hover:border-[#60A5FA] dark:hover:text-[#60A5FA]"
                >
                  Akses Kursi Roda
                </Link>
                <Link
                  href="/jobs?accessibility=written_communication"
                  className="rounded-lg border border-[#D1D5DB] bg-white px-3 py-1 font-semibold text-[#111827] hover:border-[#2563EB] hover:bg-[#EEF2FF] hover:text-[#1D4ED8] transition dark:border-[#2B3750] dark:bg-[#131B2E] dark:text-slate-200 dark:hover:border-[#60A5FA] dark:hover:text-[#60A5FA]"
                >
                  Komunikasi Tertulis
                </Link>
              </div>
            </div>
          </section>

          {/* Unified Parallax Showcase: Kategori Akomodasi Tempat Kerja + AI Career Assistant */}
          <section
            ref={showcaseRef}
            data-banner-root={isLightOverlayShowcase ? 'true' : undefined}
            className="relative overflow-hidden border-t border-[#D1D5DB] bg-[#F4F5F7] py-16 sm:py-22 dark:border-[#2B3750] dark:bg-[#0A0F1A]"
          >
            {/* Lapisan Foto Parallax / Gradien Latar Menyatu */}
            {hasShowcasePhoto && showcaseBanner?.image_url ? (
              <>
                <motion.div
                  style={{ y: showcaseBgY, scale: showcaseBgScale }}
                  className="pointer-events-none absolute -top-16 -bottom-16 inset-x-0 z-0 will-change-transform"
                >
                  <img
                    src={showcaseBanner.image_url}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    decoding="async"
                    style={{
                      objectPosition: showcaseBanner.image_position || '50% 50%',
                      transform: showcaseScale > 1 ? `scale(${showcaseScale})` : undefined,
                      transformOrigin: showcaseBanner.image_position || '50% 50%',
                    }}
                    className="h-full w-full object-cover"
                  />
                </motion.div>
                <div
                  className={`pointer-events-none absolute inset-0 z-0 ${
                    isLightOverlayShowcase
                      ? 'bg-gradient-to-b from-[#0F172A]/72 from-0% via-[#172554]/28 via-35% to-[#0F172A]/38 to-95% dark:from-[#05080F]/76 dark:via-[#0A0F1A]/36 dark:to-[#05080F]/46'
                      : 'bg-gradient-to-b from-[#F4F5F7]/70 from-0% via-[#F4F5F7]/20 via-35% to-[#F4F5F7]/28 to-95% dark:from-[#0A0F1A]/75 dark:via-[#0A0F1A]/32 dark:to-[#0A0F1A]/42'
                  }`}
                />
              </>
            ) : (
              <motion.div
                style={{ y: showcaseOrbY }}
                className="pointer-events-none absolute inset-0 z-0 will-change-transform"
              >
                <div className="absolute -top-20 left-1/4 h-[520px] w-[520px] rounded-full bg-gradient-to-br from-[#2563EB]/10 via-[#1E40AF]/6 to-transparent blur-3xl dark:from-[#2563EB]/18" />
                <div className="absolute bottom-0 right-10 h-[440px] w-[440px] rounded-full bg-gradient-to-tr from-[#1D4ED8]/10 via-[#60A5FA]/8 to-transparent blur-3xl dark:from-blue-900/20" />
              </motion.div>
            )}

            <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
              {/* 1. Kategori Akomodasi Tempat Kerja */}
              <div>
                <div className="flex flex-col justify-between gap-4 mb-10 sm:flex-row sm:items-end">
                  <div>
                    <span
                      className={`text-xs font-extrabold uppercase tracking-wider ${
                        isLightOverlayShowcase ? 'text-[#93C5FD]' : 'text-[#1D4ED8] dark:text-[#60A5FA]'
                      }`}
                    >
                      Jelajahi berdasarkan kebutuhan
                    </span>
                    <WordReveal
                      as="h2"
                      className={`mt-1 text-2xl font-black sm:text-3xl ${
                        isLightOverlayShowcase ? 'text-white' : 'text-[#111827] dark:text-white'
                      }`}
                      segments={[{ text: 'Kategori Akomodasi Tempat Kerja' }]}
                    />
                  </div>
                  <Link
                    href="/jobs"
                    className={`inline-flex items-center gap-1.5 text-sm font-bold hover:underline min-h-[44px] ${
                      isLightOverlayShowcase
                        ? 'text-white hover:text-[#93C5FD]'
                        : 'text-[#1D4ED8] hover:text-[#1E40AF] dark:text-[#60A5FA]'
                    }`}
                  >
                    <span>Lihat Seluruh Lowongan</span>
                    <ChevronRight className="h-4 w-4" />
                  </Link>
                </div>

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                  {ACCESSIBILITY_CATEGORIES.map((cat, idx) => (
                    <MotionCard key={cat.key} index={idx} className="h-full">
                      <Link
                        data-tts-card="category"
                        data-tts-text={`Kategori ${cat.label}: Tersedia ${cat.count} lowongan. ${cat.description}`}
                        href={`/jobs?accessibility=${cat.key}`}
                        className="group flex h-full flex-col justify-between rounded-2xl border border-[#D1D5DB] bg-white p-6 shadow-xs transition hover:border-[#2563EB] hover:shadow-lg dark:border-[#2B3750] dark:bg-[#131B2E] dark:hover:border-[#60A5FA]"
                      >
                        <div>
                          <span className="rounded-full bg-[#EEF2FF] px-2.5 py-1 text-[11px] font-bold text-[#1D4ED8] inline-block mb-3.5 dark:bg-[#172554] dark:text-[#93C5FD]">
                            {cat.count}
                          </span>
                          <h3 className="text-base font-bold text-[#111827] group-hover:text-[#1D4ED8] transition dark:text-white dark:group-hover:text-[#60A5FA]">
                            {cat.label}
                          </h3>
                          <p className="mt-2 text-xs text-[#4B5563] leading-relaxed dark:text-slate-300">
                            {cat.description}
                          </p>
                        </div>
                        <span className="mt-5 text-xs font-bold text-[#111827] flex items-center gap-1 group-hover:text-[#1D4ED8] group-hover:translate-x-1 transition-all dark:text-[#60A5FA]">
                          Buka Lowongan <ArrowRight className="h-3.5 w-3.5 text-[#1D4ED8] dark:text-[#60A5FA]" />
                        </span>
                      </Link>
                    </MotionCard>
                  ))}
                </div>
              </div>

              {/* 2. AI Career Assistant Feature Spotlight */}
              <div className="mt-16 sm:mt-20">
                <MotionCard
                  hoverLift={false}
                  className="rounded-3xl border border-[#D1D5DB] bg-white p-8 sm:p-12 shadow-[0_20px_50px_-15px_rgba(15,23,42,0.10)] dark:border-[#2B3750] dark:bg-[#131B2E]"
                >
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                    <div className="lg:col-span-7">
                      <div className="inline-flex items-center gap-2 rounded-full bg-[#EEF2FF] px-3.5 py-1.5 text-xs font-bold text-[#1E3A8A] mb-4 dark:bg-[#172554] dark:text-[#93C5FD]">
                        <Bot className="h-3.5 w-3.5 text-[#1D4ED8] dark:text-[#60A5FA]" />
                        <span>Bertenaga Google Gemini AI</span>
                      </div>
                      <WordReveal
                        as="h2"
                        className="text-2xl sm:text-3xl font-black text-[#111827] tracking-tight dark:text-white"
                        segments={[{ text: 'AI Career Assistant: Panduan Karier Inklusif Anda' }]}
                      />
                      <p className="mt-3 text-sm sm:text-base text-[#4B5563] leading-relaxed dark:text-slate-300">
                        Bandingkan keahlian dan kebutuhan akomodasi Anda dengan syarat lowongan, petakan keterampilan yang perlu dipelajari, dan periksa kesiapan CV ATS sebelum melamar.
                      </p>

                      <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="rounded-xl border border-[#D1D5DB] bg-[#F4F5F7] p-4 dark:border-[#2B3750] dark:bg-[#0D1424]">
                          <div className="font-bold text-[#111827] text-sm dark:text-white">Job Matching</div>
                          <p className="text-xs text-[#4B5563] mt-1 dark:text-slate-400">Skor kompetensi dan akomodasi kerja.</p>
                        </div>
                        <div className="rounded-xl border border-[#D1D5DB] bg-[#F4F5F7] p-4 dark:border-[#2B3750] dark:bg-[#0D1424]">
                          <div className="font-bold text-[#111827] text-sm dark:text-white">Skill Gap Analysis</div>
                          <p className="text-xs text-[#4B5563] mt-1 dark:text-slate-400">Rekomendasi belajar terarah.</p>
                        </div>
                        <div className="rounded-xl border border-[#D1D5DB] bg-[#F4F5F7] p-4 dark:border-[#2B3750] dark:bg-[#0D1424]">
                          <div className="font-bold text-[#111827] text-sm dark:text-white">CV ATS Review</div>
                          <p className="text-xs text-[#4B5563] mt-1 dark:text-slate-400">Audit keyword & keramahan ATS.</p>
                        </div>
                      </div>

                      <div className="mt-8">
                        <Link
                          href="/app/ai-assistant"
                          className="inline-flex items-center gap-2 rounded-xl bg-brand-cta px-6 py-3 text-sm font-extrabold text-white shadow transition min-h-[44px]"
                        >
                          <Bot className="h-4 w-4" />
                          <span>Coba AI Career Assistant</span>
                        </Link>
                      </div>
                    </div>

                    <div className="lg:col-span-5 flex justify-center">
                      <div className="w-full max-w-sm rounded-2xl border border-[#D1D5DB] bg-[#F4F5F7] p-6 shadow-sm dark:border-[#2B3750] dark:bg-[#0D1424]">
                        <div className="flex items-center justify-between pb-4 border-b border-[#D1D5DB] dark:border-[#2B3750]">
                          <div className="flex items-center gap-2.5">
                            <div className="size-8 rounded-lg bg-[#0F172A] flex items-center justify-center text-[#93C5FD] dark:bg-[#172554]">
                              <ShieldCheck className="size-4" />
                            </div>
                            <span className="font-bold text-xs text-[#111827] dark:text-white">Skor Kecocokan AI</span>
                          </div>
                          <span className="text-xs font-black text-[#1D4ED8] bg-[#EEF2FF] px-2.5 py-0.5 rounded-full dark:bg-[#172554] dark:text-[#93C5FD]">92% Cocok</span>
                        </div>
                        <div className="mt-4 space-y-3 text-xs">
                          <div>
                            <div className="flex justify-between text-[#4B5563] mb-1 dark:text-slate-300">
                              <span>Kecocokan Kompetensi</span>
                              <span className="font-bold text-[#111827] dark:text-white">95%</span>
                            </div>
                            <div className="h-2 w-full bg-white rounded-full overflow-hidden dark:bg-slate-800">
                              <motion.div
                                initial={{ width: shouldReduceMotion ? '95%' : '0%' }}
                                whileInView={{ width: '95%' }}
                                viewport={{ once: true, amount: 0.4 }}
                                transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
                                className="h-full bg-gradient-to-r from-[#0F172A] to-[#1D4ED8] rounded-full dark:from-[#2563EB] dark:to-[#60A5FA]"
                              />
                            </div>
                          </div>
                          <div>
                            <div className="flex justify-between text-[#4B5563] mb-1 dark:text-slate-300">
                              <span>Kesesuaian Akomodasi</span>
                              <span className="font-bold text-[#111827] dark:text-white">90%</span>
                            </div>
                            <div className="h-2 w-full bg-white rounded-full overflow-hidden dark:bg-slate-800">
                              <motion.div
                                initial={{ width: shouldReduceMotion ? '90%' : '0%' }}
                                whileInView={{ width: '90%' }}
                                viewport={{ once: true, amount: 0.4 }}
                                transition={{ duration: 0.95, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
                                className="h-full bg-gradient-to-r from-[#1D4ED8] to-[#60A5FA] rounded-full"
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </MotionCard>
              </div>
            </div>
          </section>

          {/* Testimonials Carousel Section */}
          <TestimonialsCarousel />

          {/* Join CTA Section (Deep Slate-Sapphire Gradient) */}
          <section data-banner-root="true" className="bg-brand-hero py-16 sm:py-20 text-white">
            <div className="mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
              <WordReveal
                as="h2"
                className="text-3xl font-black sm:text-4xl tracking-tight text-white"
                segments={[{ text: 'Mulai Melamar atau Rekrut Talenta Hari Ini' }]}
              />
              <p className="mx-auto mt-4 max-w-2xl text-sm sm:text-base text-slate-200 leading-relaxed">
                Pencari kerja umum, talenta disabilitas, maupun perusahaan dapat membuat akun dan langsung menggunakan seluruh fitur Prosera.
              </p>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
                <Link
                  href="/register"
                  data-keep-light="true"
                  className="rounded-xl bg-white px-7 py-3.5 text-sm font-extrabold text-[#111827] shadow-md hover:bg-slate-100 transition min-h-[44px] flex items-center"
                >
                  Daftar sebagai Pencari Kerja
                </Link>
                <Link
                  href="/register"
                  className="rounded-xl border border-white/35 bg-white/10 px-7 py-3.5 text-sm font-bold text-white hover:bg-white/20 transition min-h-[44px] flex items-center"
                >
                  Daftar sebagai Mitra Perusahaan
                </Link>
              </div>
            </div>
          </section>
        </main>

        {/* Footer (Deep Obsidian Slate Gradient) */}
        <footer className="border-t border-white/10 bg-brand-footer py-10 text-xs text-slate-300">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-4 sm:flex-row sm:px-6 lg:px-8">
            <div className="flex items-center gap-2">
              <span className="font-black text-white text-sm">Prosera</span>
              <span className="text-[#60A5FA]">•</span>
              <span className="font-medium text-slate-200">Profesi Setara, Portal Karier Inklusif</span>
            </div>

            <div className="flex flex-wrap items-center gap-6 font-semibold">
              <Link href="/jobs" className="hover:text-[#93C5FD] transition">
                Katalog Lowongan
              </Link>
              <Link href="/app/ai-assistant" className="hover:text-[#93C5FD] transition">
                AI Career Assistant
              </Link>
              <Link href="/login" className="hover:text-[#93C5FD] transition">
                Masuk
              </Link>
              <Link href="/register" className="hover:text-[#93C5FD] transition">
                Daftar
              </Link>
              <a href="/legal/privacy-policy.html" className="hover:text-[#93C5FD] transition">
                Kebijakan Privasi
              </a>
              <a href="/legal/terms-of-service.html" className="hover:text-[#93C5FD] transition">
                Syarat dan Ketentuan
              </a>
            </div>

            <div className="space-y-1 text-center text-slate-400 lg:text-right">
              <p>© 2026 · Universitas Mercu Buana</p>
              <p>Crafted by <span className="font-semibold text-slate-200">Tim Dev Orbit Prosera</span></p>
            </div>
          </div>
        </footer>
        </div>
        </div>

        {/* Global Accessibility Toolbar */}
        <AccessibilityToolbar />
      </div>
    </>
  );
}
