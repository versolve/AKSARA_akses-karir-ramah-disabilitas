import { DeleteProfileCv } from '@/components/app/delete-profile-cv';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import AppLayout from '@/layouts/app-layout';
import { Head, Link } from '@inertiajs/react';
import {
  Award,
  BriefcaseBusiness,
  Calendar,
  Download,
  ExternalLink,
  Eye,
  FileText,
  FolderKanban,
  GraduationCap,
  HeartHandshake,
  Image as ImageIcon,
  Info,
  Link2,
  Mail,
  MapPin,
  Maximize2,
  Phone,
  User,
  X,
} from 'lucide-react';
import { useState, type ReactElement } from 'react';

interface WorkExperience {
  company: string;
  position: string;
  start_date?: string;
  end_date?: string;
  location?: string;
  description?: string;
}

interface EducationItem {
  institution: string;
  degree: string;
  start_year?: number;
  end_year?: number;
  location?: string;
}

interface Project {
  name: string;
  description?: string;
  url?: string;
  skills?: string[];
}

interface Certification {
  name: string;
  issuer?: string;
  year?: number | '';
  credential_url?: string;
  file_path?: string;
  file_url?: string;
  file_name?: string;
  file_type?: string;
}

interface ProfileData {
  phone: string;
  birth_date: string;
  domicile: string;
  gender: string;
  bio: string;
  education: string;
  experience: string;
  current_job_title: string;
  linkedin_url: string;
  portfolio_url: string;
  skills: string[];
  work_experiences: WorkExperience[];
  educations: EducationItem[];
  projects: Project[];
  certifications: Certification[];
}

interface AccessibilityData {
  disability_types: string[];
  accommodations_needed: string[];
  notes: string;
}

interface Props {
  user?: { name?: string; email?: string; avatar?: string | null };
  profile: Partial<ProfileData> & {
    cv_url?: string | null;
    cv_name?: string | null;
    cv_updated_at?: string | null;
    profile_completed_percentage?: number;
  };
  accessibility?: Partial<AccessibilityData>;
}

