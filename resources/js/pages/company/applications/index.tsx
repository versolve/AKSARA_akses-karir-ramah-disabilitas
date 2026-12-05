import { useState, type ReactElement } from 'react';
import CompanyLayout from '@/layouts/company-layout';
import { Head, Link, router } from '@inertiajs/react';
import { ApplicationChatModal } from '@/components/chat/ApplicationChatModal';
import { TableRowsSkeleton } from '@/components/ui/page-skeletons';
import { useNavigationLoading } from '@/hooks/use-navigation-loading';
import {
    Accessibility,
    ArrowRight,
    Award,
    Briefcase,
    Calendar,
    Check,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Clock,
    Download,
    ExternalLink,
    Eye,
    FileCheck,
    FileSearch,
    FileText,
    Filter,
    GraduationCap,
    Handshake,
    Kanban,
    Layers,
    LayoutList,
    Mail,
    MapPin,
    MessageSquare,
    MoreHorizontal,
    Phone,
    RefreshCw,
    RotateCcw,
    Search,
    Send,
    User,
    UserCheck,
    Users,
    Video,
    X,
    XCircle,
} from 'lucide-react';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface TimelineItem {
    title: string;
    date: string;
    completed: boolean;
    status: 'done' | 'failed' | 'pending';
    badge?: string | null;
}

interface ApplicationCandidate {
    id: number;
    profile_id: number;
    name: string;
    avatar: string | null;
    initials: string;
    color: string;
    education: string;
    email: string;
    phone: string;
    domicile: string;
    disability_type: string;
    disability_list: string[];
    accommodations: string[];
    bio: string;
    skills: string[];
    current_job_title?: string | null;
    experience?: string | null;
    work_experiences?: Array<Record<string, any>>;
    educations?: Array<Record<string, any>>;
    projects?: Array<Record<string, any>>;
    certifications?: Array<Record<string, any>>;
    linkedin_url?: string | null;
    portfolio_url?: string | null;
    profile_completed_percentage?: number | null;
}

interface ApplicationItem {
    id: number;
    status: 'submitted' | 'reviewed' | 'interview' | 'hired' | 'rejected' | 'withdrawn';
    stage_key?: 'submitted' | 'screening' | 'assessment' | 'interview' | 'offering' | 'hired' | 'rejected';
    status_label: string;
    status_color: string;
    stage_label: string;
    stage_badge: string;
    stage_step: number;
    stage_progress_text: string;
    status_notes: string;
    cover_letter?: string;
    applied_at: string;
    applied_time_ago: string;
    updated_at: string;
    decision_date: string | null;
    cv_url: string | null;
    timeline: TimelineItem[];
    candidate: ApplicationCandidate;
    vacancy: {
        id: number;
        title: string;
    };
}

interface PaginationLink {
    url: string | null;
    label: string | number;
    active: boolean;
}

interface Props {
    applications?: {
        data: ApplicationItem[];
        current_page: number;
        last_page: number;
        total: number;
        from: number;
        to: number;
        links?: PaginationLink[];
    };
    stats?: {
        all: number;
        need_review: number;
        in_process: number;
        decided: number;
    };
    vacancies?: Array<{ id: number; title: string }>;
    filters?: {
        tab?: 'all' | 'need_review' | 'in_process' | 'decided';
        search?: string;
        vacancy?: string;
        status?: string;
        disability?: string;
        stage?: string;
        decision?: string;
        date_range?: string;
    };
}

