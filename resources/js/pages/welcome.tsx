import { AccessibilityToolbar } from '@/components/accessibility/AccessibilityToolbar';
import { AppHeader } from '@/components/app-header';
import { MotionCard, useLandingSmoothScroll, WordReveal } from '@/components/motion/MotionPrimitives';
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
  Sparkles,
  Users,
  Zap,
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
  const heroRef = useRef<HTMLElement>(null);
  const showcaseRef = useRef<HTMLElement>(null);
  const shouldReduceMotion = useReducedMotion();
  useLandingSmoothScroll();

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });

  const { scrollYProgress: showcaseScroll } = useScroll({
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
      <Head title="Profabel - Portal Akses Karier Ramah Disabilitas" />
      <div className="min-h-screen bg-[#F4F8FC] text-[#023D87] flex flex-col font-sans selection:bg-[#00BFD1]/20 selection:text-[#023D87] dark:bg-[#020B3C] dark:text-white selection:dark:bg-blue-900 selection:dark:text-white">
        {/* Header Konsisten Pelamar / Platform */}
        <AppHeader isWelcome />

        <main className="flex-1">
          {/* Hero Section (Parallax + 60% #F4F8FC + 30% #023D87 + 10% #00BFD1) */}
          <section
            ref={heroRef}
            data-banner-root={isLightOverlayHero ? 'true' : undefined}
            className="relative overflow-hidden pt-8 pb-12 sm:pt-14 sm:pb-20 bg-gradient-to-b from-[#F4F8FC] via-[#EEF5FB] to-[#F4F8FC] dark:bg-gradient-to-b dark:from-[#020B3C] dark:via-[#040E48] dark:to-[#020B3C]"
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
                      ? 'bg-gradient-to-r from-[#023D87]/92 via-[#023D87]/78 to-[#023D87]/45 dark:from-[#020B3C]/94 dark:via-[#020B3C]/82 dark:to-[#020B3C]/55'
                      : 'bg-gradient-to-r from-[#F4F8FC]/95 via-[#F4F8FC]/85 to-[#F4F8FC]/40 dark:from-[#020B3C]/94 dark:via-[#020B3C]/82 dark:to-[#020B3C]/55'
                  }`}
                />
              </>
            ) : (
              /* Ambient Parallax Gradient Glows when no custom background photo is active */
              <motion.div
                style={{ y: parallaxOrbY }}
                className="pointer-events-none absolute inset-0 z-0 will-change-transform"
              >
                <div className="absolute -top-24 right-0 h-[650px] w-[650px] rounded-full bg-gradient-to-br from-[#00BFD1]/15 via-[#023D87]/8 to-transparent blur-3xl dark:from-[#1D4ED8]/25 dark:via-[#0E285F]/20" />
                <div className="absolute top-1/2 -left-32 h-[450px] w-[450px] rounded-full bg-gradient-to-tr from-[#00BFD1]/12 to-transparent blur-3xl dark:from-blue-900/20" />
              </motion.div>
            )}

            <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="max-w-3xl py-4 sm:py-6">
                {/* Hero Copy + CTA Buttons */}
                <div>
                  {/* Pill Badge */}
                  <div
                    className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold ${
                      isLightOverlayHero
                        ? 'bg-white/15 text-white border border-white/25 backdrop-blur-xs'
                        : 'bg-[#023D87]/8 text-[#023D87] dark:bg-[#0D2352]/90 dark:border dark:border-[#1E3A8A]/70 dark:text-[#60A5FA]'
                    }`}
                  >
                    <Users className={`h-3.5 w-3.5 ${isLightOverlayHero ? 'text-[#00BFD1]' : 'text-[#00A4B4] dark:text-[#00BFD1]'}`} />
                    <span>Platform Rekrutmen Inklusif</span>
                  </div>

                  {/* Main Headline */}
                  <WordReveal
                    as="h1"
                    immediate
                    className={`mt-5 text-4xl font-black tracking-tight sm:text-5xl lg:text-[56px] leading-[1.12] ${
                      isLightOverlayHero ? 'text-white' : 'text-[#023D87] dark:text-white'
                    }`}
                    segments={[
                      { text: 'Kesempatan Kerja Setara', breakAfter: true },
                      { text: 'untuk' },
                      {
                        text: 'Semua Talenta',
                        className: isLightOverlayHero
                          ? 'text-[#00BFD1] underline decoration-[#00BFD1] decoration-4 underline-offset-8'
                          : 'text-[#008C9B] underline decoration-[#00BFD1] decoration-4 underline-offset-8 dark:text-[#00BFD1]',
                      },
                    ]}
                  />

                  {/* Subtitle Description */}
                  <p
                    className={`mt-6 max-w-xl text-base sm:text-lg leading-relaxed ${
                      isLightOverlayHero ? 'text-blue-100' : 'text-[#475569] dark:text-slate-300'
                    }`}
                  >
                    Profabel menghubungkan perusahaan dengan talenta terbaik, termasuk penyandang disabilitas, melalui proses rekrutmen yang inklusif, adil, dan mudah diakses.
                  </p>

                  {/* Hero CTA Buttons */}
                  <div className="mt-8 flex flex-wrap items-center gap-4">
                    <Link
                      href="/jobs"
                      className="inline-flex items-center gap-2.5 rounded-xl bg-[#00BFD1] px-7 py-3.5 text-sm font-extrabold text-white shadow-md hover:bg-[#00A8B8] transition min-h-[44px]"
                    >
                      <Search className="h-4 w-4" />
                      <span>Cari Lowongan</span>
                    </Link>
                    <Link
                      href="/register"
                      className={`inline-flex items-center gap-2.5 rounded-xl border px-7 py-3.5 text-sm font-bold shadow-xs transition min-h-[44px] ${
                        isLightOverlayHero
                          ? 'border-white/40 bg-white/10 text-white hover:bg-white hover:text-[#023D87]'
                          : 'border-[#DCE7F4] bg-white text-[#023D87] hover:border-[#023D87] hover:bg-[#023D87] hover:text-white active:border-[#023D87] dark:border-white/40 dark:bg-transparent dark:text-white dark:hover:bg-white/10'
                      }`}
                    >
                      <Building2 className="h-4 w-4" />
                      <span>Daftarkan Perusahaan</span>
                    </Link>
                  </div>
                </div>
              </div>

              {/* Floating 3-Features Banner Card with gentle parallax */}
              <motion.div style={{ y: parallaxCardY }} className="will-change-transform">
                <MotionCard
                  immediate
                  hoverLift={false}
                  className="mt-12 sm:mt-16 rounded-2xl sm:rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-[0_15px_50px_-10px_rgba(2,61,135,0.08)]"
                >
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8 divide-y md:divide-y-0 md:divide-x divide-slate-100">
                  {/* Item 1: Inklusif */}
                  <div className="flex items-center gap-4.5 pt-4 md:pt-0">
                    <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-[#E0F9FB] text-[#023D87]">
                      <Accessibility className="size-7 text-[#00A4B4]" strokeWidth={2.2} />
                    </div>
                    <div>
                      <h2 className="text-xl font-black tracking-tight text-[#023D87]">
                        Inklusif
                      </h2>
                      <p className="mt-1 text-sm font-medium text-[#475569] leading-snug">
                        Kesempatan kerja tanpa diskriminasi.
                      </p>
                    </div>
                  </div>

                  {/* Item 2: Terpercaya */}
                  <div className="flex items-center gap-4.5 pt-4 md:pt-0 md:pl-8">
                    <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-[#E0F9FB] text-[#023D87]">
                      <ShieldCheck className="size-7 text-[#00A4B4]" strokeWidth={2.2} />
                    </div>
                    <div>
                      <h2 className="text-xl font-black tracking-tight text-[#023D87]">
                        Terpercaya
                      </h2>
                      <p className="mt-1 text-sm font-medium text-[#475569] leading-snug">
                        Proses rekrutmen yang aman dan transparan.
                      </p>
                    </div>
                  </div>

                  {/* Item 3: Mudah Digunakan */}
                  <div className="flex items-center gap-4.5 pt-4 md:pt-0 md:pl-8">
                    <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-[#E0F9FB] text-[#023D87]">
                      <Zap className="size-7 text-[#00A4B4]" strokeWidth={2.2} />
                    </div>
                    <div>
                      <h2 className="text-xl font-black tracking-tight text-[#023D87]">
                        Mudah Digunakan
                      </h2>
                      <p className="mt-1 text-sm font-medium text-[#475569] leading-snug">
                        Akses praktis untuk pelamar dan perusahaan.
                      </p>
                    </div>
                  </div>
                </div>
              </MotionCard>
              </motion.div>
            </div>
          </section>

          {/* Quick Search & Filter Section */}
          <section className="border-y border-[#E5EDF6] bg-[#F4F8FC] py-14 sm:py-18 dark:border-slate-800 dark:bg-[#040A28]">
            <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 text-center">
              {/* SDG & WCAG Badges */}
              <div className="mb-6 flex flex-wrap items-center justify-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E5EDF6] bg-white px-3.5 py-1 text-xs font-bold text-[#023D87] dark:border-blue-900/60 dark:bg-blue-950/60 dark:text-blue-300">
                  <Globe className="h-3.5 w-3.5 text-[#00A4B4]" />
                  Mendukung SDG 8 (Pekerjaan Layak) & SDG 10 (Pengurangan Kesenjangan)
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E0F9FB] px-3.5 py-1 text-xs font-bold text-[#023D87] dark:border-slate-700 dark:bg-[#071336] dark:text-slate-300">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#0099A8]" />
                  Standar Aksesibilitas WCAG 2.1
                </span>
              </div>

              <WordReveal
                as="h2"
                className="text-2xl sm:text-3xl font-extrabold text-[#023D87] tracking-tight dark:text-white"
                segments={[{ text: 'Temukan Peluang yang Sesuai dengan Kebutuhan Anda' }]}
              />
              <p className="mx-auto mt-2 max-w-2xl text-sm sm:text-base text-slate-600 dark:text-slate-400">
                Cari lowongan dengan akomodasi tempat kerja spesifik untuk mendukung produktivitas maksimal Anda.
              </p>

              {/* Quick Search Bar */}
              <form
                onSubmit={handleSearch}
                className="mx-auto mt-8 flex max-w-2xl flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-2.5 shadow-md sm:flex-row sm:items-center dark:border-slate-700 dark:bg-[#071336]"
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
                  className="bg-[#00BFD1] hover:bg-[#00A8B8] text-white font-extrabold px-6 min-h-[44px] rounded-xl cursor-pointer"
                >
                  Cari Lowongan
                </Button>
              </form>

              {/* Quick Navigation Pills */}
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-medium">Pencarian Cepat:</span>
                <Link
                  href="/jobs?work_model=remote"
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1 font-semibold text-[#023D87] hover:border-[#00BFD1] hover:bg-[#E0F9FB]/60 transition dark:border-slate-700 dark:bg-[#071336] dark:text-slate-300 dark:hover:border-blue-400 dark:hover:text-blue-400"
                >
                  Kerja Remote
                </Link>
                <Link
                  href="/jobs?accessibility=screen_reader_software"
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1 font-semibold text-[#023D87] hover:border-[#00BFD1] hover:bg-[#E0F9FB]/60 transition dark:border-slate-700 dark:bg-[#071336] dark:text-slate-300 dark:hover:border-blue-400 dark:hover:text-blue-400"
                >
                  Ramah Netra
                </Link>
                <Link
                  href="/jobs?accessibility=ramp_access"
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1 font-semibold text-[#023D87] hover:border-[#00BFD1] hover:bg-[#E0F9FB]/60 transition dark:border-slate-700 dark:bg-[#071336] dark:text-slate-300 dark:hover:border-blue-400 dark:hover:text-blue-400"
                >
                  Akses Kursi Roda
                </Link>
                <Link
                  href="/jobs?accessibility=written_communication"
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1 font-semibold text-[#023D87] hover:border-[#00BFD1] hover:bg-[#E0F9FB]/60 transition dark:border-slate-700 dark:bg-[#071336] dark:text-slate-300 dark:hover:border-blue-400 dark:hover:text-blue-400"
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
            className="relative overflow-hidden border-t border-[#E5EDF6] bg-[#F4F8FC] py-16 sm:py-22 dark:border-slate-800 dark:bg-[#020B3C]"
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
                      ? 'bg-gradient-to-b from-[#023D87]/88 via-[#023D87]/80 to-[#023D87]/92 dark:from-[#020B3C]/90 dark:via-[#020B3C]/85 dark:to-[#020B3C]/94'
                      : 'bg-gradient-to-b from-[#F4F8FC]/88 via-[#F4F8FC]/78 to-[#F4F8FC]/90 dark:from-[#020B3C]/90 dark:via-[#020B3C]/85 dark:to-[#020B3C]/94'
                  }`}
                />
              </>
            ) : (
              <motion.div
                style={{ y: showcaseOrbY }}
                className="pointer-events-none absolute inset-0 z-0 will-change-transform"
              >
                <div className="absolute -top-20 left-1/4 h-[520px] w-[520px] rounded-full bg-gradient-to-br from-[#00BFD1]/14 via-[#023D87]/8 to-transparent blur-3xl dark:from-[#00BFD1]/15" />
                <div className="absolute bottom-0 right-10 h-[440px] w-[440px] rounded-full bg-gradient-to-tr from-[#023D87]/10 via-[#00BFD1]/10 to-transparent blur-3xl dark:from-blue-900/25" />
              </motion.div>
            )}

            <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
              {/* 1. Kategori Akomodasi Tempat Kerja */}
              <div>
                <div className="flex flex-col justify-between gap-4 mb-10 sm:flex-row sm:items-end">
                  <div>
                    <span
                      className={`text-xs font-extrabold uppercase tracking-wider ${
                        isLightOverlayShowcase ? 'text-[#00BFD1]' : 'text-[#008C9B] dark:text-[#00BFD1]'
                      }`}
                    >
                      Jelajahi Berdasarkan Kebutuhan
                    </span>
                    <WordReveal
                      as="h2"
                      className={`mt-1 text-2xl font-black sm:text-3xl ${
                        isLightOverlayShowcase ? 'text-white' : 'text-[#023D87] dark:text-white'
                      }`}
                      segments={[{ text: 'Kategori Akomodasi Tempat Kerja' }]}
                    />
                  </div>
                  <Link
                    href="/jobs"
                    className={`inline-flex items-center gap-1.5 text-sm font-bold hover:underline min-h-[44px] ${
                      isLightOverlayShowcase
                        ? 'text-white hover:text-[#00BFD1]'
                        : 'text-[#023D87] hover:text-[#008C9B] dark:text-[#38BDF8]'
                    }`}
                  >
                    <span>Lihat Seluruh Lowongan</span>
                    <ChevronRight className="h-4 w-4 text-[#00BFD1]" />
                  </Link>
                </div>

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                  {ACCESSIBILITY_CATEGORIES.map((cat, idx) => (
                    <MotionCard key={cat.key} index={idx} className="h-full">
                      <Link
                        data-tts-card="category"
                        data-tts-text={`Kategori ${cat.label}: Tersedia ${cat.count} lowongan. ${cat.description}`}
                        href={`/jobs?accessibility=${cat.key}`}
                        className="group flex h-full flex-col justify-between rounded-2xl border border-white/70 bg-white/92 backdrop-blur-md p-6 shadow-[0_12px_32px_-10px_rgba(2,61,135,0.12)] transition hover:border-[#00BFD1] hover:shadow-lg dark:border-slate-800 dark:bg-[#071336]/92 dark:hover:border-[#38BDF8]"
                      >
                        <div>
                          <span className="rounded-full bg-[#E0F9FB] px-2.5 py-1 text-[11px] font-bold text-[#023D87] inline-block mb-3.5 dark:bg-blue-950/80 dark:text-blue-300">
                            {cat.count}
                          </span>
                          <h3 className="text-base font-bold text-[#023D87] group-hover:text-[#008C9B] transition dark:text-white dark:group-hover:text-[#38BDF8]">
                            {cat.label}
                          </h3>
                          <p className="mt-2 text-xs text-slate-600 leading-relaxed dark:text-slate-300">
                            {cat.description}
                          </p>
                        </div>
                        <span className="mt-5 text-xs font-bold text-[#023D87] flex items-center gap-1 group-hover:text-[#008C9B] group-hover:translate-x-1 transition-all dark:text-[#38BDF8]">
                          Buka Lowongan <ArrowRight className="h-3.5 w-3.5 text-[#00BFD1]" />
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
                  className="rounded-3xl border border-white/75 bg-white/94 backdrop-blur-md p-8 sm:p-12 shadow-[0_20px_50px_-15px_rgba(2,61,135,0.16)] dark:border-slate-800 dark:bg-gradient-to-br dark:from-[#061138]/95 dark:via-[#081545]/95 dark:to-[#040C2E]/95"
                >
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                    <div className="lg:col-span-7">
                      <div className="inline-flex items-center gap-2 rounded-full bg-[#E0F9FB] px-3.5 py-1.5 text-xs font-bold text-[#023D87] mb-4 dark:bg-blue-950/80 dark:text-blue-300">
                        <Sparkles className="h-3.5 w-3.5 text-[#00A4B4]" />
                        <span>Bertenaga Google Gemini AI</span>
                      </div>
                      <WordReveal
                        as="h2"
                        className="text-2xl sm:text-3xl font-black text-[#023D87] tracking-tight dark:text-white"
                        segments={[{ text: 'AI Career Assistant: Panduan Karier Inklusif Anda' }]}
                      />
                      <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed dark:text-slate-300">
                        Optimalkan perjalanan karier Anda dengan analisis otomatis kecocokan kompetensi, pemetaan kesenjangan keahlian, dan audit keramahan CV ATS ramah disabilitas.
                      </p>

                      <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="rounded-xl border border-slate-200/80 bg-[#F4F8FC] p-4 dark:border-slate-700 dark:bg-[#09184D]">
                          <div className="font-bold text-[#023D87] text-sm dark:text-white">Job Matching</div>
                          <p className="text-xs text-slate-500 mt-1 dark:text-slate-400">Skor kompetensi dan akomodasi kerja.</p>
                        </div>
                        <div className="rounded-xl border border-slate-200/80 bg-[#F4F8FC] p-4 dark:border-slate-700 dark:bg-[#09184D]">
                          <div className="font-bold text-[#023D87] text-sm dark:text-white">Skill Gap Analysis</div>
                          <p className="text-xs text-slate-500 mt-1 dark:text-slate-400">Rekomendasi belajar terarah.</p>
                        </div>
                        <div className="rounded-xl border border-slate-200/80 bg-[#F4F8FC] p-4 dark:border-slate-700 dark:bg-[#09184D]">
                          <div className="font-bold text-[#023D87] text-sm dark:text-white">CV ATS Review</div>
                          <p className="text-xs text-slate-500 mt-1 dark:text-slate-400">Audit keyword & keramahan ATS.</p>
                        </div>
                      </div>

                      <div className="mt-8">
                        <Link
                          href="/app/ai-assistant"
                          className="inline-flex items-center gap-2 rounded-xl bg-[#00BFD1] px-6 py-3 text-sm font-extrabold text-white shadow hover:bg-[#00A8B8] transition min-h-[44px]"
                        >
                          <Bot className="h-4 w-4" />
                          <span>Coba AI Career Assistant</span>
                        </Link>
                      </div>
                    </div>

                    <div className="lg:col-span-5 flex justify-center">
                      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-[#F4F8FC] p-6 shadow-sm dark:border-slate-700 dark:bg-[#09184D]">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-200/80 dark:border-slate-800">
                          <div className="flex items-center gap-2.5">
                            <div className="size-8 rounded-lg bg-[#023D87] flex items-center justify-center text-[#00BFD1] dark:bg-blue-900/60 dark:text-blue-300">
                              <Sparkles className="size-4" />
                            </div>
                            <span className="font-bold text-xs text-[#023D87] dark:text-white">Skor Kecocokan AI</span>
                          </div>
                          <span className="text-xs font-black text-[#023D87] bg-[#00BFD1]/25 px-2.5 py-0.5 rounded-full dark:bg-blue-900/60 dark:text-blue-300">92% Cocok</span>
                        </div>
                        <div className="mt-4 space-y-3 text-xs">
                          <div>
                            <div className="flex justify-between text-slate-600 mb-1 dark:text-slate-300">
                              <span>Kecocokan Kompetensi</span>
                              <span className="font-bold text-[#023D87] dark:text-white">95%</span>
                            </div>
                            <div className="h-2 w-full bg-white rounded-full overflow-hidden dark:bg-slate-800">
                              <motion.div
                                initial={{ width: shouldReduceMotion ? '95%' : '0%' }}
                                whileInView={{ width: '95%' }}
                                viewport={{ once: true, amount: 0.4 }}
                                transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
                                className="h-full bg-[#023D87] rounded-full"
                              />
                            </div>
                          </div>
                          <div>
                            <div className="flex justify-between text-slate-600 mb-1 dark:text-slate-300">
                              <span>Kesesuaian Akomodasi</span>
                              <span className="font-bold text-[#023D87] dark:text-white">90%</span>
                            </div>
                            <div className="h-2 w-full bg-white rounded-full overflow-hidden dark:bg-slate-800">
                              <motion.div
                                initial={{ width: shouldReduceMotion ? '90%' : '0%' }}
                                whileInView={{ width: '90%' }}
                                viewport={{ once: true, amount: 0.4 }}
                                transition={{ duration: 0.95, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
                                className="h-full bg-[#00BFD1] rounded-full"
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

          {/* Join CTA Section (30% Navy Blue #023D87 + 10% Turquoise #00BFD1) */}
          <section className="bg-[#023D87] py-16 sm:py-20 text-white dark:bg-[#030919]">
            <div className="mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
              <WordReveal
                as="h2"
                className="text-3xl font-black sm:text-4xl tracking-tight text-white"
                segments={[{ text: 'Buka Peluang Kerja Tanpa Batas Hari Ini' }]}
              />
              <p className="mx-auto mt-4 max-w-2xl text-sm sm:text-base text-blue-100 leading-relaxed">
                Apakah Anda pencari kerja penyandang disabilitas atau perusahaan yang siap membuka kesempatan inklusif, Profabel hadir mendampingi setiap langkah Anda.
              </p>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
                <Link
                  href="/register"
                  className="rounded-xl bg-[#00BFD1] px-7 py-3.5 text-sm font-extrabold text-white shadow-md hover:bg-[#00A8B8] transition min-h-[44px] flex items-center"
                >
                  Daftar sebagai Pencari Kerja
                </Link>
                <Link
                  href="/register"
                  className="rounded-xl border border-white/30 bg-white/10 px-7 py-3.5 text-sm font-bold text-white hover:bg-white/20 transition min-h-[44px] flex items-center"
                >
                  Daftar sebagai Mitra Perusahaan
                </Link>
              </div>
            </div>
          </section>
        </main>

        {/* Footer (30% Navy Blue #023D87 + 10% Turquoise #00BFD1 accents) */}
        <footer className="border-t border-white/15 bg-[#023D87] py-10 text-xs text-blue-100 dark:border-slate-800/80 dark:bg-[#01061E]">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-4 sm:flex-row sm:px-6 lg:px-8">
            <div className="flex items-center gap-2">
              <span className="font-black text-white text-sm">Profabel</span>
              <span className="text-[#00BFD1]">•</span>
              <span className="font-medium text-blue-100">Portal Akses Karier Ramah Disabilitas</span>
            </div>

            <div className="flex flex-wrap items-center gap-6 font-semibold">
              <Link href="/jobs" className="hover:text-[#00BFD1] transition">
                Katalog Lowongan
              </Link>
              <Link href="/app/ai-assistant" className="hover:text-[#00BFD1] transition">
                AI Career Assistant
              </Link>
              <Link href="/login" className="hover:text-[#00BFD1] transition">
                Masuk
              </Link>
              <Link href="/register" className="hover:text-[#00BFD1] transition">
                Daftar
              </Link>
            </div>

            <p className="text-blue-200/80">© 2026 Profabel. Pemrograman Web Enterprise.</p>
          </div>
        </footer>

        {/* Global Accessibility Toolbar */}
        <AccessibilityToolbar />
      </div>
    </>
  );
}