export default function PelamarProfile({ user: profileUser = {}, profile, accessibility = {} }: Props): ReactElement {
  const userName = profileUser.name || 'Pelamar';
  const userEmail = profileUser.email || '';
  const userAvatar = profileUser.avatar || null;
  const skills = profile.skills ?? [];
  const workExperiences = profile.work_experiences ?? [];
  const educations = profile.educations ?? [];
  const projects = profile.projects ?? [];
  const certifications = profile.certifications ?? [];
  const completion = Math.min(100, Math.max(0, profile.profile_completed_percentage ?? 0));
  const [previewDocModal, setPreviewDocModal] = useState<{
    url: string;
    name: string;
    type: string;
  } | null>(null);

  const profileSummary = (
    <section className="rounded-xl bg-white dark:bg-[#071336] dark:border dark:border-white/10 p-5 sm:p-6 shadow-xs">
      <div className="flex flex-col items-center text-center">
        <div className="mb-4 flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-2 border-white dark:border-white/10 bg-[#154E72] text-3xl font-extrabold text-white shadow-sm">
          {userAvatar ? (
            <img src={userAvatar} alt={userName} className="h-full w-full object-cover" />
          ) : userName.substring(0, 2).toUpperCase()}
        </div>
        <h3 className="text-xl font-extrabold text-[#102B4D] dark:text-white">{userName}</h3>
        <p className="text-xs text-[#718494] dark:text-slate-400">Pelamar</p>
        {profile.domicile && <p className="mt-0.5 text-xs text-[#718494] dark:text-slate-400">{profile.domicile}</p>}
        <div className="mt-5 w-full">
          <div className="mb-1.5 flex items-center justify-between text-xs font-bold">
            <span className="text-[#102B4D] dark:text-white">Kelengkapan Profil</span>
            <span className="text-[#102B4D] dark:text-white">{completion}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#DDE7ED] dark:bg-white/10">
            <div className="h-full rounded-full bg-[#176C98] dark:bg-sky-500 transition-all duration-500" style={{ width: `${completion}%` }} />
          </div>
        </div>
        <div className="mt-4 flex w-full flex-col gap-2">
          <Button asChild className="min-h-11 w-full bg-brand-cta font-bold text-white">
            <Link href="/app/profile/edit">Edit Profil</Link>
          </Button>
          <button
            type="button"
            onClick={() => navigator.clipboard.writeText(window.location.href)}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-[#E2E8F0] dark:border-white/10 px-3 text-sm font-bold text-[#176C98] dark:text-sky-300 hover:bg-[#F7FAFD] dark:hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1677A5]"
          >
            Bagikan Profil
          </button>
        </div>
      </div>
    </section>
  );

  return (
    <AppLayout>
      <Head title="Profil Saya - Prosera" />

      <main className="min-h-full py-8 sm:py-10">
        <div className="mx-auto max-w-[1380px] px-4 sm:px-6 lg:px-8">
          <header className="mb-8 sm:mb-10">
            <h1 className="text-3xl font-extrabold tracking-tight text-[#102B4D] dark:text-white sm:text-4xl">Profil Saya</h1>
            <p className="mt-1.5 max-w-3xl text-sm leading-6 text-[#52677A] dark:text-slate-300 sm:text-base">Kelola informasi pribadi, CV, dan preferensi aksesibilitas untuk pengalaman melamar yang baik.</p>
          </header>

          <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
            <div className="md:hidden">{profileSummary}</div>
            <div className="space-y-5">
              <section className="rounded-xl bg-white dark:bg-[#071336] dark:border dark:border-white/10 p-5 sm:p-6 shadow-xs">
                <h2 className="text-2xl font-extrabold text-[#102B4D] dark:text-white">Informasi Dasar</h2>
                <div className="mt-5 space-y-4">
                  <div className="grid grid-cols-1 gap-x-7 gap-y-3 sm:grid-cols-2"><DetailRow icon={<User />} label="Nama Lengkap" value={profileUser.name || '-'} /><DetailRow icon={<Mail />} label="Email" value={userEmail || '-'} /></div>
                  <hr className="border-[#E4EDF3] dark:border-white/10" />
                  <div className="grid grid-cols-1 gap-x-7 gap-y-3 sm:grid-cols-2"><DetailRow icon={<Phone />} label="Nomor Telepon" value={profile.phone || '-'} /><DetailRow icon={<Calendar />} label="Tanggal Lahir" value={formatBirthDate(profile.birth_date)} /></div>
                  <hr className="border-[#E4EDF3] dark:border-white/10" />
                  <div className="grid grid-cols-1 gap-x-7 gap-y-3 sm:grid-cols-2"><DetailRow icon={<MapPin />} label="Domisili" value={profile.domicile || '-'} /><DetailRow icon={<User />} label="Jenis Kelamin" value={profile.gender || '-'} /></div>
                  <hr className="border-[#E4EDF3] dark:border-white/10" />
                  <div className="grid grid-cols-1 gap-x-7 gap-y-3 sm:grid-cols-2"><DetailRow icon={<BriefcaseBusiness />} label="Profesi / Judul Profesional" value={profile.current_job_title || '-'} /><DetailRow icon={<HeartHandshake />} label="Status Mencari Pekerjaan" value="Sedang mencari pekerjaan" /></div>
                </div>
              </section>

              <section className="rounded-xl bg-white dark:bg-[#071336] dark:border dark:border-white/10 p-5 sm:p-6 shadow-xs"><h2 className="text-2xl font-extrabold text-[#102B4D] dark:text-white">Tentang Saya</h2><p className="mt-4 text-sm leading-relaxed text-[#3D5265] dark:text-slate-300">{profile.bio || '-'}</p></section>

              <section className="rounded-xl bg-white dark:bg-[#071336] dark:border dark:border-white/10 p-5 sm:p-6 shadow-xs">
                <h2 className="text-2xl font-extrabold text-[#102B4D] dark:text-white">Informasi Kontak <span className="text-base font-medium text-[#718494] dark:text-slate-400">(Opsional)</span></h2>
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {profile.linkedin_url && <ContactPill icon={<Link2 className="h-4 w-4 text-[#176C98] dark:text-sky-400" />} url={profile.linkedin_url} label="LinkedIn" />}
                  {profile.portfolio_url && <ContactPill icon={<Link2 className="h-4 w-4 text-[#176C98] dark:text-sky-400" />} url={profile.portfolio_url} label="Portofolio" />}
                  {!profile.linkedin_url && !profile.portfolio_url && <EmptyState text="Belum ada link profesional." />}
                </div>
              </section>

              <section className="rounded-xl bg-white dark:bg-[#071336] dark:border dark:border-white/10 p-5 sm:p-6 shadow-xs">
                <h2 className="text-2xl font-extrabold text-[#102B4D] dark:text-white">Pengalaman Kerja</h2>
                {!workExperiences.length && <EmptyState text="Belum ada pengalaman kerja." />}
                <div className="mt-5 space-y-4">{workExperiences.map((item, index) => <TimelineItem key={index} icon={<BriefcaseBusiness className="h-5 w-5 text-[#176C98] dark:text-sky-400" />}><div className="flex flex-col gap-1.5 lg:flex-row lg:items-center lg:gap-4"><span className="text-base font-extrabold text-[#102B4D] dark:text-white">{item.company}</span><div className="flex flex-wrap items-center gap-2 text-xs text-[#718494] dark:text-slate-400"><span className="inline-flex items-center gap-1"><Calendar className="h-3.5 w-3.5" />{formatPeriod(item.start_date, item.end_date)}</span><span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{item.location || '-'}</span></div></div><p className="mt-1 font-semibold text-[#176C98] dark:text-sky-400">{item.position}</p>{item.description && <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[#3D5265] dark:text-slate-300">{item.description.split('\n').map((l) => l.trim()).filter(Boolean).map((line, i) => <li key={i}>{line}</li>)}</ul>}</TimelineItem>)}</div>
              </section>

              <section className="rounded-xl bg-white dark:bg-[#071336] dark:border dark:border-white/10 p-5 sm:p-6 shadow-xs">
                <h2 className="text-2xl font-extrabold text-[#102B4D] dark:text-white">Pendidikan</h2>
                {!educations.length && <EmptyState text="Belum ada riwayat pendidikan." />}
                <div className="mt-5 space-y-4">{educations.map((item, index) => <TimelineItem key={index} icon={<GraduationCap className="h-5 w-5 text-[#E0A900] dark:text-amber-400" />}><div className="flex flex-col gap-1.5 lg:flex-row lg:items-center lg:gap-4"><span className="text-base font-extrabold text-[#102B4D] dark:text-white">{item.institution}</span><div className="flex flex-wrap items-center gap-2 text-xs text-[#718494] dark:text-slate-400"><span className="inline-flex items-center gap-1"><Calendar className="h-3.5 w-3.5" />{formatYearRange(item.start_year, item.end_year)}</span><span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{item.location || '-'}</span></div></div><p className="mt-1 font-semibold text-[#176C98] dark:text-sky-400">{item.degree}</p></TimelineItem>)}</div>
              </section>

              <section className="rounded-xl bg-white dark:bg-[#071336] dark:border dark:border-white/10 p-5 sm:p-6 shadow-xs"><h2 className="text-2xl font-extrabold text-[#102B4D] dark:text-white">Keahlian <span className="text-base font-normal text-[#718494] dark:text-slate-400">(Skills)</span></h2>{!skills.length && <EmptyState text="Belum ada keahlian terdaftar." />}<div className="mt-4 flex flex-wrap gap-2">{skills.map((skill) => <span key={skill} className="inline-flex items-center gap-2 rounded-full bg-[#DDEFFC] dark:bg-white/10 px-3.5 py-1.5 text-sm font-medium text-[#176C98] dark:text-sky-300">{skill}<X className="h-3.5 w-3.5 opacity-50" aria-hidden="true" /></span>)}</div></section>

              <section className="rounded-xl bg-white dark:bg-[#071336] dark:border dark:border-white/10 p-5 sm:p-6 shadow-xs"><h2 className="text-2xl font-extrabold text-[#102B4D] dark:text-white">Proyek</h2>{!projects.length && <EmptyState text="Belum ada proyek ditampilkan." />}<div className="mt-5 grid grid-cols-1 gap-4 xl:grid-cols-2">{projects.map((project, index) => <ProjectCard key={index} project={project} />)}</div></section>

              <section className="rounded-xl bg-white dark:bg-[#071336] dark:border dark:border-white/10 p-5 sm:p-6 shadow-xs">
                <h2 className="text-2xl font-extrabold text-[#102B4D] dark:text-white">Sertifikasi</h2>
                {!certifications.length && <EmptyState text="Belum ada sertifikasi atau pelatihan." />}
                <div className="mt-5 grid grid-cols-1 gap-4 xl:grid-cols-2">
                  {certifications.map((cert, index) => (
                    <CertificationCard
                      key={index}
                      certification={cert}
                      onPreview={(c) =>
                        setPreviewDocModal({
                          url: c.file_url || '',
                          name: formatSafeDocumentName(c.file_name, 'Sertifikat', c.name),
                          type: c.file_type || (c.file_url?.toLowerCase().endsWith('.pdf') ? 'pdf' : 'image'),
                        })
                      }
                    />
                  ))}
                </div>
              </section>
            </div>

            <aside className="space-y-5 lg:sticky lg:top-6">
              <div className="hidden md:block">{profileSummary}</div>

              <section className="rounded-xl bg-white dark:bg-[#071336] dark:border dark:border-white/10 p-5 sm:p-6 shadow-xs"><h2 className="text-2xl font-extrabold text-[#102B4D] dark:text-white">Informasi Singkat</h2><div className="mt-5 space-y-4"><SummaryRow icon={<User />} label="Nama" value={profileUser.name || '-'} /><SummaryRow icon={<Mail />} label="Email" value={userEmail || '-'} /><SummaryRow icon={<Phone />} label="Telepon" value={profile.phone || '-'} /><SummaryRow icon={<MapPin />} label="Domisili" value={profile.domicile || '-'} /><SummaryRow icon={<Calendar />} label="Tanggal Lahir" value={formatBirthDate(profile.birth_date)} /><SummaryRow icon={<User />} label="Jenis Kelamin" value={profile.gender || '-'} /><SummaryRow icon={<BriefcaseBusiness />} label="Profesi / Judul Profesional" value={profile.current_job_title || '-'} /><SummaryRow icon={<HeartHandshake />} label="Status Mencari Pekerjaan" value="Sedang mencari pekerjaan" /></div></section>

              <section className="rounded-xl bg-white dark:bg-[#071336] dark:border dark:border-white/10 p-5 sm:p-6 shadow-xs">
                <h2 className="text-2xl font-extrabold text-[#102B4D] dark:text-white">Accessibility Profile</h2>
                <p className="mt-1.5 text-sm leading-5 text-[#718494] dark:text-slate-400">Informasi untuk membantu perusahaan memahami cara terbaik untuk mendukung dan menyesuaikan lingkungan kerja.</p>

                {accessibility.disability_types && accessibility.disability_types.length > 0 && (
                  <div className="mt-4">
                    <p className="text-xs font-bold text-[#102B4D] dark:text-white mb-2">Ragam Disabilitas:</p>
                    <div className="flex flex-wrap gap-2">
                      {accessibility.disability_types.map((dis) => (
                        <span key={dis} className="inline-flex items-center rounded-md border border-[#123B5D]/30 dark:border-sky-500/30 bg-[#EBF5FA] dark:bg-sky-950/40 px-3 py-1.5 text-xs font-bold text-[#123B5D] dark:text-sky-300">
                          {translateDisability(dis)}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-4">
                  <p className="text-xs font-bold text-[#102B4D] dark:text-white mb-2">Kebutuhan Fasilitas & Akomodasi:</p>
                  <div className="flex flex-wrap gap-2">
                    {accessibility.accommodations_needed?.length ? (
                      accessibility.accommodations_needed.map((acc) => (
                        <span key={acc} className="inline-flex items-center rounded-md border border-[#D8E3EA] dark:border-white/10 bg-[#F7FBFD] dark:bg-white/5 px-3 py-1.5 text-xs font-medium text-[#176C98] dark:text-sky-300">
                          {translateAccommodation(acc)}
                        </span>
                      ))
                    ) : (
                      <span className="text-sm text-[#9DAFBF] dark:text-slate-500">Tidak ada preferensi akomodasi khusus.</span>
                    )}
                  </div>
                </div>

                {accessibility.notes && (
                  <div className="mt-4 flex gap-2 rounded-lg bg-[#EEF6FB] dark:bg-white/5 p-3 text-xs leading-5 text-[#52677A] dark:text-slate-300">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#176C98] dark:text-sky-400" />
                    <div>
                      <p className="mb-1 text-[11px] font-bold uppercase tracking-wide text-[#176C98] dark:text-sky-400">Informasi Tambahan</p>
                      <p>{accessibility.notes}</p>
                    </div>
                  </div>
                )}
              </section>

              <section className="rounded-xl bg-white dark:bg-[#071336] dark:border dark:border-white/10 p-5 sm:p-6 shadow-xs"><h2 className="text-2xl font-extrabold text-[#102B4D] dark:text-white">CV yang Tersimpan</h2>{profile.cv_url ? <><div className="mt-4 flex items-center gap-3 rounded-lg bg-[#EEF6FB] dark:bg-white/5 p-3"><FileText className="h-7 w-7 shrink-0 text-rose-500" /><div className="min-w-0"><p className="truncate text-sm font-bold text-[#173A55] dark:text-white">{formatSafeDocumentName(profile.cv_name, 'Curriculum Vitae (CV)', userName)}</p><p className="text-xs text-[#718494] dark:text-slate-400">Diunggah pada {profile.cv_updated_at ? formatDateFromIso(profile.cv_updated_at) : '-'}</p></div></div><div className="mt-3 grid grid-cols-2 gap-2"><a href={profile.cv_url} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-[#1677A5] text-xs font-bold text-[#176C98] dark:text-sky-300 dark:hover:bg-white/10"><Eye className="h-4 w-4" />Lihat CV</a><a href={profile.cv_url} download={`CV_${(userName || 'Pelamar').replace(/\s+/g, '_')}.pdf`} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-[#1677A5] text-xs font-bold text-[#176C98] dark:text-sky-300 dark:hover:bg-white/10"><Download className="h-4 w-4" />Unduh CV</a></div><DeleteProfileCv /></> : <p className="mt-4 text-sm text-[#9DAFBF] dark:text-slate-500">Belum ada CV tersimpan.</p>}</section>
            </aside>
          </div>
        </div>
      </main>

      {/* ===================== MODAL PRATINJAU DOKUMEN SERTIFIKAT ===================== */}
      <Dialog open={!!previewDocModal} onOpenChange={(open) => !open && setPreviewDocModal(null)}>
        <DialogContent className="max-w-4xl sm:max-w-5xl bg-white dark:bg-[#071336] rounded-3xl p-6 shadow-2xl border border-[#E2E8F0] dark:border-white/10 max-h-[92vh] flex flex-col">
          <DialogHeader className="shrink-0 pb-3 border-b border-[#E2E8F0] dark:border-white/10">
            <div className="flex items-center justify-between gap-4 pr-6">
              <div className="min-w-0">
                <DialogTitle className="text-lg font-extrabold text-[#102B4D] dark:text-white truncate flex items-center gap-2">
                  {previewDocModal?.type === 'pdf' ? (
                    <FileText className="h-5 w-5 text-rose-500 shrink-0" />
                  ) : (
                    <ImageIcon className="h-5 w-5 text-blue-500 shrink-0" />
                  )}
                  <span className="truncate">{previewDocModal?.name || 'Pratinjau Sertifikat'}</span>
                </DialogTitle>
                <DialogDescription className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
                  Pratinjau berkas sertifikat resolusi penuh
                </DialogDescription>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {previewDocModal?.url && (
                  <>
                    <a
                      href={previewDocModal.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD8E1] dark:border-white/10 bg-white dark:bg-white/5 px-3 py-1.5 text-xs font-semibold text-[#176C98] dark:text-sky-300 hover:bg-[#EEF6FB] dark:hover:bg-white/10 transition"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Buka di Tab Baru</span>
                    </a>
                    <a
                      href={previewDocModal.url}
                      download
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#123F60] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0D304A] transition"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Unduh</span>
                    </a>
                  </>
                )}
              </div>
            </div>
          </DialogHeader>

          <div className="flex-1 min-h-[350px] max-h-[68vh] overflow-auto py-3">
            {previewDocModal?.type === 'pdf' ? (
              <iframe
                src={`${previewDocModal.url}#toolbar=1`}
                className="w-full h-[65vh] rounded-xl border border-[#CBD8E1] dark:border-white/10 bg-white"
                title="Pratinjau Dokumen PDF Penuh"
              />
            ) : (
              <div className="flex items-center justify-center min-h-[350px] p-2 bg-slate-50 dark:bg-slate-900 rounded-xl border border-[#CBD8E1] dark:border-white/10">
                <img
                  src={previewDocModal?.url}
                  alt={previewDocModal?.name}
                  className="max-h-[65vh] object-contain rounded-lg shadow-sm"
                />
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}

function DetailRow({ icon, label, value }: { icon: ReactElement; label: string; value: string }) { return <div className="flex items-start gap-3"><span className="mt-0.5 text-[#718494] dark:text-slate-400 [&>svg]:h-5 [&>svg]:w-5">{icon}</span><div className="min-w-0"><p className="text-sm text-[#718494] dark:text-slate-400">{label}</p><p className="break-words text-sm font-semibold text-[#173A55] dark:text-white">{value}</p></div></div>; }
function TimelineItem({ icon, children }: { icon: ReactElement; children: ReactElement | ReactElement[] }) { return <div className="relative flex gap-3.5"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F7FBFD] dark:bg-white/10">{icon}</div><div className="flex-1 pt-1">{children}</div></div>; }
function ContactPill({ icon, url, label }: { icon: ReactElement; url: string; label: string }) { return <a href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-lg border border-[#D8E3EA] dark:border-white/10 bg-[#F7FBFD] dark:bg-white/5 px-4 py-2.5 text-sm font-semibold text-[#176C98] dark:text-sky-300 hover:border-[#1677A5] hover:bg-[#EFF9FD] dark:hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1677A5]"><span>{icon}</span><span className="max-w-[220px] truncate" title={`${label}: ${url}`}>{label}: {url}</span></a>; }
function ProjectCard({ project }: { project: Project }) { return <div className="flex flex-col gap-3 rounded-lg border border-[#CBD8E1] dark:border-white/10 bg-white dark:bg-[#071336] p-4"><div><h3 className="text-base font-extrabold text-[#102B4D] dark:text-white">{project.name}</h3><p className="mt-1 text-sm leading-relaxed text-[#3D5265] dark:text-slate-300">{project.description || '-'}</p></div>{project.skills?.length ? <div className="flex flex-wrap gap-2 pt-2">{project.skills.map((skill) => <span key={skill} className="inline-flex items-center rounded-md bg-[#DDEFFC] dark:bg-white/10 px-2.5 py-1 text-[10px] font-bold text-[#176C98] dark:text-sky-300">{skill}</span>)}</div> : null}</div>; }
function CertificationCard({
  certification,
  onPreview,
}: {
  certification: Certification;
  onPreview?: (cert: Certification) => void;
}) {
  const isPdf = certification.file_type === 'pdf' || certification.file_url?.toLowerCase().endsWith('.pdf');
  return (
    <div className="flex flex-col justify-between rounded-xl border border-[#CBD8E1] dark:border-white/10 bg-white dark:bg-[#071336] p-4">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-[#EEF6FB] dark:bg-white/10 text-[#176C98] dark:text-sky-400">
          <Award className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-extrabold text-[#102B4D] dark:text-white">{certification.name}</p>
          <p className="text-xs text-[#718494] dark:text-slate-400">
            {certification.issuer || 'Platform terbuka'} · {certification.year || 'N/A'}
          </p>
          {certification.credential_url && (
            <a
              href={certification.credential_url}
              target="_blank"
              rel="noreferrer"
              className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#176C98] dark:text-sky-400 hover:underline"
            >
              <Link2 className="h-3 w-3" /> Verifikasi Credential
            </a>
          )}
        </div>
      </div>

      {certification.file_url && (
        <div className="mt-3 flex items-center justify-between gap-2 rounded-lg bg-[#F7FBFD] dark:bg-white/5 border border-[#E2E8F0] dark:border-white/10 p-2.5">
          <div className="flex items-center gap-2 min-w-0">
            {isPdf ? (
              <FileText className="h-4 w-4 text-rose-500 shrink-0" />
            ) : (
              <ImageIcon className="h-4 w-4 text-blue-500 shrink-0" />
            )}
            <span className="truncate text-xs font-semibold text-[#173A55] dark:text-white">
              {formatSafeDocumentName(certification.file_name, 'Berkas Sertifikat', certification.name)}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {onPreview ? (
              <button
                type="button"
                onClick={() => onPreview(certification)}
                className="inline-flex items-center gap-1 rounded-md bg-[#EEF6FB] dark:bg-white/10 px-2.5 py-1 text-xs font-bold text-[#176C98] dark:text-sky-300 hover:bg-[#DDEFFC] dark:hover:bg-white/20 transition cursor-pointer"
                title="Lihat Pratinjau Sertifikat"
              >
                <Eye className="h-3.5 w-3.5" /> Lihat
              </button>
            ) : (
              <a
                href={certification.file_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-md bg-[#EEF6FB] dark:bg-white/10 px-2.5 py-1 text-xs font-bold text-[#176C98] dark:text-sky-300 hover:bg-[#DDEFFC] dark:hover:bg-white/20 transition"
              >
                <Eye className="h-3.5 w-3.5" /> Lihat
              </a>
            )}
            <a
              href={certification.file_url}
              download={`Sertifikat_${(certification.name || 'Dokumen').replace(/\s+/g, '_')}.${isPdf ? 'pdf' : 'jpg'}`}
              className="inline-flex items-center gap-1 rounded-md border border-[#CBD8E1] dark:border-white/10 bg-white dark:bg-white/5 px-2 py-1 text-xs font-semibold text-[#52677A] dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/10 transition"
              title="Unduh Berkas Sertifikat"
            >
              <Download className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
function formatSafeDocumentName(fileName?: string | null, fallbackPrefix: string = 'Dokumen', entityName?: string): string {
  if (!fileName) {
    return entityName ? `${fallbackPrefix} - ${entityName}` : fallbackPrefix;
  }
  const cleanName = fileName.trim();
  const isStorageHash = /^[a-zA-Z0-9_-]{16,}\.[a-zA-Z0-9]+$/.test(cleanName);
  if (isStorageHash) {
    const ext = cleanName.split('.').pop() || 'pdf';
    return entityName ? `${fallbackPrefix} - ${entityName}.${ext}` : `${fallbackPrefix}.${ext}`;
  }
  return cleanName;
}
function EmptyState({ text }: { text: string }) { return <p className="rounded-lg border border-dashed border-[#B9CAD5] dark:border-white/10 bg-[#F8FBFD] dark:bg-white/5 px-4 py-5 text-center text-sm text-[#718494] dark:text-slate-400">{text}</p>; }
function SummaryRow({ icon, label, value }: { icon: ReactElement; label: string; value: string }) { return <div className="flex items-start gap-3"><span className="mt-0.5 text-[#6C8192] dark:text-slate-400 [&>svg]:h-5 [&>svg]:w-5">{icon}</span><div className="min-w-0"><p className="text-sm text-[#718494] dark:text-slate-400">{label}</p><p className="break-words text-sm font-semibold text-[#173A55] dark:text-white">{value}</p></div></div>; }
function formatBirthDate(value?: string): string { if (!value) return '-'; return new Date(`${value}T00:00:00`).toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' }); }
function formatPeriod(start?: string, end?: string): string { if (!start && !end) return '-'; const s = start ? new Date(start).toLocaleDateString('id-ID', { month: 'short', year: 'numeric' }) : ''; const e = end ? new Date(end).toLocaleDateString('id-ID', { month: 'short', year: 'numeric' }) : ''; return [s, e].filter(Boolean).join(' – '); }
function formatYearRange(start?: number, end?: number): string { if (!start && !end) return '-'; return [start, end].filter(Boolean).join(' – '); }
function translateDisability(key: string): string { const map: Record<string, string> = { fisik: 'Disabilitas Fisik / Daksa', netra: 'Disabilitas Netra / Penglihatan', rungu: 'Disabilitas Rungu / Pendengaran', wicara: 'Disabilitas Wicara', intelektual: 'Disabilitas Intelektual / Mental', sensorik: 'Disabilitas Sensorik / Ragam Lainnya' }; return map[key] || key; }
function translateAccommodation(key: string): string { const map: Record<string, string> = { komunikasi_tertulis: 'Komunikasi tertulis lebih disukai', remote_work: 'Kerja remote atau hybrid', screen_reader: 'Screen reader dan keyboard alternatif', flexible_hours: 'Jadwal kerja fleksibel', ramp: 'Akses fisik tertentu' }; return map[key] || key.replace(/_/g, ' '); }
function formatDateFromIso(iso: string): string { try { return new Date(iso).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }); } catch { return iso; } }