export default function CompanyApplicationsIndex({
    applications = {
        data: [],
        current_page: 1,
        last_page: 1,
        total: 0,
        from: 0,
        to: 0,
        links: [],
    },
    stats = {
        all: 0,
        need_review: 0,
        in_process: 0,
        decided: 0,
    },
    vacancies = [],
    filters = { tab: 'all' },
}: Props): ReactElement {
    const activeTab = filters?.tab || 'all';

    // Filters state
    const [search, setSearch] = useState<string>(filters?.search || '');
    const [vacancyFilter, setVacancyFilter] = useState<string>(filters?.vacancy || 'all');
    const [disabilityFilter, setDisabilityFilter] = useState<string>(filters?.disability || 'all');
    const [stageFilter, setStageFilter] = useState<string>(filters?.stage || 'all');
    const [dateFilter, setDateFilter] = useState<string>(filters?.date_range || 'all');

    // View & Drawer state
    const [viewMode, setViewMode] = useState<'table' | 'kanban'>('table');
    const [selectedIds, setSelectedIds] = useState<number[]>([]);
    const [selectedApp, setSelectedApp] = useState<ApplicationItem | null>(null);
    const [drawerTab, setDrawerTab] = useState<'detail' | 'documents' | 'timeline'>('detail');

    // Guided Flow Modals state (Action-Driven Pipeline)
    type FlowActionType = 'screening' | 'assessment' | 'offering' | 'hire' | 'reopen';
    const [flowModal, setFlowModal] = useState<{ app: ApplicationItem; action: FlowActionType } | null>(null);
    const [flowNotes, setFlowNotes] = useState<string>('');
    const [isUpdatingStatus, setIsUpdatingStatus] = useState<boolean>(false);
    const [sendEmailNotif, setSendEmailNotif] = useState<boolean>(true);
    const [emailExtraNote, setEmailExtraNote] = useState<string>('');
    const [showInlineCv, setShowInlineCv] = useState<boolean>(false);

    // Structured Interview Schedule Modal
    const [interviewModalApp, setInterviewModalApp] = useState<ApplicationItem | null>(null);
    const [ivDate, setIvDate] = useState<string>('');
    const [ivTime, setIvTime] = useState<string>('10:00');
    const [ivMode, setIvMode] = useState<'online' | 'onsite'>('online');
    const [ivLocation, setIvLocation] = useState<string>('');
    const [ivNeedJbi, setIvNeedJbi] = useState<boolean>(false);
    const [ivIncludeAssessment, setIvIncludeAssessment] = useState<boolean>(false);
    const [ivAssessmentNote, setIvAssessmentNote] = useState<string>('');
    const [ivExtraNotes, setIvExtraNotes] = useState<string>('');

    // Reject Modal with Empathetic Presets
    const [rejectModalApp, setRejectModalApp] = useState<ApplicationItem | null>(null);
    const [rejectNotes, setRejectNotes] = useState<string>('');

    const [notifyModalApp, setNotifyModalApp] = useState<ApplicationItem | null>(null);
    const [notifySubject, setNotifySubject] = useState<string>('');
    const [notifyMessage, setNotifyMessage] = useState<string>('');
    const [isSendingNotify, setIsSendingNotify] = useState<boolean>(false);

    const [chatModal, setChatModal] = useState<{ id: number; name: string; avatar?: string | null } | null>(null);
    const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

    const isFilteringApps = useNavigationLoading({ pathPrefix: '/company/applications' });

    // Avatar image error fallback tracking
    const [imgErrors, setImgErrors] = useState<Record<number, boolean>>({});

    const handleImgError = (appId: number) => {
        setImgErrors((prev) => ({ ...prev, [appId]: true }));
    };

    // Apply Filter Function
    const applyFilters = (overrides: Record<string, string | undefined> = {}): void => {
        const queryParams = {
            tab: activeTab,
            search: search || undefined,
            vacancy: vacancyFilter !== 'all' ? vacancyFilter : undefined,
            disability: disabilityFilter !== 'all' ? disabilityFilter : undefined,
            stage: stageFilter !== 'all' ? stageFilter : undefined,
            date_range: dateFilter !== 'all' ? dateFilter : undefined,
            ...overrides,
        };

        router.get('/company/applications', queryParams, {
            preserveState: true,
            preserveScroll: true,
        });
    };

    // Interactive KPI Card filter handler (clicking an active card resets to 'all')
    const handleTabChange = (newTab: 'all' | 'need_review' | 'in_process' | 'decided'): void => {
        const nextTab = newTab !== 'all' && activeTab === newTab ? 'all' : newTab;
        setStageFilter('all');
        if (nextTab !== 'all' && viewMode === 'kanban') {
            setViewMode('table');
        }
        applyFilters({ tab: nextTab, stage: undefined });
    };

    const handleViewModeChange = (mode: 'table' | 'kanban'): void => {
        setViewMode(mode);
        if (mode === 'kanban' && (activeTab !== 'all' || stageFilter !== 'all')) {
            setStageFilter('all');
            applyFilters({ tab: 'all', stage: undefined });
        }
    };

    // Reset Filter Function
    const handleResetFilters = (): void => {
        setSearch('');
        setVacancyFilter('all');
        setDisabilityFilter('all');
        setStageFilter('all');
        setDateFilter('all');
        router.get('/company/applications', { tab: 'all' }, { preserveState: true, preserveScroll: true });
    };

    // Checkbox toggles
    const appList = applications?.data ?? [];
    const toggleSelectAll = (): void => {
        if (selectedIds.length === appList.length && appList.length > 0) {
            setSelectedIds([]);
        } else {
            setSelectedIds(appList.map((a) => a.id));
        }
    };

    const toggleSelectOne = (id: number): void => {
        if (selectedIds.includes(id)) {
            setSelectedIds(selectedIds.filter((item) => item !== id));
        } else {
            setSelectedIds([...selectedIds, id]);
        }
    };

    // Pipeline Stage Helpers (Action-Driven Flow)
    const getStageKey = (app: ApplicationItem): NonNullable<ApplicationItem['stage_key']> => {
        if (app.stage_key) return app.stage_key;
        const notesLower = (app.status_notes || '').toLowerCase();
        if (app.status === 'submitted') return 'submitted';
        if (app.status === 'reviewed') {
            return notesLower.includes('asesmen') || notesLower.includes('tes') ? 'assessment' : 'screening';
        }
        if (app.status === 'interview') {
            return notesLower.includes('penawaran') || notesLower.includes('offering') ? 'offering' : 'interview';
        }
        if (app.status === 'hired') return 'hired';
        return 'rejected';
    };

    const getPrimaryFlowConfig = (
        app: ApplicationItem
    ): {
        label: string;
        kind: 'flow' | 'interview';
        action?: 'screening' | 'assessment' | 'offering' | 'hire' | 'reopen';
        buttonClass: string;
    } | null => {
        const stage = getStageKey(app);
        switch (stage) {
            case 'submitted':
                return {
                    label: 'Lolos Screening',
                    kind: 'flow',
                    action: 'screening',
                    buttonClass: 'bg-[#1769E0] hover:bg-[#1258c2] text-white',
                };
            case 'screening':
            case 'assessment':
                return {
                    label: 'Jadwalkan Wawancara',
                    kind: 'interview',
                    buttonClass: 'bg-cyan-700 hover:bg-cyan-800 text-white',
                };
            case 'interview':
            case 'offering':
                return {
                    label: 'Terima Kandidat',
                    kind: 'flow',
                    action: 'hire',
                    buttonClass: 'bg-emerald-600 hover:bg-emerald-700 text-white',
                };
            default:
                return null;
        }
    };

    const FLOW_META: Record<
        'screening' | 'assessment' | 'offering' | 'hire' | 'reopen',
        {
            title: string;
            fromLabel: string;
            toLabel: string;
            targetStatus: 'submitted' | 'reviewed' | 'interview' | 'hired';
            defaultNote: string;
            presets: string[];
            confirmLabel: string;
            btnClass: string;
        }
    > = {
        screening: {
            title: 'Loloskan ke Tahap Seleksi',
            fromLabel: 'Baru Masuk',
            toLabel: 'Seleksi Administrasi',
            targetStatus: 'reviewed',
            defaultNote: 'Berkas lamaran & CV memenuhi kualifikasi awal, lanjut ke peninjauan tim HR.',
            presets: [
                'Berkas lamaran & CV memenuhi kualifikasi awal, lanjut ke peninjauan tim HR.',
                'Profil dan pengalaman relevan dengan kebutuhan posisi, masuk tahap screening.',
            ],
            confirmLabel: 'Loloskan Screening',
            btnClass: 'bg-[#1769E0] hover:bg-[#1258c2] text-white',
        },
        assessment: {
            title: 'Kirim Tes Kemampuan / Asesmen',
            fromLabel: 'Seleksi Administrasi',
            toLabel: 'Tes Kemampuan (Asesmen)',
            targetStatus: 'reviewed',
            defaultNote: 'Kandidat diundang mengikuti tes kemampuan / asesmen teknis sesuai panduan terlampir.',
            presets: [
                'Kandidat diundang mengikuti tes kemampuan / asesmen teknis sesuai panduan terlampir.',
                'Silakan selesaikan studi kasus asesmen dalam 3 hari kerja dan kirimkan melalui fitur Pesan.',
            ],
            confirmLabel: 'Kirim ke Tahap Tes',
            btnClass: 'bg-amber-600 hover:bg-amber-700 text-white',
        },
        offering: {
            title: 'Kirim Penawaran Kerja (Offering)',
            fromLabel: 'Wawancara',
            toLabel: 'Penawaran Kerja (Offering)',
            targetStatus: 'interview',
            defaultNote: 'Selamat! Anda lolos wawancara dan kami mengirimkan surat penawaran kerja (offering) untuk posisi ini.',
            presets: [
                'Selamat! Anda lolos wawancara dan kami mengirimkan surat penawaran kerja (offering) untuk posisi ini.',
                'Detail kompensasi dan jadwal mulai kerja penawaran telah dikirimkan melalui pesan/email.',
            ],
            confirmLabel: 'Kirim Penawaran',
            btnClass: 'bg-cyan-600 hover:bg-cyan-700 text-white',
        },
        hire: {
            title: 'Terima Kandidat (Lulus Seleksi)',
            fromLabel: 'Wawancara / Offering',
            toLabel: 'Diterima (Lulus Seleksi)',
            targetStatus: 'hired',
            defaultNote: 'Selamat bergabung! Anda dinyatakan lulus seluruh tahapan seleksi. Tim HR akan segera menghubungi untuk onboarding.',
            presets: [
                'Selamat bergabung! Anda dinyatakan lulus seluruh tahapan seleksi. Tim HR akan segera menghubungi untuk onboarding.',
                'Keputusan final: Diterima. Silakan pantau pesan masuk untuk proses tanda tangan kontrak dan persiapan kerja inklusif.',
            ],
            confirmLabel: 'Konfirmasi Terima Kandidat ✓',
            btnClass: 'bg-emerald-600 hover:bg-emerald-700 text-white',
        },
        reopen: {
            title: 'Tinjau Ulang Lamaran',
            fromLabel: 'Keputusan Final',
            toLabel: 'Seleksi Administrasi',
            targetStatus: 'reviewed',
            defaultNote: 'Lamaran dibuka kembali untuk peninjauan ulang oleh tim HR.',
            presets: ['Lamaran dibuka kembali untuk peninjauan ulang oleh tim HR.'],
            confirmLabel: 'Buka Kembali ke Seleksi',
            btnClass: 'bg-[#1769E0] hover:bg-[#1258c2] text-white',
        },
    };

    const openFlowAction = (
        app: ApplicationItem,
        action: 'screening' | 'assessment' | 'offering' | 'hire' | 'reopen',
        preserveEmailOptions = false
    ): void => {
        setInterviewModalApp(null);
        setRejectModalApp(null);
        setFlowModal({ app, action });
        setFlowNotes(FLOW_META[action].defaultNote);
        if (!preserveEmailOptions) {
            setSendEmailNotif(true);
            setEmailExtraNote('');
            setShowInlineCv(false);
        }
    };

    const openInterviewModal = (app: ApplicationItem, preserveEmailOptions = false): void => {
        setFlowModal(null);
        setRejectModalApp(null);
        setInterviewModalApp(app);
        const tomorrow = new Date(Date.now() + 86400000 - new Date().getTimezoneOffset() * 60000)
            .toISOString()
            .slice(0, 10);
        setIvDate(tomorrow);
        setIvTime('10:00');
        setIvMode('online');
        setIvLocation('');
        setIvNeedJbi(false);
        setIvIncludeAssessment(false);
        setIvAssessmentNote('');
        setIvExtraNotes('');
        if (!preserveEmailOptions) {
            setSendEmailNotif(true);
            setEmailExtraNote('');
            setShowInlineCv(false);
        }
    };

    const openRejectModal = (app: ApplicationItem, preserveEmailOptions = false): void => {
        setFlowModal(null);
        setInterviewModalApp(null);
        setRejectModalApp(app);
        setRejectNotes('Terima kasih telah melamar. Saat ini profil Anda belum dapat kami lanjutkan karena kebutuhan kualifikasi posisi yang lebih spesifik.');
        if (!preserveEmailOptions) {
            setSendEmailNotif(true);
            setEmailExtraNote('');
            setShowInlineCv(false);
        }
    };

    const closeWorkflowModal = (): void => {
        setFlowModal(null);
        setInterviewModalApp(null);
        setRejectModalApp(null);
    };

    const executeStatusTransition = (
        app: ApplicationItem,
        targetStatus: string,
        notes: string,
        successMsg: string,
        onDone: () => void
    ): void => {
        setIsUpdatingStatus(true);
        router.patch(
            `/company/applications/${app.id}/status`,
            {
                status: targetStatus,
                status_notes: notes,
                send_email: sendEmailNotif,
                email_note: sendEmailNotif && emailExtraNote.trim() ? emailExtraNote.trim() : null,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setIsUpdatingStatus(false);
                    onDone();
                    setFeedbackMessage(successMsg);
                    setTimeout(() => setFeedbackMessage(null), 4000);

                    if (selectedApp && selectedApp.id === app.id) {
                        setSelectedApp({
                            ...selectedApp,
                            status: targetStatus as any,
                            status_notes: notes || selectedApp.status_notes,
                        });
                    }
                },
                onError: () => {
                    setIsUpdatingStatus(false);
                },
            }
        );
    };

    const submitFlowUpdate = (e: React.FormEvent): void => {
        e.preventDefault();
        if (!flowModal) return;
        const meta = FLOW_META[flowModal.action];
        executeStatusTransition(
            flowModal.app,
            meta.targetStatus,
            flowNotes,
            `${flowModal.app.candidate?.name || 'Kandidat'} berhasil dialirkan ke tahap: ${meta.toLabel}.`,
            () => setFlowModal(null)
        );
    };

    const submitInterviewInvite = (e: React.FormEvent): void => {
        e.preventDefault();
        if (!interviewModalApp) return;

        const formattedDate = ivDate
            ? new Date(ivDate).toLocaleDateString('id-ID', {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
              })
            : ivDate;
        const modeText = ivMode === 'online' ? 'Online (Video Call)' : 'Tatap Muka di Kantor';
        const parts = [
            `Undangan Wawancara (${modeText}) pada ${formattedDate} pukul ${ivTime} WIB.`,
            ivLocation.trim() ? `Lokasi / Tautan: ${ivLocation.trim()}.` : null,
            ivIncludeAssessment
                ? `Tes Kemampuan / Asesmen: ${ivAssessmentNote.trim() || 'Disertakan bersama tahapan wawancara.'}`
                : null,
            ivNeedJbi ? 'Akomodasi Inklusif: Tersedia dukungan Juru Bahasa Isyarat (JBI) & teks tertulis.' : null,
            ivExtraNotes.trim() ? `Catatan: ${ivExtraNotes.trim()}` : null,
        ].filter(Boolean);

        executeStatusTransition(
            interviewModalApp,
            'interview',
            parts.join(' '),
            `Undangan wawancara untuk ${interviewModalApp.candidate?.name || 'Kandidat'} berhasil dijadwalkan.`,
            () => setInterviewModalApp(null)
        );
    };

    const submitRejectDecision = (e: React.FormEvent): void => {
        e.preventDefault();
        if (!rejectModalApp) return;
        executeStatusTransition(
            rejectModalApp,
            'rejected',
            rejectNotes,
            `Keputusan untuk ${rejectModalApp.candidate?.name || 'Kandidat'} telah disimpan.`,
            () => setRejectModalApp(null)
        );
    };

    // Handle Send Custom Email via Prosera on Company Behalf
    const submitSendNotification = (e: React.FormEvent): void => {
        e.preventDefault();
        if (!notifyModalApp) return;

        setIsSendingNotify(true);
        router.post(
            `/company/applications/${notifyModalApp.id}/notify`,
            {
                subject: notifySubject,
                message: notifyMessage,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setIsSendingNotify(false);
                    setNotifyModalApp(null);
                    setNotifySubject('');
                    setNotifyMessage('');
                    setFeedbackMessage('Email berhasil dikirim melalui Prosera atas nama perusahaan.');
                    setTimeout(() => setFeedbackMessage(null), 3500);
                },
                onError: () => {
                    setIsSendingNotify(false);
                },
            }
        );
    };

    // Helper: Render status & stage badge (Tab 1: Semua Lamaran)
    const renderStatusStageBadge = (app: ApplicationItem): ReactElement => {
        if (app.status === 'submitted') {
            return (
                <div className="inline-flex items-center gap-1.5 rounded-2xl bg-amber-50 px-3 py-1 text-xs border border-amber-200/70 text-amber-700">
                    <Clock className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                    <div>
                        <p className="font-bold leading-none text-amber-800">Perlu Ditinjau</p>
                        <p className="mt-0.5 text-[10px] text-amber-600 font-medium">Menunggu review HR</p>
                    </div>
                </div>
            );
        }

        if (app.status === 'reviewed') {
            return (
                <div className="inline-flex items-center gap-1.5 rounded-2xl bg-blue-50 px-3 py-1 text-xs border border-blue-200/70 text-[#1769E0]">
                    <RefreshCw className="h-3.5 w-3.5 text-[#1769E0] shrink-0" />
                    <div>
                        <p className="font-bold leading-none text-[#102B4B]">Dalam Proses</p>
                        <p className="mt-0.5 text-[10px] text-[#1769E0] font-medium">{app.stage_label}</p>
                    </div>
                </div>
            );
        }

        if (app.status === 'interview') {
            return (
                <div className="inline-flex items-center gap-1.5 rounded-2xl bg-blue-50 px-3 py-1 text-xs border border-blue-200/70 text-[#1769E0]">
                    <Users className="h-3.5 w-3.5 text-[#1769E0] shrink-0" />
                    <div>
                        <p className="font-bold leading-none text-[#102B4B]">Dalam Proses</p>
                        <p className="mt-0.5 text-[10px] text-[#1769E0] font-medium">{app.stage_label}</p>
                    </div>
                </div>
            );
        }

        if (app.status === 'hired') {
            return (
                <div className="inline-flex items-center gap-1.5 rounded-2xl bg-emerald-50 px-3 py-1 text-xs border border-emerald-200/70 text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <div>
                        <p className="font-bold leading-none text-emerald-800">Diterima</p>
                        <p className="mt-0.5 text-[10px] text-emerald-600 font-medium">{app.stage_label}</p>
                    </div>
                </div>
            );
        }

        if (app.status === 'rejected') {
            return (
                <div className="inline-flex items-center gap-1.5 rounded-2xl bg-rose-50 px-3 py-1 text-xs border border-rose-200/70 text-rose-700">
                    <XCircle className="h-3.5 w-3.5 text-rose-500 shrink-0" />
                    <div>
                        <p className="font-bold leading-none text-rose-800">Ditolak</p>
                        <p className="mt-0.5 text-[10px] text-rose-600 font-medium">{app.stage_label}</p>
                    </div>
                </div>
            );
        }

        return (
            <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                {app.status_label}
            </span>
        );
    };

    // Helper: Render progress dots for tab 'in_process' (Reference Image 3)
    const renderProgressStepper = (step: number): ReactElement => {
        return (
            <div className="flex flex-col gap-1">
                <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4].map((i) => (
                        <div key={i} className="flex items-center">
                            <span
                                className={`h-2.5 w-2.5 rounded-full transition-colors ${
                                    i <= step ? 'bg-[#1769E0]' : 'bg-slate-200'
                                }`}
                            />
                            {i < 4 && (
                                <span
                                    className={`h-0.5 w-4 ${
                                        i < step ? 'bg-[#1769E0]' : 'bg-slate-200'
                                    }`}
                                />
                            )}
                        </div>
                    ))}
                </div>
                <span className="text-[11px] font-semibold text-slate-500">
                    {step} dari 4 tahap
                </span>
            </div>
        );
    };

    // Helper: Render Stage Pill for tab 'in_process'
    const renderStagePill = (stage: string): ReactElement => {
        const lower = (stage || '').toLowerCase();
        if (lower.includes('admin')) {
            return (
                <span className="inline-flex items-center gap-1 rounded-xl bg-blue-50 px-2.5 py-1 text-xs font-bold text-[#1769E0]">
                    <Search className="h-3 w-3" />
                    <span>Seleksi Administrasi</span>
                </span>
            );
        }
        if (lower.includes('wawancara') || lower.includes('interview')) {
            return (
                <span className="inline-flex items-center gap-1 rounded-xl bg-[#E0F9FB] px-2.5 py-1 text-xs font-bold text-[#023D87]">
                    <Users className="h-3 w-3" />
                    <span>Wawancara</span>
                </span>
            );
        }
        if (lower.includes('tes') || lower.includes('asesmen')) {
            return (
                <span className="inline-flex items-center gap-1 rounded-xl bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700">
                    <FileText className="h-3 w-3" />
                    <span>Tes Kemampuan</span>
                </span>
            );
        }
        if (lower.includes('penawaran') || lower.includes('offering')) {
            return (
                <span className="inline-flex items-center gap-1 rounded-xl bg-cyan-50 px-2.5 py-1 text-xs font-bold text-cyan-700">
                    <Handshake className="h-3 w-3" />
                    <span>Penawaran Kerja</span>
                </span>
            );
        }
        return (
            <span className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">
                {stage || 'Seleksi'}
            </span>
        );
    };

    return (
        <CompanyLayout>
            <Head title="Lamaran Masuk - Prosera Perusahaan" />

            <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 space-y-6">
                {/* Header Title */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#102B4B]">
                            Lamaran Masuk
                        </h1>
                        <p className="mt-1 text-xs sm:text-sm text-slate-500 font-medium">
                            Proses seleksi lamaran kerja aktif per lowongan: tinjau CV, jadwalkan wawancara, kirim pesan, dan tentukan kelulusan.
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                        <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
                            <button
                                type="button"
                                onClick={() => handleViewModeChange('table')}
                                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                                    viewMode === 'table'
                                        ? 'bg-white text-[#1769E0] shadow-xs'
                                        : 'text-slate-500 hover:text-slate-800'
                                }`}
                            >
                                <LayoutList className="h-3.5 w-3.5" />
                                <span>Tabel</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => handleViewModeChange('kanban')}
                                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                                    viewMode === 'kanban'
                                        ? 'bg-white text-[#1769E0] shadow-xs'
                                        : 'text-slate-500 hover:text-slate-800'
                                }`}
                            >
                                <Kanban className="h-3.5 w-3.5" />
                                <span>Papan Alur</span>
                            </button>
                        </div>

                        <Link
                            href="/company/candidates"
                            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-[#102B4B] shadow-xs hover:bg-slate-50 transition"
                        >
                            <Users className="h-4 w-4 text-[#1769E0]" />
                            <span>Lihat Database Kandidat</span>
                            <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                        </Link>
                    </div>
                </div>

                {/* Feedback Alert */}
                {feedbackMessage && (
                    <div className="flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800 shadow-sm animate-in fade-in">
                        <div className="flex items-center gap-2">
                            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                            <span>{feedbackMessage}</span>
                        </div>
                        <button
                            type="button"
                            onClick={() => setFeedbackMessage(null)}
                            className="text-emerald-700 hover:text-emerald-900"
                        >
                            ✕
                        </button>
                    </div>
                )}

                {/* 4 Interactive KPI Filter Cards */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {/* Card 1: Semua Lamaran */}
                    <button
                        type="button"
                        onClick={() => handleTabChange('all')}
                        className={`group text-left rounded-2xl border p-5 transition shadow-sm hover:shadow-md cursor-pointer ${
                            activeTab === 'all'
                                ? 'border-[#1769E0] bg-blue-50/20 ring-2 ring-[#1769E0]/20'
                                : 'border-slate-100 bg-white hover:border-slate-200'
                        }`}
                    >
                        <div className="flex items-center justify-between gap-2">
                            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-[#1769E0]">
                                <Users className="h-6 w-6" />
                            </div>
                            <span
                                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold transition ${
                                    activeTab === 'all'
                                        ? 'bg-[#1769E0] text-white'
                                        : 'bg-slate-100 text-slate-400 opacity-0 group-hover:opacity-100'
                                }`}
                            >
                                {activeTab === 'all' ? 'Filter Aktif' : 'Tampilkan Semua'}
                            </span>
                        </div>
                        <div className="mt-3">
                            <p className="text-xs font-bold text-slate-500">Semua Lamaran</p>
                            <p className="mt-1 text-3xl font-black text-[#102B4B]">
                                {(stats?.all ?? 0).toLocaleString('id-ID')}
                            </p>
                            <p className="mt-1 text-[11px] text-slate-400 font-medium">
                                Total lamaran yang diterima
                            </p>
                        </div>
                    </button>

                    {/* Card 2: Perlu Ditinjau */}
                    <button
                        type="button"
                        onClick={() => handleTabChange('need_review')}
                        className={`group text-left rounded-2xl border p-5 transition shadow-sm hover:shadow-md cursor-pointer ${
                            activeTab === 'need_review'
                                ? 'border-amber-400 bg-amber-50/20 ring-2 ring-amber-400/20'
                                : 'border-slate-100 bg-white hover:border-slate-200'
                        }`}
                    >
                        <div className="flex items-center justify-between gap-2">
                            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
                                <FileSearch className="h-6 w-6" />
                            </div>
                            <span
                                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold transition ${
                                    activeTab === 'need_review'
                                        ? 'bg-amber-500 text-white'
                                        : 'bg-slate-100 text-slate-500 opacity-0 group-hover:opacity-100'
                                }`}
                            >
                                {activeTab === 'need_review' ? 'Filter Aktif' : 'Klik Filter'}
                            </span>
                        </div>
                        <div className="mt-3">
                            <p className="text-xs font-bold text-slate-500">Perlu Ditinjau</p>
                            <p className="mt-1 text-3xl font-black text-[#102B4B]">
                                {(stats?.need_review ?? 0).toLocaleString('id-ID')}
                            </p>
                            <p className="mt-1 text-[11px] text-slate-400 font-medium">
                                Lamaran baru menunggu review
                            </p>
                        </div>
                    </button>

                    {/* Card 3: Proses Seleksi */}
                    <button
                        type="button"
                        onClick={() => handleTabChange('in_process')}
                        className={`group text-left rounded-2xl border p-5 transition shadow-sm hover:shadow-md cursor-pointer ${
                            activeTab === 'in_process'
                                ? 'border-cyan-500 bg-cyan-50/40 ring-2 ring-cyan-500/20'
                                : 'border-slate-100 bg-white hover:border-slate-200'
                        }`}
                    >
                        <div className="flex items-center justify-between gap-2">
                            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E0F9FB] text-[#008899]">
                                <Layers className="h-6 w-6" />
                            </div>
                            <span
                                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold transition ${
                                    activeTab === 'in_process'
                                        ? 'bg-cyan-700 text-white'
                                        : 'bg-slate-100 text-slate-500 opacity-0 group-hover:opacity-100'
                                }`}
                            >
                                {activeTab === 'in_process' ? 'Filter Aktif' : 'Klik Filter'}
                            </span>
                        </div>
                        <div className="mt-3">
                            <p className="text-xs font-bold text-slate-500">Proses Seleksi</p>
                            <p className="mt-1 text-3xl font-black text-[#102B4B]">
                                {(stats?.in_process ?? 0).toLocaleString('id-ID')}
                            </p>
                            <p className="mt-1 text-[11px] text-slate-400 font-medium">
                                Lamaran dalam tahapan seleksi
                            </p>
                        </div>
                    </button>

                    {/* Card 4: Keputusan Lamaran */}
                    <button
                        type="button"
                        onClick={() => handleTabChange('decided')}
                        className={`group text-left rounded-2xl border p-5 transition shadow-sm hover:shadow-md cursor-pointer ${
                            activeTab === 'decided'
                                ? 'border-emerald-400 bg-emerald-50/20 ring-2 ring-emerald-400/20'
                                : 'border-slate-100 bg-white hover:border-slate-200'
                        }`}
                    >
                        <div className="flex items-center justify-between gap-2">
                            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                                <CheckCircle2 className="h-6 w-6" />
                            </div>
                            <span
                                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold transition ${
                                    activeTab === 'decided'
                                        ? 'bg-emerald-600 text-white'
                                        : 'bg-slate-100 text-slate-500 opacity-0 group-hover:opacity-100'
                                }`}
                            >
                                {activeTab === 'decided' ? 'Filter Aktif' : 'Klik Filter'}
                            </span>
                        </div>
                        <div className="mt-3">
                            <p className="text-xs font-bold text-slate-500">Keputusan Lamaran</p>
                            <p className="mt-1 text-3xl font-black text-[#102B4B]">
                                {(stats?.decided ?? 0).toLocaleString('id-ID')}
                            </p>
                            <p className="mt-1 text-[11px] text-slate-400 font-medium">
                                Telah diputuskan (diterima/ditolak)
                            </p>
                        </div>
                    </button>
                </div>

                {/* Unified Filter Controls Bar */}
                <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
                    <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
                        {/* Search Input */}
                        <div className="relative flex-1 min-w-[200px]">
                            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') applyFilters({ search });
                                }}
                                placeholder="Cari nama kandidat, posisi, atau kata kunci..."
                                className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-2.5 text-xs font-medium text-slate-800 placeholder-slate-400 focus:border-[#1769E0] focus:outline-none focus:ring-1 focus:ring-[#1769E0]"
                            />
                        </div>

                        {/* Consistent Dropdown Filters */}
                        <div className="flex flex-wrap xl:flex-nowrap items-center gap-2 shrink-0">
                            {/* Lowongan Dropdown */}
                            <select
                                value={vacancyFilter}
                                onChange={(e) => {
                                    setVacancyFilter(e.target.value);
                                    applyFilters({ vacancy: e.target.value });
                                }}
                                className="h-10 max-w-[165px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 focus:border-[#1769E0] focus:outline-none"
                            >
                                <option value="all">Semua Lowongan</option>
                                {vacancies?.map((v) => (
                                    <option key={v.id} value={v.id}>
                                        {v.title}
                                    </option>
                                ))}
                            </select>

                            {/* Unified Pipeline Stage Filter */}
                            <select
                                value={stageFilter}
                                onChange={(e) => {
                                    const val = e.target.value;
                                    setStageFilter(val);
                                    if (val !== 'all' && viewMode === 'kanban') {
                                        setViewMode('table');
                                    }
                                    applyFilters({ stage: val === 'all' ? undefined : val });
                                }}
                                className="h-10 max-w-[175px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 focus:border-[#1769E0] focus:outline-none"
                            >
                                <option value="all">Semua Tahap</option>
                                <option value="submitted">Baru Masuk (Perlu Ditinjau)</option>
                                <option value="admin">Screening Administrasi</option>
                                <option value="interview">Wawancara</option>
                                <option value="offering">Penawaran Kerja (Offering)</option>
                                <option value="hired">Diterima (Lulus)</option>
                                <option value="rejected">Tidak Lolos</option>
                            </select>

                            {/* Disabilitas Filter */}
                            <select
                                value={disabilityFilter}
                                onChange={(e) => {
                                    setDisabilityFilter(e.target.value);
                                    applyFilters({ disability: e.target.value });
                                }}
                                className="h-10 max-w-[165px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 focus:border-[#1769E0] focus:outline-none"
                            >
                                <option value="all">Semua Profil</option>
                                <option value="fisik">Disabilitas Fisik (Kursi Roda)</option>
                                <option value="rungu">Disabilitas Rungu / Wicara</option>
                                <option value="netra">Disabilitas Netra</option>
                                <option value="intelektual">Neurodivergent / Autisme</option>
                                <option value="non_disability">Non-Disabilitas</option>
                            </select>

                            {/* Date Filter */}
                            <select
                                value={dateFilter}
                                onChange={(e) => {
                                    setDateFilter(e.target.value);
                                    applyFilters({ date_range: e.target.value });
                                }}
                                className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 focus:border-[#1769E0] focus:outline-none shrink-0"
                            >
                                <option value="all">Semua Tanggal</option>
                                <option value="7_days">7 Hari Terakhir</option>
                                <option value="30_days">30 Hari Terakhir</option>
                                <option value="this_month">Bulan Ini</option>
                            </select>

                            {/* Reset Filter Button */}
                            <button
                                type="button"
                                onClick={handleResetFilters}
                                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition cursor-pointer"
                                title="Reset Semua Filter"
                            >
                                <Filter className="h-4 w-4" />
                            </button>
                        </div>
                    </div>
                </div>

                {/* Kanban Pipeline Board View */}
                {viewMode === 'kanban' ? (
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
                        {[
                            {
                                id: 'submitted',
                                title: '1. Baru Masuk',
                                subtitle: 'Menunggu screening awal HR',
                                badgeColor: 'bg-amber-100 text-amber-800',
                                borderTop: 'border-t-amber-400',
                                items: appList.filter((a) => a.status === 'submitted'),
                            },
                            {
                                id: 'reviewed',
                                title: '2. Screening Admin',
                                subtitle: 'Peninjauan awal berkas pelamar',
                                badgeColor: 'bg-blue-100 text-[#1769E0]',
                                borderTop: 'border-t-[#1769E0]',
                                items: appList.filter((a) => a.status === 'reviewed'),
                            },
                            {
                                id: 'interview',
                                title: '3. Wawancara & Offering',
                                subtitle: 'Sesi wawancara, tes opsional & penawaran',
                                badgeColor: 'bg-[#E0F9FB] text-[#023D87]',
                                borderTop: 'border-t-cyan-600',
                                items: appList.filter((a) => a.status === 'interview'),
                            },
                            {
                                id: 'decided',
                                title: '4. Keputusan Akhir',
                                subtitle: 'Diterima atau tidak lolos',
                                badgeColor: 'bg-emerald-100 text-emerald-700',
                                borderTop: 'border-t-emerald-500',
                                items: appList.filter((a) => ['hired', 'rejected', 'withdrawn'].includes(a.status)),
                            },
                        ].map((col) => (
                            <div
                                key={col.id}
                                className={`flex flex-col rounded-2xl border border-slate-200/80 border-t-4 ${col.borderTop} bg-slate-50/60 p-3.5 space-y-3 min-h-[340px]`}
                            >
                                <div className="flex items-start justify-between gap-2 px-1">
                                    <div>
                                        <h3 className="text-xs font-extrabold text-[#102B4B]">{col.title}</h3>
                                        <p className="text-[11px] text-slate-500">{col.subtitle}</p>
                                    </div>
                                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${col.badgeColor}`}>
                                        {col.items.length}
                                    </span>
                                </div>

                                <div className="space-y-2.5 flex-1">
                                    {col.items.length > 0 ? (
                                        col.items.map((app) => {
                                            const nextCfg = getPrimaryFlowConfig(app);
                                            const stage = getStageKey(app);
                                            return (
                                                <div
                                                    key={app.id}
                                                    className="rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-2xs hover:shadow-sm transition space-y-2.5"
                                                >
                                                    <div className="flex items-start justify-between gap-2">
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setSelectedApp(app);
                                                                setDrawerTab('detail');
                                                            }}
                                                            className="text-left min-w-0 cursor-pointer group"
                                                        >
                                                            <p className="text-xs font-extrabold text-[#102B4B] group-hover:text-[#1769E0] truncate">
                                                                {app.candidate?.name}
                                                            </p>
                                                            <p className="text-[11px] font-semibold text-slate-500 truncate">
                                                                {app.vacancy?.title}
                                                            </p>
                                                        </button>
                                                        <span className="text-[10px] font-medium text-slate-400 shrink-0">
                                                            {app.applied_at}
                                                        </span>
                                                    </div>

                                                    <div className="flex flex-wrap items-center gap-1.5">
                                                        <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${app.status_color}`}>
                                                            {app.stage_badge || app.status_label}
                                                        </span>
                                                        {app.candidate?.disability_list?.length > 0 && (
                                                            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200/60 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                                                                <Accessibility className="h-2.5 w-2.5" />
                                                                {app.candidate.disability_type}
                                                            </span>
                                                        )}
                                                    </div>

                                                    <div className="flex items-center justify-between gap-1.5 pt-2 border-t border-slate-100">
                                                        {nextCfg ? (
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    nextCfg.kind === 'interview'
                                                                        ? openInterviewModal(app)
                                                                        : openFlowAction(app, nextCfg.action!)
                                                                }
                                                                className={`flex-1 inline-flex items-center justify-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition cursor-pointer ${nextCfg.buttonClass}`}
                                                            >
                                                                <span>{nextCfg.label}</span>
                                                                <ArrowRight className="h-3 w-3" />
                                                            </button>
                                                        ) : (
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    setSelectedApp(app);
                                                                    setDrawerTab('detail');
                                                                }}
                                                                className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                                                            >
                                                                <Eye className="h-3 w-3" />
                                                                <span>Lihat Ringkasan</span>
                                                            </button>
                                                        )}

                                                        {stage !== 'hired' && stage !== 'rejected' && (
                                                            <button
                                                                type="button"
                                                                onClick={() => openRejectModal(app)}
                                                                className="rounded-lg border border-rose-200 bg-rose-50/70 px-2 py-1.5 text-[11px] font-bold text-rose-600 hover:bg-rose-100 transition cursor-pointer"
                                                                title="Tidak Lolos"
                                                            >
                                                                <X className="h-3.5 w-3.5" />
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        })
                                    ) : (
                                        <div className="flex h-36 items-center justify-center rounded-xl border border-dashed border-slate-200 text-[11px] font-semibold text-slate-400 text-center px-3">
                                            Belum ada lamaran pada tahap ini
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                /* Table Card */
                <div className="rounded-2xl border border-slate-100 dark:border-white/10 bg-white dark:bg-[#071336] shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-slate-100 dark:border-white/10 bg-slate-50/60 dark:bg-[#050E2E] text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                    <th className="w-10 py-3.5 pl-4 pr-2">
                                        <input
                                            type="checkbox"
                                            checked={
                                                selectedIds.length === appList.length &&
                                                appList.length > 0
                                            }
                                            onChange={toggleSelectAll}
                                            className="h-4 w-4 rounded border-slate-300 dark:border-white/20 dark:bg-[#050E2E] text-[#1769E0] focus:ring-[#1769E0]"
                                        />
                                    </th>
                                    <th className="py-3.5 px-3 min-w-[200px]">Kandidat</th>
                                    <th className="py-3.5 px-3 min-w-[170px]">Posisi Dilamar</th>

                                    {/* Dynamic Columns based on active tab */}
                                    {activeTab === 'all' && (
                                        <>
                                            <th className="py-3.5 px-3 min-w-[180px]">Status & Tahap</th>
                                            <th className="py-3.5 px-3 min-w-[130px]">Tanggal Melamar</th>
                                        </>
                                    )}

                                    {activeTab === 'need_review' && (
                                        <>
                                            <th className="py-3.5 px-3 min-w-[130px]">Tanggal Melamar</th>
                                            <th className="py-3.5 px-3 min-w-[180px]">Status</th>
                                        </>
                                    )}

                                    {activeTab === 'in_process' && (
                                        <>
                                            <th className="py-3.5 px-3 min-w-[170px]">Tahap Seleksi</th>
                                            <th className="py-3.5 px-3 min-w-[160px]">Progress</th>
                                            <th className="py-3.5 px-3 min-w-[130px]">Update Terakhir</th>
                                        </>
                                    )}

                                    {activeTab === 'decided' && (
                                        <>
                                            <th className="py-3.5 px-3 min-w-[130px]">Keputusan</th>
                                            <th className="py-3.5 px-3 min-w-[140px]">Tanggal Keputusan</th>
                                            <th className="py-3.5 px-3 min-w-[220px]">Catatan</th>
                                        </>
                                    )}

                                    <th className="py-3.5 px-3 min-w-[205px]">Langkah Berikutnya</th>
                                    <th className="py-3.5 pl-2 pr-4 w-[92px] text-center">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-white/5 text-xs">
                                {isFilteringApps ? (
                                    <TableRowsSkeleton rows={5} cols={7} hasAvatar />
                                ) : appList.length > 0 ? (
                                    appList.map((app) => {
                                        const isSelected = selectedIds.includes(app.id);
                                        const hasAvatarImg = Boolean(app.candidate?.avatar) && !imgErrors[app.id];

                                        return (
                                            <tr
                                                key={app.id}
                                                className={`transition hover:bg-slate-50/70 dark:hover:bg-[#0E2254] ${
                                                    isSelected ? 'bg-blue-50/30 dark:bg-[#0B2256]' : ''
                                                }`}
                                            >
                                                {/* Checkbox */}
                                                <td className="py-4 pl-4 pr-2">
                                                    <input
                                                        type="checkbox"
                                                        checked={isSelected}
                                                        onChange={() => toggleSelectOne(app.id)}
                                                        className="h-4 w-4 rounded border-slate-300 text-[#1769E0] focus:ring-[#1769E0]"
                                                    />
                                                </td>

                                                {/* Kandidat Column */}
                                                <td className="py-4 px-3">
                                                    <div className="flex items-center gap-3">
                                                        <div className="relative h-10 w-10 shrink-0 rounded-full overflow-hidden border border-slate-200 shadow-sm">
                                                            {hasAvatarImg ? (
                                                                <img
                                                                    src={app.candidate.avatar!}
                                                                    alt={app.candidate.name}
                                                                    loading="lazy"
                                                                    decoding="async"
                                                                    className="h-full w-full object-cover"
                                                                    onError={() => handleImgError(app.id)}
                                                                />
                                                            ) : (
                                                                <div
                                                                    className={`h-full w-full flex items-center justify-center text-xs font-black shadow-sm ${
                                                                        app.candidate?.color || 'bg-blue-100 text-[#1769E0]'
                                                                    }`}
                                                                >
                                                                    {app.candidate?.initials || 'KD'}
                                                                </div>
                                                            )}
                                                        </div>
                                                        <div className="min-w-0">
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    setSelectedApp(app);
                                                                    setDrawerTab('detail');
                                                                }}
                                                                className="font-bold text-[#102B4B] hover:text-[#1769E0] hover:underline text-left truncate max-w-[180px] block cursor-pointer"
                                                                title={app.candidate?.name ?? 'Kandidat'}
                                                            >
                                                                {app.candidate?.name ?? 'Kandidat'}
                                                            </button>
                                                            <p className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-slate-500">
                                                                <GraduationCap className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                                                                <span className="truncate max-w-[180px]" title={app.candidate?.education || '-'}>
                                                                    {app.candidate?.education || '-'}
                                                                </span>
                                                            </p>
                                                        </div>
                                                    </div>
                                                </td>

                                                {/* Posisi Dilamar */}
                                                <td className="py-4 px-3 font-semibold text-slate-800">
                                                    <div className="truncate max-w-[200px]" title={app.vacancy?.title}>
                                                        {app.vacancy?.title ?? 'Posisi Umum'}
                                                    </div>
                                                </td>

                                                {/* TAB 1: Semua Lamaran */}
                                                {activeTab === 'all' && (
                                                    <>
                                                        <td className="py-4 px-3">
                                                            {renderStatusStageBadge(app)}
                                                        </td>
                                                        <td className="py-4 px-3 font-medium text-slate-600">
                                                            {app.applied_at}
                                                        </td>
                                                    </>
                                                )}

                                                {/* TAB 2: Perlu Ditinjau */}
                                                {activeTab === 'need_review' && (
                                                    <>
                                                        <td className="py-4 px-3 font-medium text-slate-600">
                                                            {app.applied_at}
                                                        </td>
                                                        <td className="py-4 px-3">
                                                            <div className="inline-flex items-center gap-1.5 rounded-2xl bg-amber-50 px-3 py-1 text-xs border border-amber-200/70 text-amber-700">
                                                                <Clock className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                                                                <div>
                                                                    <p className="font-bold leading-none text-amber-800">Perlu Ditinjau</p>
                                                                    <p className="mt-0.5 text-[10px] text-amber-600 font-medium">Menunggu review HR</p>
                                                                </div>
                                                            </div>
                                                        </td>
                                                    </>
                                                )}

                                                {/* TAB 3: Proses Seleksi */}
                                                {activeTab === 'in_process' && (
                                                    <>
                                                        <td className="py-4 px-3">
                                                            {renderStagePill(app.stage_label)}
                                                        </td>
                                                        <td className="py-4 px-3">
                                                            {renderProgressStepper(app.stage_step || 1)}
                                                        </td>
                                                        <td className="py-4 px-3 font-medium text-slate-600">
                                                            {app.updated_at}
                                                        </td>
                                                    </>
                                                )}

                                                {/* TAB 4: Keputusan Lamaran */}
                                                {activeTab === 'decided' && (
                                                    <>
                                                        <td className="py-4 px-3">
                                                            {app.status === 'hired' ? (
                                                                <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 border border-emerald-200">
                                                                    <Check className="h-3.5 w-3.5" />
                                                                    <span>Diterima</span>
                                                                </span>
                                                            ) : (
                                                                <span className="inline-flex items-center gap-1.5 rounded-xl bg-rose-50 px-3 py-1 text-xs font-bold text-rose-700 border border-rose-200">
                                                                    <X className="h-3.5 w-3.5" />
                                                                    <span>Ditolak</span>
                                                                </span>
                                                            )}
                                                        </td>
                                                        <td className="py-4 px-3 font-medium text-slate-600">
                                                            {app.decision_date || app.updated_at}
                                                        </td>
                                                        <td className="py-4 px-3">
                                                            <p className="text-xs text-slate-600 line-clamp-2 max-w-[240px]">
                                                                {app.status_notes}
                                                            </p>
                                                        </td>
                                                    </>
                                                )}

                                                {/* Langkah Berikutnya Column: Clean Workflow Step Only */}
                                                <td className="py-4 px-3">
                                                    <div className="flex items-center justify-between gap-2 w-[210px]">
                                                        {(() => {
                                                            const nextCfg = getPrimaryFlowConfig(app);
                                                            const stage = getStageKey(app);
                                                            if (!nextCfg) {
                                                                return (
                                                                    <>
                                                                        <span
                                                                            className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-bold whitespace-nowrap ${
                                                                                stage === 'hired'
                                                                                    ? 'border border-emerald-200/80 bg-emerald-50 text-emerald-700'
                                                                                    : 'border border-slate-200 bg-slate-100 text-slate-600'
                                                                            }`}
                                                                        >
                                                                            {stage === 'hired' ? (
                                                                                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                                                                            ) : (
                                                                                <XCircle className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                                                                            )}
                                                                            <span>Keputusan Final</span>
                                                                        </span>
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => openFlowAction(app, 'reopen')}
                                                                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:border-blue-200 hover:bg-blue-50 hover:text-[#1769E0] transition cursor-pointer"
                                                                            title="Tinjau Ulang Keputusan"
                                                                        >
                                                                            <RotateCcw className="h-3.5 w-3.5" />
                                                                        </button>
                                                                    </>
                                                                );
                                                            }
                                                            return (
                                                                <>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() =>
                                                                            nextCfg.kind === 'interview'
                                                                                ? openInterviewModal(app)
                                                                                : openFlowAction(app, nextCfg.action!)
                                                                        }
                                                                        className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-bold shadow-2xs transition cursor-pointer whitespace-nowrap ${nextCfg.buttonClass}`}
                                                                    >
                                                                        <span>{nextCfg.label}</span>
                                                                        <ArrowRight className="h-3 w-3" />
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => openRejectModal(app)}
                                                                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-rose-200 bg-rose-50/70 text-rose-600 hover:bg-rose-100 transition cursor-pointer"
                                                                        title="Tidak Lolos"
                                                                    >
                                                                        <X className="h-3.5 w-3.5" />
                                                                    </button>
                                                                </>
                                                            );
                                                        })()}
                                                    </div>
                                                </td>

                                                {/* Aksi Column: Eye (Detail Drawer) + Dropdown Menu */}
                                                <td className="py-4 pl-2 pr-4">
                                                    <div className="flex items-center justify-center gap-1">
                                                        {/* Eye Button: Opens Detail Lamaran Drawer */}
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setSelectedApp(app);
                                                                setDrawerTab('detail');
                                                            }}
                                                            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-blue-50 hover:text-[#1769E0] transition cursor-pointer"
                                                            title="Lihat Detail Lamaran"
                                                        >
                                                            <Eye className="h-4 w-4" />
                                                        </button>

                                                        {/* More Options Dropdown (Contextual Sub-Steps & Tools) */}
                                                        <DropdownMenu>
                                                            <DropdownMenuTrigger asChild>
                                                                <button
                                                                    type="button"
                                                                    className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition cursor-pointer"
                                                                    title="Opsi Alur & Pesan"
                                                                >
                                                                    <MoreHorizontal className="h-4 w-4" />
                                                                </button>
                                                            </DropdownMenuTrigger>
                                                            <DropdownMenuContent
                                                                align="end"
                                                                className="w-56 rounded-2xl border border-slate-100 bg-white p-1.5 shadow-xl"
                                                            >
                                                                <DropdownMenuItem
                                                                    onClick={() => {
                                                                        setSelectedApp(app);
                                                                        setDrawerTab('detail');
                                                                    }}
                                                                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 hover:bg-blue-50 hover:text-[#1769E0] cursor-pointer"
                                                                >
                                                                    <FileText className="h-4 w-4 text-[#1769E0]" />
                                                                    <span>Lihat Detail Lamaran</span>
                                                                </DropdownMenuItem>

                                                                {getStageKey(app) === 'interview' && (
                                                                    <DropdownMenuItem
                                                                        onClick={() => openFlowAction(app, 'offering')}
                                                                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold text-cyan-700 hover:bg-cyan-50 cursor-pointer"
                                                                    >
                                                                        <Handshake className="h-4 w-4 text-cyan-600" />
                                                                        <span>Kirim Penawaran (Offering)</span>
                                                                    </DropdownMenuItem>
                                                                )}

                                                                {(getStageKey(app) === 'hired' || getStageKey(app) === 'rejected') && (
                                                                    <DropdownMenuItem
                                                                        onClick={() => openFlowAction(app, 'reopen')}
                                                                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                                                                    >
                                                                        <RotateCcw className="h-4 w-4 text-slate-500" />
                                                                        <span>Tinjau Ulang Keputusan</span>
                                                                    </DropdownMenuItem>
                                                                )}

                                                                <DropdownMenuItem
                                                                    onClick={() => {
                                                                        setNotifyModalApp(app);
                                                                        setNotifySubject(`Informasi Lamaran: ${app.vacancy?.title || 'Lowongan Kerja'}`);
                                                                        setNotifyMessage('');
                                                                    }}
                                                                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 hover:bg-blue-50 hover:text-[#1D4ED8] cursor-pointer"
                                                                >
                                                                    <Mail className="h-4 w-4 text-[#1D4ED8]" />
                                                                    <span>Kirim Email</span>
                                                                </DropdownMenuItem>

                                                                {app.cv_url && (
                                                                    <DropdownMenuItem asChild>
                                                                        <a
                                                                            href={app.cv_url}
                                                                            target="_blank"
                                                                            rel="noopener noreferrer"
                                                                            className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 hover:bg-blue-50 hover:text-[#1769E0]"
                                                                        >
                                                                            <Download className="h-4 w-4 text-emerald-600" />
                                                                            <span>Unduh Berkas CV</span>
                                                                        </a>
                                                                    </DropdownMenuItem>
                                                                )}

                                                                <DropdownMenuItem asChild>
                                                                    <Link
                                                                        href={`/messages?application_id=${app.id}`}
                                                                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 hover:bg-blue-50 hover:text-[#1D4ED8] cursor-pointer"
                                                                    >
                                                                        <MessageSquare className="h-4 w-4 text-[#1D4ED8]" />
                                                                        <span>Pesan Kandidat</span>
                                                                    </Link>
                                                                </DropdownMenuItem>
                                                            </DropdownMenuContent>
                                                        </DropdownMenu>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                ) : (
                                    <tr>
                                        <td colSpan={activeTab === 'in_process' || activeTab === 'decided' ? 9 : 8} className="py-12 text-center">
                                            <div className="flex flex-col items-center justify-center">
                                                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-[#1769E0]">
                                                    <FileSearch className="h-7 w-7" />
                                                </div>
                                                <h4 className="mt-3 text-sm font-bold text-slate-800">
                                                    Tidak ada lamaran ditemukan
                                                </h4>
                                                <p className="mt-1 text-xs text-slate-400">
                                                    Coba sesuaikan kata kunci pencarian atau reset filter.
                                                </p>
                                                <button
                                                    type="button"
                                                    onClick={handleResetFilters}
                                                    className="mt-3 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-[#1769E0] hover:bg-blue-50 cursor-pointer"
                                                >
                                                    Reset Filter
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination Row */}
                    <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between text-xs">
                        <p className="font-semibold text-slate-500">
                            Menampilkan {applications.from || (appList.length > 0 ? 1 : 0)}-{applications.to || appList.length} dari {applications.total || appList.length} lamaran
                            {activeTab === 'need_review' && ' yang perlu ditinjau'}
                            {activeTab === 'in_process' && ' dalam proses seleksi'}
                            {activeTab === 'decided' && ' keputusan lamaran'}
                        </p>

                        {applications.last_page > 1 ? (
                            <div className="flex items-center gap-1">
                                <button
                                    type="button"
                                    disabled={applications.current_page <= 1}
                                    onClick={() => applyFilters({ page: String(applications.current_page - 1) } as any)}
                                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                                >
                                    <ChevronLeft className="h-4 w-4" />
                                </button>
                                {Array.from({ length: applications.last_page }, (_, i) => i + 1).map((pageNum) => (
                                    <button
                                        key={pageNum}
                                        type="button"
                                        onClick={() => applyFilters({ page: String(pageNum) } as any)}
                                        className={`flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold transition cursor-pointer ${
                                            pageNum === applications.current_page
                                                ? 'bg-[#1769E0] text-white shadow-sm'
                                                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                                        }`}
                                    >
                                        {pageNum}
                                    </button>
                                ))}
                                <button
                                    type="button"
                                    disabled={applications.current_page >= applications.last_page}
                                    onClick={() => applyFilters({ page: String(applications.current_page + 1) } as any)}
                                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                                >
                                    <ChevronRight className="h-4 w-4" />
                                </button>
                            </div>
                        ) : null}
                    </div>
                </div>
                )}
            </div>

            {/* DETAIL LAMARAN DRAWER (Slide-Over Panel - As shown in Reference Image 4) */}
            {selectedApp && (
                <div
                    className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-sm animate-in fade-in"
                    onClick={() => setSelectedApp(null)}
                >
                    <div
                        className="relative w-full max-w-xl h-full bg-white shadow-2xl overflow-y-auto animate-in slide-in-from-right duration-300 flex flex-col"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Drawer Header */}
                        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 bg-slate-50/70 shrink-0">
                            <h2 className="text-base font-extrabold text-[#102B4B]">
                                Detail Lamaran
                            </h2>
                            <button
                                type="button"
                                onClick={() => setSelectedApp(null)}
                                className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-200 hover:text-slate-800 transition cursor-pointer"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        {/* Candidate Hero Card */}
                        <div className="p-6 border-b border-slate-100 bg-white shrink-0">
                            <div className="flex items-start justify-between gap-4">
                                <div className="flex items-center gap-3.5">
                                    <div className="relative h-14 w-14 shrink-0 rounded-full overflow-hidden border border-slate-200 shadow-sm">
                                        {selectedApp.candidate?.avatar && !imgErrors[selectedApp.id] ? (
                                            <img
                                                src={selectedApp.candidate.avatar}
                                                alt={selectedApp.candidate.name}
                                                className="h-full w-full object-cover"
                                                onError={() => handleImgError(selectedApp.id)}
                                            />
                                        ) : (
                                            <div
                                                className={`h-full w-full flex items-center justify-center text-sm font-black shadow-sm ${
                                                    selectedApp.candidate?.color || 'bg-blue-100 text-[#1769E0]'
                                                }`}
                                            >
                                                {selectedApp.candidate?.initials || 'KD'}
                                            </div>
                                        )}
                                    </div>
                                    <div>
                                        <h3 className="text-lg font-black text-[#102B4B]">
                                            {selectedApp.candidate?.name}
                                        </h3>
                                        <p className="text-xs font-semibold text-slate-600">
                                            {selectedApp.vacancy?.title}
                                        </p>
                                        <p className="mt-1 flex items-center gap-1 text-[11px] font-medium text-slate-400">
                                            <Calendar className="h-3 w-3" />
                                            <span>Dilamar: {selectedApp.applied_at}</span>
                                        </p>
                                    </div>
                                </div>

                                <div>
                                    {selectedApp.status === 'hired' ? (
                                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 border border-emerald-200">
                                            <Check className="h-3.5 w-3.5" />
                                            <span>Diterima</span>
                                        </span>
                                    ) : selectedApp.status === 'rejected' ? (
                                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-3 py-1 text-xs font-bold text-rose-700 border border-rose-200">
                                            <X className="h-3.5 w-3.5" />
                                            <span>Ditolak</span>
                                        </span>
                                    ) : selectedApp.status === 'submitted' ? (
                                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700 border border-amber-200">
                                            <Clock className="h-3.5 w-3.5" />
                                            <span>Perlu Ditinjau</span>
                                        </span>
                                    ) : (
                                        <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-[#1769E0] border border-blue-200">
                                            <RefreshCw className="h-3.5 w-3.5" />
                                            <span>Dalam Proses</span>
                                        </span>
                                    )}
                                </div>
                            </div>

                            {/* Visual 4-Step Pipeline Stepper */}
                            {(() => {
                                const stage = getStageKey(selectedApp);
                                const currentNum =
                                    stage === 'submitted'
                                        ? 1
                                        : stage === 'screening' || stage === 'assessment'
                                          ? 2
                                          : stage === 'interview' || stage === 'offering'
                                            ? 3
                                            : 4;
                                const isRejected = stage === 'rejected';
                                const steps = [
                                    { num: 1, label: 'Baru Masuk' },
                                    { num: 2, label: 'Screening Admin' },
                                    { num: 3, label: 'Wawancara' },
                                    { num: 4, label: isRejected ? 'Ditolak' : 'Diterima' },
                                ];
                                return (
                                    <div className="mt-4 grid grid-cols-4 gap-1.5 rounded-2xl border border-slate-100 bg-slate-50/70 p-2.5">
                                        {steps.map((s) => {
                                            const done = s.num < currentNum || (s.num === 4 && stage === 'hired');
                                            const active = s.num === currentNum && !done;
                                            const rejectedStep = s.num === 4 && isRejected;
                                            return (
                                                <div key={s.num} className="flex flex-col items-center text-center gap-1">
                                                    <span
                                                        className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-black ${
                                                            rejectedStep
                                                                ? 'bg-rose-500 text-white'
                                                                : done
                                                                  ? 'bg-emerald-500 text-white'
                                                                  : active
                                                                    ? 'bg-[#1769E0] text-white ring-2 ring-blue-200'
                                                                    : 'bg-slate-200 text-slate-500'
                                                        }`}
                                                    >
                                                        {rejectedStep ? '✕' : done ? '✓' : s.num}
                                                    </span>
                                                    <span
                                                        className={`text-[10px] font-bold leading-tight ${
                                                            rejectedStep
                                                                ? 'text-rose-600'
                                                                : active || done
                                                                  ? 'text-[#102B4B]'
                                                                  : 'text-slate-400'
                                                        }`}
                                                    >
                                                        {s.label}
                                                    </span>
                                                </div>
                                            );
                                        })}
                                    </div>
                                );
                            })()}

                            {/* Drawer Sub-Tabs */}
                            <div className="mt-6 flex border-b border-slate-100">
                                {[
                                    { id: 'detail', label: 'Detail', icon: FileText },
                                    { id: 'documents', label: 'Dokumen', icon: Briefcase },
                                    { id: 'timeline', label: 'Riwayat Seleksi', icon: Clock },
                                ].map((tab) => {
                                    const Icon = tab.icon;
                                    const isActive = drawerTab === tab.id;
                                    return (
                                        <button
                                            key={tab.id}
                                            type="button"
                                            onClick={() => setDrawerTab(tab.id as any)}
                                            className={`flex items-center gap-1.5 border-b-2 py-2.5 px-4 text-xs font-bold transition cursor-pointer ${
                                                isActive
                                                    ? 'border-[#1769E0] text-[#1769E0]'
                                                    : 'border-transparent text-slate-400 hover:text-slate-700'
                                            }`}
                                        >
                                            <Icon className="h-3.5 w-3.5" />
                                            <span>{tab.label}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Drawer Body */}
                        <div className="p-6 space-y-6 flex-1 overflow-y-auto">
                            {drawerTab === 'detail' && (
                                <>
                                    {/* Informasi Kandidat */}
                                    <div className="space-y-3">
                                        <h4 className="text-xs font-extrabold text-[#102B4B] uppercase tracking-wider">
                                            Informasi Kandidat
                                        </h4>
                                        <div className="divide-y divide-slate-100 rounded-2xl border border-slate-100 bg-slate-50/40 p-4 text-xs">
                                            <div className="py-2.5 flex items-center justify-between">
                                                <span className="font-semibold text-slate-500 w-32">Nama Lengkap</span>
                                                <span className="font-bold text-slate-800 flex-1">: {selectedApp.candidate?.name}</span>
                                            </div>
                                            <div className="py-2.5 flex items-center justify-between">
                                                <span className="font-semibold text-slate-500 w-32">Email</span>
                                                <span className="font-bold text-[#1769E0] flex-1">: {selectedApp.candidate?.email}</span>
                                            </div>
                                            <div className="py-2.5 flex items-center justify-between">
                                                <span className="font-semibold text-slate-500 w-32">No. Telepon</span>
                                                <span className="font-bold text-slate-800 flex-1">: {selectedApp.candidate?.phone}</span>
                                            </div>
                                            <div className="py-2.5 flex items-center justify-between">
                                                <span className="font-semibold text-slate-500 w-32">Pendidikan</span>
                                                <span className="font-bold text-slate-800 flex-1">: {selectedApp.candidate?.education}</span>
                                            </div>
                                            <div className="py-2.5 flex items-center justify-between">
                                                <span className="font-semibold text-slate-500 w-32">Disabilitas</span>
                                                <span className="font-bold text-slate-800 flex-1">: {selectedApp.candidate?.disability_type}</span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Hasil Keputusan Card (Reference Image 4) */}
                                    {selectedApp.status === 'hired' && (
                                        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4">
                                            <div className="flex items-center gap-3">
                                                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                                                    <CheckCircle2 className="h-5 w-5" />
                                                </div>
                                                <div>
                                                    <p className="text-[11px] font-bold text-emerald-600 uppercase tracking-wider">
                                                        Hasil Keputusan
                                                    </p>
                                                    <h5 className="text-base font-black text-emerald-900">
                                                        Diterima
                                                    </h5>
                                                    <p className="text-xs text-emerald-700 font-medium">
                                                        Keputusan ditetapkan pada {selectedApp.decision_date || selectedApp.updated_at}.
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {selectedApp.status === 'rejected' && (
                                        <div className="rounded-2xl border border-rose-200 bg-rose-50/50 p-4">
                                            <div className="flex items-center gap-3">
                                                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-100 text-rose-700">
                                                    <XCircle className="h-5 w-5" />
                                                </div>
                                                <div>
                                                    <p className="text-[11px] font-bold text-rose-600 uppercase tracking-wider">
                                                        Hasil Keputusan
                                                    </p>
                                                    <h5 className="text-base font-black text-rose-900">
                                                        Ditolak
                                                    </h5>
                                                    <p className="text-xs text-rose-700 font-medium">
                                                        Keputusan ditetapkan pada {selectedApp.decision_date || selectedApp.updated_at}.
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {/* Riwayat Seleksi Timeline (Vertical list matching Reference Image 4) */}
                                    <div className="space-y-3">
                                        <h4 className="text-xs font-extrabold text-[#102B4B] uppercase tracking-wider">
                                            Riwayat Seleksi
                                        </h4>
                                        <div className="space-y-3 rounded-2xl border border-slate-100 bg-slate-50/40 p-4">
                                            {selectedApp.timeline?.map((item, idx) => (
                                                <div key={idx} className="flex items-center justify-between text-xs">
                                                    <div className="flex items-center gap-2.5">
                                                        {item.status === 'done' ? (
                                                            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                                                        ) : item.status === 'failed' ? (
                                                            <XCircle className="h-4 w-4 text-rose-500 shrink-0" />
                                                        ) : (
                                                            <Clock className="h-4 w-4 text-slate-300 shrink-0" />
                                                        )}
                                                        <span
                                                            className={`font-semibold ${
                                                                item.completed ? 'text-slate-800' : 'text-slate-400'
                                                            }`}
                                                        >
                                                            {item.title}
                                                        </span>
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        {item.badge && (
                                                            <span
                                                                className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                                                                    item.badge === 'Diterima'
                                                                        ? 'bg-emerald-100 text-emerald-800'
                                                                        : 'bg-rose-100 text-rose-800'
                                                                }`}
                                                            >
                                                                {item.badge}
                                                            </span>
                                                        )}
                                                        <span className="text-[11px] text-slate-400 font-medium">
                                                            {item.date}
                                                        </span>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Catatan HR (Reference Image 4) */}
                                    <div className="space-y-3">
                                        <h4 className="text-xs font-extrabold text-[#102B4B] uppercase tracking-wider">
                                            Catatan HR
                                        </h4>
                                        <div className="rounded-2xl border border-slate-100 bg-slate-50/40 p-4">
                                            <p className="text-xs text-slate-700 leading-relaxed">
                                                {selectedApp.status_notes || 'Belum ada catatan internal dari HR.'}
                                            </p>
                                        </div>
                                    </div>
                                </>
                            )}

                            {drawerTab === 'documents' && (
                                <div className="space-y-4">
                                    <h4 className="text-xs font-extrabold text-[#102B4B] uppercase tracking-wider">
                                        Berkas & Dokumen Pelamar
                                    </h4>

                                    {selectedApp.cv_url ? (
                                        <div className="rounded-2xl border border-slate-100 bg-white p-4 space-y-3">
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-2.5">
                                                    <FileText className="h-6 w-6 text-[#1769E0]" />
                                                    <div>
                                                        <p className="text-xs font-bold text-slate-800">Dokumen CV Pelamar</p>
                                                        <p className="text-[11px] text-slate-400">Format PDF</p>
                                                    </div>
                                                </div>
                                                <a
                                                    href={selectedApp.cv_url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="inline-flex items-center gap-1 rounded-xl bg-blue-50 px-3 py-1.5 text-xs font-bold text-[#1769E0] hover:bg-blue-100"
                                                >
                                                    <Download className="h-3.5 w-3.5" />
                                                    <span>Unduh CV</span>
                                                </a>
                                            </div>
                                            <div className="h-80 w-full rounded-xl overflow-hidden border border-slate-100">
                                                <iframe
                                                    src={selectedApp.cv_url}
                                                    className="w-full h-full"
                                                    title="CV Preview"
                                                />
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="rounded-2xl border border-slate-100 bg-slate-50 p-6 text-center text-xs text-slate-400">
                                            Pelamar belum mengunggah dokumen CV.
                                        </div>
                                    )}

                                    {selectedApp.cover_letter && (
                                        <div className="rounded-2xl border border-slate-100 bg-white p-4 space-y-2">
                                            <span className="text-xs font-bold text-slate-700">Surat Lamaran (Cover Letter):</span>
                                            <p className="text-xs text-slate-600 italic leading-relaxed">
                                                "{selectedApp.cover_letter}"
                                            </p>
                                        </div>
                                    )}
                                </div>
                            )}

                            {drawerTab === 'timeline' && (
                                <div className="space-y-4">
                                    <h4 className="text-xs font-extrabold text-[#102B4B] uppercase tracking-wider">
                                        Log Riwayat Lengkap
                                    </h4>
                                    <div className="space-y-4 rounded-2xl border border-slate-100 bg-slate-50/40 p-4">
                                        {selectedApp.timeline?.map((item, idx) => (
                                            <div key={idx} className="relative pl-6 pb-2 border-l border-slate-200 last:pb-0">
                                                <span
                                                    className={`absolute -left-2 top-0.5 h-4 w-4 rounded-full border-2 border-white ${
                                                        item.status === 'done'
                                                            ? 'bg-emerald-500'
                                                            : item.status === 'failed'
                                                            ? 'bg-rose-500'
                                                            : 'bg-slate-300'
                                                    }`}
                                                />
                                                <p className="text-xs font-bold text-slate-800">{item.title}</p>
                                                <p className="text-[11px] text-slate-400 mt-0.5">Waktu: {item.date}</p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Drawer Sticky Footer with Action-Driven Pipeline Controls */}
                        <div className="p-4 border-t border-slate-100 bg-white shrink-0 flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                                {(() => {
                                    const nextCfg = getPrimaryFlowConfig(selectedApp);
                                    const stage = getStageKey(selectedApp);
                                    if (!nextCfg) {
                                        return (
                                            <button
                                                type="button"
                                                onClick={() => openFlowAction(selectedApp, 'reopen')}
                                                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                                            >
                                                <RotateCcw className="h-3.5 w-3.5 text-slate-500" />
                                                <span>Tinjau Ulang</span>
                                            </button>
                                        );
                                    }
                                    return (
                                        <>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    nextCfg.kind === 'interview'
                                                        ? openInterviewModal(selectedApp)
                                                        : openFlowAction(selectedApp, nextCfg.action!)
                                                }
                                                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition shadow-sm cursor-pointer ${nextCfg.buttonClass}`}
                                            >
                                                <span>{nextCfg.label}</span>
                                                <ArrowRight className="h-3.5 w-3.5" />
                                            </button>
                                            {stage !== 'hired' && stage !== 'rejected' && (
                                                <button
                                                    type="button"
                                                    onClick={() => openRejectModal(selectedApp)}
                                                    className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-100 transition cursor-pointer"
                                                >
                                                    <XCircle className="h-3.5 w-3.5" />
                                                    <span>Tidak Lolos</span>
                                                </button>
                                            )}
                                        </>
                                    );
                                })()}
                                <button
                                    type="button"
                                    onClick={() =>
                                        setChatModal({
                                            id: selectedApp.id,
                                            name: selectedApp.candidate?.name || 'Kandidat',
                                            avatar: selectedApp.candidate?.avatar ?? null,
                                        })
                                    }
                                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition shadow-sm cursor-pointer"
                                >
                                    <MessageSquare className="h-3.5 w-3.5 text-[#1769E0]" />
                                    <span>Pesan</span>
                                </button>
                            </div>

                            <Link
                                href={`/company/candidates/${selectedApp.id}`}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-bold text-[#1769E0] hover:bg-blue-100 transition"
                            >
                                <span>Profil Penuh</span>
                                <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                        </div>
                    </div>
                </div>
            )}

            {/* UNIFIED LARGE CANDIDATE WORKFLOW & EMAIL WORKSPACE MODAL */}
            {(() => {
                const activeWorkflow = flowModal
                    ? { kind: 'flow' as const, app: flowModal.app, action: flowModal.action }
                    : interviewModalApp
                    ? { kind: 'interview' as const, app: interviewModalApp }
                    : rejectModalApp
                    ? { kind: 'rejected' as const, app: rejectModalApp }
                    : null;

                if (!activeWorkflow) return null;

                const wfApp = activeWorkflow.app;
                const cand = wfApp.candidate;
                const currentStageKey = getStageKey(wfApp);
                const selectedWorkflowStepKey: 'screening' | 'interview' | 'offering' | 'decision' | 'reopen' =
                    activeWorkflow.kind === 'interview'
                        ? 'interview'
                        : activeWorkflow.kind === 'rejected'
                        ? 'decision'
                        : activeWorkflow.action === 'hire'
                        ? 'decision'
                        : activeWorkflow.action === 'assessment'
                        ? 'interview'
                        : activeWorkflow.action;

                const isStepCompleted = (key: 'screening' | 'interview' | 'offering' | 'decision'): boolean => {
                    switch (currentStageKey) {
                        case 'screening':
                        case 'assessment':
                            return key === 'screening';
                        case 'interview':
                            return key === 'screening' || key === 'interview';
                        case 'offering':
                            return key === 'screening' || key === 'interview' || key === 'offering';
                        case 'hired':
                        case 'rejected':
                            return true;
                        default:
                            return false;
                    }
                };

                const workflowSteps: Array<{
                    key: 'screening' | 'interview' | 'offering' | 'decision';
                    stepNum: string;
                    label: string;
                    onSelect: () => void;
                }> = [
                    {
                        key: 'screening',
                        stepNum: '1',
                        label: 'Screening Admin',
                        onSelect: () => openFlowAction(wfApp, 'screening', true),
                    },
                    {
                        key: 'interview',
                        stepNum: '2',
                        label: 'Wawancara',
                        onSelect: () => openInterviewModal(wfApp, true),
                    },
                    {
                        key: 'offering',
                        stepNum: '3',
                        label: 'Penawaran',
                        onSelect: () => openFlowAction(wfApp, 'offering', true),
                    },
                    {
                        key: 'decision',
                        stepNum: '4',
                        label: 'Keputusan Akhir',
                        onSelect: () =>
                            currentStageKey === 'rejected'
                                ? openRejectModal(wfApp, true)
                                : openFlowAction(wfApp, 'hire', true),
                    },
                ];

                const workExps = Array.isArray(cand?.work_experiences) ? cand.work_experiences : [];
                const educations = Array.isArray(cand?.educations) ? cand.educations : [];
                const certifications = Array.isArray(cand?.certifications) ? cand.certifications : [];
                const projects = Array.isArray(cand?.projects) ? cand.projects : [];
                const hasAvatarImg = Boolean(cand?.avatar) && !imgErrors[wfApp.id];

                const headerTitle =
                    activeWorkflow.kind === 'interview'
                        ? 'Jadwalkan Wawancara Kerja'
                        : selectedWorkflowStepKey === 'decision'
                        ? 'Keputusan Akhir Lamaran'
                        : FLOW_META[activeWorkflow.action].title;

                const handleWorkflowSubmit = (e: React.FormEvent): void => {
                    if (activeWorkflow.kind === 'interview') {
                        submitInterviewInvite(e);
                    } else if (activeWorkflow.kind === 'rejected') {
                        submitRejectDecision(e);
                    } else {
                        submitFlowUpdate(e);
                    }
                };

                return (
                    <div
                        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 backdrop-blur-sm p-3 sm:p-6 animate-in fade-in"
                        onClick={closeWorkflowModal}
                    >
                        <div
                            className="relative flex flex-col w-full max-w-6xl max-h-[92vh] rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95"
                            onClick={(e) => e.stopPropagation()}
                        >
                            {/* Modal Header + Horizontal Interactive Workflow Stepper */}
                            <div className="border-b border-slate-200 bg-slate-50/90 px-6 py-4 shrink-0 space-y-3.5">
                                <div className="flex items-start justify-between gap-4">
                                    <div className="flex items-center gap-3.5 min-w-0">
                                        <div className="h-12 w-12 shrink-0 rounded-2xl overflow-hidden border border-slate-200 shadow-xs">
                                            {hasAvatarImg ? (
                                                <img
                                                    src={cand.avatar!}
                                                    alt={cand.name}
                                                    className="h-full w-full object-cover"
                                                    onError={() => handleImgError(wfApp.id)}
                                                />
                                            ) : (
                                                <div
                                                    className={`h-full w-full flex items-center justify-center text-sm font-black ${
                                                        cand?.color || 'bg-blue-100 text-[#1769E0]'
                                                    }`}
                                                >
                                                    {cand?.initials || 'KD'}
                                                </div>
                                            )}
                                        </div>
                                        <div className="min-w-0">
                                            <div className="flex flex-wrap items-center gap-2.5">
                                                <h3 className="text-lg sm:text-xl font-extrabold text-[#102B4B] truncate">
                                                    {headerTitle}
                                                </h3>
                                                <span className={`rounded-full px-3 py-1 text-xs font-bold ${wfApp.status_color}`}>
                                                    Saat ini: {wfApp.stage_badge || wfApp.status_label}
                                                </span>
                                            </div>
                                            <p className="text-sm text-slate-600 mt-1 truncate">
                                                Pelamar: <strong className="text-[#102B4B]">{cand?.name}</strong> • Posisi:{' '}
                                                <strong className="text-[#1769E0]">{wfApp.vacancy?.title}</strong> • Melamar {wfApp.applied_at}
                                            </p>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={closeWorkflowModal}
                                        className="rounded-xl p-2 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 transition cursor-pointer shrink-0"
                                        title="Tutup"
                                    >
                                        <X className="h-5 w-5" />
                                    </button>
                                </div>

                                {/* Interactive Workflow Bar */}
                                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                                    <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mr-1 shrink-0">
                                        Alur Proses:
                                    </span>
                                    {workflowSteps.map((step, idx) => {
                                        const isSelectedTarget = selectedWorkflowStepKey === step.key;
                                        const completed = isStepCompleted(step.key);
                                        const isRejectedDecision =
                                            step.key === 'decision' &&
                                            (activeWorkflow.kind === 'rejected' ||
                                                (currentStageKey === 'rejected' && !isSelectedTarget));

                                        return (
                                            <div key={step.key} className="flex items-center gap-2 shrink-0">
                                                <button
                                                    type="button"
                                                    onClick={step.onSelect}
                                                    className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-bold border transition cursor-pointer ${
                                                        isSelectedTarget
                                                            ? isRejectedDecision
                                                                ? 'border-rose-600 bg-rose-600 text-white shadow-xs'
                                                                : completed
                                                                ? 'border-emerald-600 bg-emerald-600 text-white shadow-xs'
                                                                : 'border-[#1769E0] bg-[#1769E0] text-white shadow-xs'
                                                            : isRejectedDecision
                                                            ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                                                            : completed
                                                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                                            : 'border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:text-[#1769E0]'
                                                    }`}
                                                >
                                                    <span
                                                        className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-xs font-extrabold ${
                                                            isSelectedTarget
                                                                ? 'bg-white/25 text-white'
                                                                : isRejectedDecision
                                                                ? 'bg-rose-500 text-white'
                                                                : completed
                                                                ? 'bg-emerald-500 text-white'
                                                                : 'bg-slate-100 text-slate-600'
                                                        }`}
                                                    >
                                                        {isRejectedDecision ? (
                                                            <X className="h-3.5 w-3.5" />
                                                        ) : completed ? (
                                                            <Check className="h-3.5 w-3.5" />
                                                        ) : (
                                                            step.stepNum
                                                        )}
                                                    </span>
                                                    <span>{step.label}</span>
                                                </button>
                                                {idx < workflowSteps.length - 1 && (
                                                    <ChevronRight className="h-4 w-4 text-slate-300 shrink-0" />
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* 2-Column Main Workspace */}
                            <div className="grid grid-cols-1 lg:grid-cols-12 min-h-0 flex-1 overflow-y-auto lg:overflow-hidden">
                                {/* LEFT COLUMN: COMPLETE APPLICANT DATA */}
                                <div className="lg:col-span-6 lg:overflow-y-auto p-5 sm:p-6 bg-slate-50/70 border-b lg:border-b-0 lg:border-r border-slate-200 space-y-4">
                                    <div className="flex items-center justify-between">
                                        <h4 className="text-sm font-extrabold uppercase tracking-wider text-[#102B4B] flex items-center gap-2">
                                            <User className="h-4 w-4 text-[#1769E0]" />
                                            <span>Data Lengkap Pelamar</span>
                                        </h4>
                                        {cand?.profile_completed_percentage != null && (
                                            <span className="rounded-full bg-blue-50 border border-blue-200/70 px-3 py-1 text-xs font-bold text-[#1769E0]">
                                                Profil {cand.profile_completed_percentage}% lengkap
                                            </span>
                                        )}
                                    </div>

                                    {/* Contact, Bio & External Links Card */}
                                    <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 space-y-3.5 shadow-2xs">
                                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                                            <div>
                                                <p className="text-base font-extrabold text-[#102B4B]">{cand?.name}</p>
                                                {cand?.current_job_title && (
                                                    <p className="text-sm font-semibold text-[#1769E0] mt-0.5">
                                                        {cand.current_job_title}
                                                    </p>
                                                )}
                                            </div>
                                            <div className="flex flex-wrap items-center gap-2">
                                                {cand?.linkedin_url && (
                                                    <a
                                                        href={cand.linkedin_url}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-blue-50 hover:text-[#1769E0]"
                                                    >
                                                        <ExternalLink className="h-3.5 w-3.5" />
                                                        <span>LinkedIn</span>
                                                    </a>
                                                )}
                                                {cand?.portfolio_url && (
                                                    <a
                                                        href={cand.portfolio_url}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-blue-50 hover:text-[#1769E0]"
                                                    >
                                                        <ExternalLink className="h-3.5 w-3.5" />
                                                        <span>Portofolio</span>
                                                    </a>
                                                )}
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                                            <div className="flex items-center gap-2 text-slate-700">
                                                <Mail className="h-4 w-4 text-slate-400 shrink-0" />
                                                <span className="truncate font-medium" title={cand?.email}>
                                                    {cand?.email || '-'}
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-2 text-slate-700">
                                                <Phone className="h-4 w-4 text-slate-400 shrink-0" />
                                                <span className="font-medium">{cand?.phone || '-'}</span>
                                            </div>
                                            <div className="flex items-center gap-2 text-slate-700">
                                                <MapPin className="h-4 w-4 text-slate-400 shrink-0" />
                                                <span className="font-medium">{cand?.domicile || 'Indonesia'}</span>
                                            </div>
                                            <div className="flex items-center gap-2 text-slate-700">
                                                <GraduationCap className="h-4 w-4 text-slate-400 shrink-0" />
                                                <span className="truncate font-medium" title={cand?.education}>
                                                    {cand?.education || '-'}
                                                </span>
                                            </div>
                                        </div>

                                        {cand?.bio && (
                                            <div className="pt-3 border-t border-slate-100">
                                                <p className="text-xs font-bold text-slate-500 mb-1">Ringkasan Profil</p>
                                                <p className="text-sm text-slate-700 leading-relaxed">{cand.bio}</p>
                                            </div>
                                        )}
                                    </div>

                                    {/* CV Document & Cover Letter */}
                                    <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 space-y-3 shadow-2xs">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <div className="flex items-center gap-2">
                                                <FileText className="h-4 w-4 text-[#1769E0]" />
                                                <span className="text-sm font-extrabold text-[#102B4B]">Berkas CV & Lamaran</span>
                                            </div>
                                            {wfApp.cv_url ? (
                                                <div className="flex items-center gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => setShowInlineCv(!showInlineCv)}
                                                        className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-bold text-[#1769E0] hover:bg-blue-100 cursor-pointer"
                                                    >
                                                        <Eye className="h-3.5 w-3.5" />
                                                        <span>{showInlineCv ? 'Sembunyikan CV' : 'Pratinjau CV'}</span>
                                                    </button>
                                                    <a
                                                        href={wfApp.cv_url}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                                                    >
                                                        <Download className="h-3.5 w-3.5" />
                                                        <span>Unduh</span>
                                                    </a>
                                                </div>
                                            ) : (
                                                <span className="text-xs text-slate-500">CV belum diunggah</span>
                                            )}
                                        </div>

                                        {showInlineCv && wfApp.cv_url && (
                                            <div className="h-64 w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
                                                <iframe src={wfApp.cv_url} className="w-full h-full" title="Pratinjau CV Pelamar" />
                                            </div>
                                        )}

                                        {wfApp.cover_letter && (
                                            <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
                                                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                                                    Surat Lamaran (Cover Letter)
                                                </p>
                                                <p className="text-sm text-slate-700 italic leading-relaxed">
                                                    "{wfApp.cover_letter}"
                                                </p>
                                            </div>
                                        )}
                                    </div>

                                    {/* Accessibility & Accommodations */}
                                    <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/40 p-4 sm:p-5 space-y-2.5">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-sm font-extrabold text-emerald-900 flex items-center gap-2">
                                                <Accessibility className="h-4 w-4 text-emerald-600" />
                                                <span>Profil Disabilitas & Akomodasi</span>
                                            </span>
                                            <span className="rounded-full bg-white border border-emerald-200 px-3 py-1 text-xs font-bold text-emerald-700">
                                                {cand?.disability_type || 'Non-Disabilitas'}
                                            </span>
                                        </div>
                                        {cand?.accommodations && cand.accommodations.length > 0 ? (
                                            <div className="flex flex-wrap gap-2 pt-1">
                                                {cand.accommodations.map((accItem, idx) => (
                                                    <span
                                                        key={idx}
                                                        className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-emerald-200/70 px-2.5 py-1 text-xs font-semibold text-emerald-800"
                                                    >
                                                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                                                        {accItem}
                                                    </span>
                                                ))}
                                            </div>
                                        ) : (
                                            <p className="text-xs sm:text-sm text-emerald-800/85">
                                                Tidak ada kebutuhan akomodasi khusus yang dicantumkan.
                                            </p>
                                        )}
                                    </div>

                                    {/* Skills */}
                                    {cand?.skills && cand.skills.length > 0 && (
                                        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 space-y-2.5 shadow-2xs">
                                            <p className="text-sm font-extrabold text-[#102B4B]">Keahlian (Skills)</p>
                                            <div className="flex flex-wrap gap-2">
                                                {cand.skills.map((skill, idx) => (
                                                    <span
                                                        key={idx}
                                                        className="rounded-lg bg-blue-50/70 border border-blue-100 px-3 py-1 text-xs font-bold text-[#1769E0]"
                                                    >
                                                        {skill}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {/* Work Experiences & Education */}
                                    {(workExps.length > 0 || cand?.experience || educations.length > 0) && (
                                        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 space-y-3.5 shadow-2xs">
                                            {(workExps.length > 0 || cand?.experience) && (
                                                <div className="space-y-2.5">
                                                    <p className="text-sm font-extrabold text-[#102B4B] flex items-center gap-2">
                                                        <Briefcase className="h-4 w-4 text-[#1769E0]" />
                                                        <span>Pengalaman Kerja</span>
                                                    </p>
                                                    {workExps.length > 0 ? (
                                                        <div className="space-y-2">
                                                            {workExps.map((exp, idx) => (
                                                                <div key={idx} className="rounded-xl bg-slate-50 border border-slate-100 p-3 text-sm">
                                                                    <p className="font-bold text-slate-800">
                                                                        {exp.position || exp.title || exp.role || 'Pengalaman Kerja'}
                                                                    </p>
                                                                    <p className="text-xs text-slate-600 mt-0.5">
                                                                        {[exp.company, exp.period || exp.duration || exp.years].filter(Boolean).join(' • ')}
                                                                    </p>
                                                                    {exp.description && (
                                                                        <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{exp.description}</p>
                                                                    )}
                                                                </div>
                                                            ))}
                                                        </div>
                                                    ) : (
                                                        <p className="text-sm text-slate-700 leading-relaxed">{cand.experience}</p>
                                                    )}
                                                </div>
                                            )}

                                            {educations.length > 0 && (
                                                <div className="space-y-2.5 pt-3 border-t border-slate-100">
                                                    <p className="text-sm font-extrabold text-[#102B4B] flex items-center gap-2">
                                                        <GraduationCap className="h-4 w-4 text-[#1769E0]" />
                                                        <span>Riwayat Pendidikan</span>
                                                    </p>
                                                    <div className="space-y-2">
                                                        {educations.map((edu, idx) => (
                                                            <div key={idx} className="rounded-xl bg-slate-50 border border-slate-100 p-3 text-sm">
                                                                <p className="font-bold text-slate-800">
                                                                    {[edu.degree, edu.major].filter(Boolean).join(' ') || 'Pendidikan'}
                                                                </p>
                                                                <p className="text-xs text-slate-600 mt-0.5">
                                                                    {[edu.institution || edu.school, edu.year || edu.graduation_year].filter(Boolean).join(' • ')}
                                                                </p>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {/* Certifications & Projects */}
                                    {(certifications.length > 0 || projects.length > 0) && (
                                        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 space-y-2.5 shadow-2xs">
                                            <p className="text-sm font-extrabold text-[#102B4B] flex items-center gap-2">
                                                <Award className="h-4 w-4 text-amber-500" />
                                                <span>Sertifikasi & Proyek</span>
                                            </p>
                                            <div className="space-y-1.5 text-sm">
                                                {certifications.map((cert, idx) => (
                                                    <div key={`c-${idx}`} className="text-slate-700">
                                                        • <strong>{cert.name || cert.title || 'Sertifikat'}</strong>
                                                        {cert.issuer ? ` (${cert.issuer})` : ''}
                                                    </div>
                                                ))}
                                                {projects.map((proj, idx) => (
                                                    <div key={`p-${idx}`} className="text-slate-700">
                                                        • <strong>{proj.name || proj.title || 'Proyek'}</strong>
                                                        {proj.description ? `: ${proj.description}` : ''}
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* RIGHT COLUMN: WORKFLOW FORM & EMAIL NOTIFICATION CONTROLS */}
                                <div className="lg:col-span-6 lg:overflow-y-auto p-5 sm:p-6 bg-white flex flex-col">
                                    <form onSubmit={handleWorkflowSubmit} className="flex-1 flex flex-col justify-between space-y-4">
                                        <div className="space-y-4">
                                            {/* UNIFIED FINAL DECISION SELECTOR (Accept or Reject) */}
                                            {selectedWorkflowStepKey === 'decision' && (
                                                <div className="space-y-2">
                                                    <label className="block text-sm font-bold text-slate-700">
                                                        Pilih Keputusan Akhir
                                                    </label>
                                                    <div className="grid grid-cols-2 gap-2.5">
                                                        <button
                                                            type="button"
                                                            onClick={() => openFlowAction(wfApp, 'hire', true)}
                                                            className={`flex items-center justify-center gap-2 rounded-2xl border p-3.5 text-sm font-extrabold transition cursor-pointer ${
                                                                activeWorkflow.kind === 'flow' && activeWorkflow.action === 'hire'
                                                                    ? 'border-emerald-600 bg-emerald-50 text-emerald-700 ring-2 ring-emerald-500/20'
                                                                    : 'border-slate-200 bg-white text-slate-600 hover:bg-emerald-50/40 hover:border-emerald-200'
                                                            }`}
                                                        >
                                                            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                                                            <span>Terima Kandidat</span>
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => openRejectModal(wfApp, true)}
                                                            className={`flex items-center justify-center gap-2 rounded-2xl border p-3.5 text-sm font-extrabold transition cursor-pointer ${
                                                                activeWorkflow.kind === 'rejected'
                                                                    ? 'border-rose-600 bg-rose-50 text-rose-700 ring-2 ring-rose-500/20'
                                                                    : 'border-slate-200 bg-white text-slate-600 hover:bg-rose-50/40 hover:border-rose-200'
                                                            }`}
                                                        >
                                                            <XCircle className="h-4 w-4 text-rose-600 shrink-0" />
                                                            <span>Tidak Lolos</span>
                                                        </button>
                                                    </div>
                                                </div>
                                            )}

                                            {/* Stage Transition Banner */}
                                            {activeWorkflow.kind === 'flow' && selectedWorkflowStepKey !== 'decision' && (
                                                (selectedWorkflowStepKey !== 'reopen' && isStepCompleted(selectedWorkflowStepKey as 'screening' | 'interview' | 'offering' | 'decision')) ||
                                                (wfApp.stage_badge || '') === FLOW_META[activeWorkflow.action].toLabel ? (
                                                    <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3.5 text-sm text-emerald-800 leading-relaxed">
                                                        <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                                                        <span>
                                                            Tahap <strong>{FLOW_META[activeWorkflow.action].toLabel}</strong> sudah selesai. Anda dapat memperbarui catatan atau langsung lanjut ke tahap berikutnya di atas.
                                                        </span>
                                                    </div>
                                                ) : (
                                                    <div className="flex items-center justify-between gap-2 rounded-2xl border border-blue-100 bg-blue-50/60 px-4 py-3.5 text-sm">
                                                        <div>
                                                            <span className="text-xs uppercase font-bold text-slate-500 block">Tahap Saat Ini</span>
                                                            <span className="font-bold text-slate-700">{wfApp.stage_badge || FLOW_META[activeWorkflow.action].fromLabel}</span>
                                                        </div>
                                                        <ArrowRight className="h-4 w-4 text-[#1769E0] shrink-0" />
                                                        <div className="text-right">
                                                            <span className="text-xs uppercase font-bold text-[#1769E0] block">Tahap Tujuan</span>
                                                            <span className="font-extrabold text-[#1769E0]">{FLOW_META[activeWorkflow.action].toLabel}</span>
                                                        </div>
                                                    </div>
                                                )
                                            )}

                                            {currentStageKey !== 'submitted' && wfApp.status_notes && (
                                                <div className="rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 text-sm text-slate-700 leading-relaxed">
                                                    <span className="font-bold text-slate-800">Catatan HR sebelumnya:</span> {wfApp.status_notes}
                                                </div>
                                            )}

                                            {/* FORM BODY: GUIDED FLOW */}
                                            {activeWorkflow.kind === 'flow' && (
                                                <div className="space-y-3.5">
                                                    <div>
                                                        <label className="block text-sm font-bold text-slate-700 mb-2">
                                                            Template Pesan Tahap (Opsional)
                                                        </label>
                                                        <div className="flex flex-wrap gap-2">
                                                            {FLOW_META[activeWorkflow.action].presets.map((preset, i) => (
                                                                <button
                                                                    key={i}
                                                                    type="button"
                                                                    onClick={() => setFlowNotes(preset)}
                                                                    className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-blue-50 hover:text-[#1769E0] text-left transition cursor-pointer"
                                                                >
                                                                    {preset.length > 68 ? preset.slice(0, 68) + '...' : preset}
                                                                </button>
                                                            ))}
                                                        </div>
                                                    </div>
                                                    <div>
                                                        <label className="block text-sm font-bold text-slate-700 mb-1.5">
                                                            Catatan Tahap Seleksi & Riwayat HR
                                                        </label>
                                                        <textarea
                                                            rows={3}
                                                            value={flowNotes}
                                                            onChange={(e) => setFlowNotes(e.target.value)}
                                                            className="w-full rounded-xl border border-slate-200 p-3.5 text-sm font-medium text-slate-800 placeholder-slate-400 focus:border-[#1769E0] focus:outline-none leading-relaxed"
                                                        />
                                                    </div>
                                                </div>
                                            )}

                                            {/* FORM BODY: INTERVIEW INVITATION */}
                                            {activeWorkflow.kind === 'interview' && (
                                                <div className="space-y-3.5">
                                                    <div className="grid grid-cols-2 gap-3">
                                                        <div>
                                                            <label className="block text-sm font-bold text-slate-700 mb-1.5">
                                                                Tanggal Wawancara <span className="text-rose-500">*</span>
                                                            </label>
                                                            <input
                                                                type="date"
                                                                required
                                                                value={ivDate}
                                                                onChange={(e) => setIvDate(e.target.value)}
                                                                className="h-11 w-full rounded-xl border border-slate-200 px-3.5 text-sm font-semibold text-slate-800 focus:border-[#1769E0] focus:outline-none"
                                                            />
                                                        </div>
                                                        <div>
                                                            <label className="block text-sm font-bold text-slate-700 mb-1.5">
                                                                Jam (WIB) <span className="text-rose-500">*</span>
                                                            </label>
                                                            <input
                                                                type="time"
                                                                required
                                                                value={ivTime}
                                                                onChange={(e) => setIvTime(e.target.value)}
                                                                className="h-11 w-full rounded-xl border border-slate-200 px-3.5 text-sm font-semibold text-slate-800 focus:border-[#1769E0] focus:outline-none"
                                                            />
                                                        </div>
                                                    </div>

                                                    <div>
                                                        <label className="block text-sm font-bold text-slate-700 mb-1.5">
                                                            Metode Wawancara
                                                        </label>
                                                        <div className="grid grid-cols-2 gap-2.5">
                                                            <button
                                                                type="button"
                                                                onClick={() => setIvMode('online')}
                                                                className={`h-10 rounded-xl border text-sm font-bold transition cursor-pointer ${
                                                                    ivMode === 'online'
                                                                        ? 'border-cyan-700 bg-[#E0F9FB] text-[#023D87] ring-1 ring-cyan-700'
                                                                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                                                                }`}
                                                            >
                                                                Online (Meet / Zoom)
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => setIvMode('onsite')}
                                                                className={`h-10 rounded-xl border text-sm font-bold transition cursor-pointer ${
                                                                    ivMode === 'onsite'
                                                                        ? 'border-cyan-700 bg-[#E0F9FB] text-[#023D87] ring-1 ring-cyan-700'
                                                                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                                                                }`}
                                                            >
                                                                Tatap Muka di Kantor
                                                            </button>
                                                        </div>
                                                    </div>

                                                    <div>
                                                        <label className="block text-sm font-bold text-slate-700 mb-1.5">
                                                            {ivMode === 'online' ? 'Tautan Meeting' : 'Alamat Kantor / Ruangan'} <span className="text-rose-500">*</span>
                                                        </label>
                                                        <input
                                                            type="text"
                                                            required
                                                            value={ivLocation}
                                                            onChange={(e) => setIvLocation(e.target.value)}
                                                            placeholder={
                                                                ivMode === 'online'
                                                                    ? 'Contoh: https://meet.google.com/abc-defg-hij'
                                                                    : 'Contoh: Gedung Prosera Lt. 3, Ruang Inklusi'
                                                            }
                                                            className="h-11 w-full rounded-xl border border-slate-200 px-3.5 text-sm font-medium text-slate-800 placeholder-slate-400 focus:border-[#1769E0] focus:outline-none"
                                                        />
                                                    </div>

                                                    {/* Optional Test / Assessment Inside Interview Stage */}
                                                    <div className="rounded-xl border border-amber-200/80 bg-amber-50/40 p-3.5 space-y-2.5">
                                                        <label className="flex items-start gap-2.5 cursor-pointer">
                                                            <input
                                                                type="checkbox"
                                                                checked={ivIncludeAssessment}
                                                                onChange={(e) => setIvIncludeAssessment(e.target.checked)}
                                                                className="mt-1 h-4 w-4 rounded text-amber-600 focus:ring-amber-500"
                                                            />
                                                            <div className="text-sm">
                                                                <p className="font-bold text-amber-900 flex items-center gap-1.5">
                                                                    <FileCheck className="h-4 w-4 text-amber-600" />
                                                                    <span>Sertakan Tes Kemampuan / Asesmen (Opsional)</span>
                                                                </p>
                                                                <p className="text-xs sm:text-sm text-amber-800/85 mt-0.5">
                                                                    Centang jika perusahaan ingin menyertakan studi kasus atau tes teknis pada tahap wawancara.
                                                                </p>
                                                            </div>
                                                        </label>
                                                        {ivIncludeAssessment && (
                                                            <textarea
                                                                rows={2}
                                                                value={ivAssessmentNote}
                                                                onChange={(e) => setIvAssessmentNote(e.target.value)}
                                                                placeholder="Masukkan instruksi tes atau tautan soal asesmen (misal: kerjakan studi kasus Figma dan kirim sebelum sesi wawancara)..."
                                                                className="w-full rounded-xl border border-amber-200 bg-white p-3 text-sm font-medium text-slate-800 placeholder-slate-400 focus:border-amber-500 focus:outline-none"
                                                            />
                                                        )}
                                                    </div>

                                                    <label className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5 cursor-pointer">
                                                        <input
                                                            type="checkbox"
                                                            checked={ivNeedJbi}
                                                            onChange={(e) => setIvNeedJbi(e.target.checked)}
                                                            className="mt-1 h-4 w-4 rounded text-emerald-600"
                                                        />
                                                        <div className="text-sm">
                                                            <p className="font-bold text-emerald-900">Sediakan Dukungan Aksesibilitas (JBI / Teks)</p>
                                                            <p className="text-xs sm:text-sm text-emerald-700 mt-0.5">
                                                                Cantumkan konfirmasi ketersediaan Juru Bahasa Isyarat & transkrip teks di undangan.
                                                            </p>
                                                        </div>
                                                    </label>

                                                    <div>
                                                        <label className="block text-sm font-bold text-slate-700 mb-1.5">
                                                            Instruksi Persiapan Wawancara (Opsional)
                                                        </label>
                                                        <textarea
                                                            rows={2}
                                                            value={ivExtraNotes}
                                                            onChange={(e) => setIvExtraNotes(e.target.value)}
                                                            placeholder="Contoh: Harap siapkan portofolio desain untuk dipresentasikan 10 menit."
                                                            className="w-full rounded-xl border border-slate-200 p-3 text-sm font-medium text-slate-800 placeholder-slate-400 focus:border-[#1769E0] focus:outline-none"
                                                        />
                                                    </div>
                                                </div>
                                            )}

                                            {/* FORM BODY: REJECTION FEEDBACK */}
                                            {activeWorkflow.kind === 'rejected' && (
                                                <div className="space-y-3.5">
                                                    <div>
                                                        <label className="block text-sm font-bold text-slate-700 mb-2">
                                                            Pilih Alasan / Feedback Empatik
                                                        </label>
                                                        <div className="flex flex-wrap gap-2">
                                                            {[
                                                                'Terima kasih telah melamar. Saat ini profil Anda belum dapat kami lanjutkan karena kebutuhan kualifikasi posisi yang lebih spesifik.',
                                                                'Posisi ini telah terisi oleh kandidat lain, namun profil Anda kami simpan di Database Kandidat untuk peluang berikutnya.',
                                                                'Pengalaman teknis saat ini belum sesuai ekspektasi proyek kami, silakan melamar kembali pada pembukaan selanjutnya.',
                                                            ].map((reason, i) => (
                                                                <button
                                                                    key={i}
                                                                    type="button"
                                                                    onClick={() => setRejectNotes(reason)}
                                                                    className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-rose-50 hover:text-rose-700 text-left transition cursor-pointer"
                                                                >
                                                                    {reason.slice(0, 68)}...
                                                                </button>
                                                            ))}
                                                        </div>
                                                    </div>
                                                    <div>
                                                        <label className="block text-sm font-bold text-slate-700 mb-1.5">
                                                            Catatan Keputusan Tidak Lolos <span className="text-rose-500">*</span>
                                                        </label>
                                                        <textarea
                                                            rows={3}
                                                            required
                                                            value={rejectNotes}
                                                            onChange={(e) => setRejectNotes(e.target.value)}
                                                            className="w-full rounded-xl border border-slate-200 p-3.5 text-sm font-medium text-slate-800 focus:border-rose-500 focus:outline-none leading-relaxed"
                                                        />
                                                    </div>
                                                </div>
                                            )}

                                            {/* EMAIL NOTIFICATION CHECKBOX & EXTRA EMAIL NOTE */}
                                            <div className="rounded-2xl border border-blue-200/80 bg-blue-50/40 p-4 space-y-3">
                                                <label className="flex items-start gap-2.5 cursor-pointer">
                                                    <input
                                                        type="checkbox"
                                                        checked={sendEmailNotif}
                                                        onChange={(e) => setSendEmailNotif(e.target.checked)}
                                                        className="mt-1 h-4 w-4 rounded border-slate-300 text-[#1769E0] focus:ring-[#1769E0]"
                                                    />
                                                    <div className="text-sm">
                                                        <p className="font-extrabold text-[#102B4B] flex items-center gap-1.5">
                                                            <Mail className="h-4 w-4 text-[#1769E0]" />
                                                            <span>Kirim email notifikasi ke pelamar</span>
                                                        </p>
                                                        <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                                                            Dikirim otomatis ke <strong className="text-slate-800">{cand?.email || '-'}</strong> sesuai template email sistem.
                                                        </p>
                                                    </div>
                                                </label>

                                                {sendEmailNotif ? (
                                                    <div className="pt-3 border-t border-blue-200/70">
                                                        <label className="block text-xs sm:text-sm font-bold text-[#102B4B] mb-1.5">
                                                            Tambahan Catatan di Email (Opsional)
                                                        </label>
                                                        <textarea
                                                            rows={2}
                                                            value={emailExtraNote}
                                                            onChange={(e) => setEmailExtraNote(e.target.value)}
                                                            placeholder="Tambahkan pesan personal, jadwal/kontak HR, atau instruksi khusus yang akan dicantumkan di dalam email pelamar..."
                                                            className="w-full rounded-xl border border-blue-200 bg-white p-3 text-sm font-medium text-slate-800 placeholder-slate-400 focus:border-[#1769E0] focus:outline-none leading-relaxed"
                                                        />
                                                    </div>
                                                ) : (
                                                    <p className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs sm:text-sm font-medium text-amber-800">
                                                        Email tidak akan dikirim. Status lamaran tetap diperbarui di dashboard Prosera pelamar dan riwayat HR.
                                                    </p>
                                                )}
                                            </div>
                                        </div>

                                        {/* Sticky Form Footer Actions */}
                                        <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-slate-100">
                                            <span className="text-xs sm:text-sm font-semibold text-slate-500">
                                                {sendEmailNotif ? 'Notifikasi email aktif' : 'Mode silent (tanpa email)'}
                                            </span>
                                            <div className="flex items-center gap-2.5">
                                                <button
                                                    type="button"
                                                    onClick={closeWorkflowModal}
                                                    className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                                                >
                                                    Batal
                                                </button>
                                                <button
                                                    type="submit"
                                                    disabled={isUpdatingStatus}
                                                    className={`rounded-xl px-5 py-2.5 text-sm font-bold transition shadow-xs cursor-pointer ${
                                                        activeWorkflow.kind === 'interview'
                                                            ? 'bg-cyan-700 hover:bg-cyan-800 text-white'
                                                            : activeWorkflow.kind === 'rejected'
                                                            ? 'bg-rose-600 hover:bg-rose-700 text-white'
                                                            : FLOW_META[activeWorkflow.action].btnClass
                                                    }`}
                                                >
                                                    {isUpdatingStatus
                                                        ? 'Memproses...'
                                                        : activeWorkflow.kind === 'interview'
                                                        ? sendEmailNotif
                                                            ? 'Jadwalkan & Kirim Email'
                                                            : 'Simpan Jadwal Wawancara'
                                                        : activeWorkflow.kind === 'rejected'
                                                        ? sendEmailNotif
                                                            ? 'Simpan & Kirim Email'
                                                            : 'Simpan Keputusan'
                                                        : FLOW_META[activeWorkflow.action].confirmLabel}
                                                </button>
                                            </div>
                                        </div>
                                    </form>
                                </div>
                            </div>
                        </div>
                    </div>
                );
            })()}

            {/* NOTIFICATION MODAL */}
            {notifyModalApp && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in"
                    onClick={() => setNotifyModalApp(null)}
                >
                    <div
                        className="relative w-full max-w-md rounded-3xl bg-white shadow-2xl border border-slate-100 overflow-hidden animate-in zoom-in-95"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 bg-slate-50/70">
                            <div className="flex items-center gap-2">
                                <Mail className="h-4 w-4 text-[#1D4ED8]" />
                                <h3 className="text-sm font-extrabold text-[#102B4B]">
                                    Kirim Email ke Kandidat
                                </h3>
                            </div>
                            <button
                                type="button"
                                onClick={() => setNotifyModalApp(null)}
                                className="text-slate-400 hover:text-slate-600 cursor-pointer"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <form onSubmit={submitSendNotification} className="p-6 space-y-4">
                            <div className="rounded-xl border border-blue-100 bg-blue-50/70 px-3.5 py-2.5 text-[11px] text-slate-600">
                                Dikirim melalui email resmi <strong>Prosera</strong> atas nama perusahaan ke{' '}
                                <strong className="text-slate-800">
                                    {notifyModalApp.candidate?.email || 'email kandidat'}
                                </strong>
                                .
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1">
                                    Subjek Email
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={notifySubject}
                                    onChange={(e) => setNotifySubject(e.target.value)}
                                    placeholder="Contoh: Undangan atau Informasi Seleksi"
                                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-800 placeholder-slate-400 focus:border-[#1D4ED8] focus:outline-none"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1">
                                    Isi Pesan Email
                                </label>
                                <textarea
                                    rows={4}
                                    required
                                    value={notifyMessage}
                                    onChange={(e) => setNotifyMessage(e.target.value)}
                                    placeholder="Tulis pesan resmi atau instruksi seleksi untuk dikirim ke email kandidat..."
                                    className="w-full rounded-xl border border-slate-200 p-3 text-xs font-medium text-slate-800 placeholder-slate-400 focus:border-[#1D4ED8] focus:outline-none"
                                />
                            </div>

                            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                                <button
                                    type="button"
                                    onClick={() => setNotifyModalApp(null)}
                                    className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSendingNotify}
                                    className="inline-flex items-center gap-1.5 rounded-xl bg-brand-cta px-4 py-2 text-xs font-bold text-white hover:opacity-95 transition cursor-pointer"
                                >
                                    <Mail className="h-3.5 w-3.5" />
                                    <span>{isSendingNotify ? 'Mengirim...' : 'Kirim Email'}</span>
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* CHAT MODAL INTEGRATION */}
            {chatModal && (
                <ApplicationChatModal
                    applicationId={chatModal.id}
                    recipientName={chatModal.name}
                    recipientAvatar={chatModal.avatar}
                    isOpen={true}
                    onClose={() => setChatModal(null)}
                />
            )}
        </CompanyLayout>
    );
}
