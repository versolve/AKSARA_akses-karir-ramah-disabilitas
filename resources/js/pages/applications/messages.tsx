import AppLayout from '@/layouts/app-layout';
import CompanyLayout from '@/layouts/company-layout';
import { ChatAvatar } from '@/components/chat/ChatAvatar';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
  Building2,
  Calendar,
  ChevronLeft,
  Check,
  CheckCheck,
  Clock,
  ExternalLink,
  Mail,
  Megaphone,
  MessageSquare,
  Paperclip,
  Search,
  Send,
  ShieldCheck,
  User,
  Users,
  Video,
} from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent, type ReactElement } from 'react';

interface Sender {
  id: number;
  name: string;
  role: string;
  avatar?: string | null;
}

interface MessageItem {
  id: number;
  sender_id: number;
  body: string;
  created_at: string;
  sender: Sender;
}

interface ApplicationSummary {
  id: number;
  unread_messages_count?: number;
  updated_at: string;
  vacancy: {
    id: number;
    title: string;
    company_profile: {
      company_name: string;
      logo_url?: string | null;
      user?: {
        id: number;
        name: string;
        avatar?: string | null;
      };
    };
  };
  job_seeker_profile?: {
    user: {
      id: number;
      name: string;
      avatar?: string | null;
    };
  };
  latest_message?: {
    id: number;
    body: string;
    created_at: string;
    sender_id: number;
    is_read: boolean;
  };
}

interface AdminAnnouncement {
  id: string;
  title: string;
  content: string;
  priority: string;
  target_label: string;
  sender_name: string;
  created_at: string;
  time_ago: string;
}

interface AdminDirectMessage {
  id: string;
  sender_id: number;
  sender_name: string;
  sender_role: string;
  sender_avatar?: string | null;
  recipient_id: number;
  subject?: string;
  body: string;
  is_read: boolean;
  created_at: string;
  time_ago: string;
}

interface AdminContact {
  id: number;
  name: string;
  avatar?: string | null;
}

interface Props {
  conversations: ApplicationSummary[];
  activeApplication: ApplicationSummary | null;
  messages: MessageItem[];
  adminAnnouncements?: AdminAnnouncement[];
  adminDirectMessages?: AdminDirectMessage[];
  adminContact?: AdminContact | null;
}

export default function ApplicationMessages({
  conversations = [],
  activeApplication,
  messages = [],
  adminAnnouncements = [],
  adminDirectMessages = [],
  adminContact = null,
}: Props): ReactElement {
  const page = usePage();
  const auth = (page.props as any).auth;
  const currentUserId = auth?.user?.id;
  const isPelamar = auth?.user?.role === 'pelamar';
  const isCompany = auth?.user?.role === 'perusahaan';
  const LayoutComponent = isCompany ? CompanyLayout : AppLayout;

  // Determine initial selection
  const [isAdminSelected, setIsAdminSelected] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('admin') === 'true') return true;
    }
    return !activeApplication && (adminAnnouncements.length > 0 || adminDirectMessages.length > 0);
  });

  // Mobile View Toggle: 'list' (show conversation list) | 'chat' (show active conversation thread)
  const [mobileView, setMobileView] = useState<'list' | 'chat'>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('application_id') || params.get('admin') === 'true') {
        return 'chat';
      }
    }
    // Default to 'list' on small screens so users see their choices first without getting trapped
    return 'list';
  });

  const [search, setSearch] = useState('');
  const [filterTab, setFilterTab] = useState<'all' | 'unread' | 'important'>('all');
  const [inputBody, setInputBody] = useState('');
  const [adminReplyBody, setAdminReplyBody] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isSendingAdminReply, setIsSendingAdminReply] = useState(false);

  const chatScrollContainerRef = useRef<HTMLDivElement>(null);

  // Lock document body scroll on mount so page stays focused without page scrollbar
  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, []);

  const scrollToBottom = (smooth = true) => {
    if (chatScrollContainerRef.current) {
      chatScrollContainerRef.current.scrollTo({
        top: chatScrollContainerRef.current.scrollHeight,
        behavior: smooth ? 'smooth' : 'auto',
      });
    }
  };

  useEffect(() => {
    scrollToBottom(false);
  }, [activeApplication, isAdminSelected]);

  useEffect(() => {
    scrollToBottom(true);
  }, [messages, adminDirectMessages]);

  const handleSendMessage = (e: FormEvent): void => {
    e.preventDefault();
    if (!inputBody.trim() || !activeApplication || isSending) return;

    setIsSending(true);
    router.post(
      `/applications/${activeApplication.id}/messages`,
      { body: inputBody },
      {
        preserveScroll: true,
        onSuccess: () => {
          setInputBody('');
          setIsSending(false);
        },
        onError: () => {
          setIsSending(false);
        },
      }
    );
  };

  const handleSendAdminReply = (e: FormEvent): void => {
    e.preventDefault();
    if (!adminReplyBody.trim() || isSendingAdminReply) return;

    setIsSendingAdminReply(true);
    router.post(
      '/messages/reply-admin',
      { body: adminReplyBody },
      {
        preserveScroll: true,
        onSuccess: () => {
          setAdminReplyBody('');
          setIsSendingAdminReply(false);
        },
        onError: () => {
          setIsSendingAdminReply(false);
        },
      }
    );
  };

  const handleSelectAdmin = (): void => {
    setIsAdminSelected(true);
    setMobileView('chat');
  };

  const handleSelectConversation = (appId: number): void => {
    setIsAdminSelected(false);
    setMobileView('chat');
    router.get(
      '/messages',
      { application_id: appId },
      { preserveState: true, preserveScroll: true }
    );
  };

  const formatMessageTime = (dateStr?: string): string => {
    if (!dateStr) return '';
    try {
      const date = new Date(dateStr);
      const now = new Date();
      const diffMs = now.getTime() - date.getTime();
      const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

      if (diffDays === 0) {
        return date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
      } else if (diffDays === 1) {
        return 'Kemarin';
      } else if (diffDays < 7) {
        return date.toLocaleDateString('id-ID', { weekday: 'short' });
      } else {
        return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
      }
    } catch {
      return '';
    }
  };

  const filteredConversations = conversations.filter((c) => {
    const company = c.vacancy?.company_profile?.company_name || '';
    const title = c.vacancy?.title || '';
    const seeker = c.job_seeker_profile?.user?.name || '';
    const matchesSearch =
      company.toLowerCase().includes(search.toLowerCase()) ||
      title.toLowerCase().includes(search.toLowerCase()) ||
      seeker.toLowerCase().includes(search.toLowerCase());

    if (!matchesSearch) return false;
    if (filterTab === 'unread') return (c.unread_messages_count ?? 0) > 0;
    return true;
  });

  const getConversationAvatar = (app?: ApplicationSummary | null): string | null => {
    if (!app) return null;
    if (isPelamar) {
      return app.vacancy?.company_profile?.logo_url || app.vacancy?.company_profile?.user?.avatar || null;
    }
    return app.job_seeker_profile?.user?.avatar || null;
  };

  const activeTitle = isPelamar
    ? activeApplication?.vacancy?.company_profile?.company_name || 'Perusahaan'
    : activeApplication?.job_seeker_profile?.user?.name || 'Pelamar';

  const activeSubtitle = activeApplication?.vacancy?.title || 'Posisi Lowongan';
  const activeAvatar = getConversationAvatar(activeApplication);
  const currentUserAvatar: string | null = auth?.user?.avatar || auth?.user?.company_profile?.logo_url || null;

  const unreadAdminCount = adminDirectMessages.filter(
    (m) => m.recipient_id === currentUserId && !m.is_read
  ).length;

  return (
    <LayoutComponent>
      <Head title="Pesan - Prosera" />

      {/* Main Messages Container - Optimized to fit nicely within viewport without window scroll */}
      <div
        className={
          isCompany
            ? "mx-auto max-w-[1440px] w-full px-4 py-3 sm:px-6 lg:px-7 flex flex-col h-[calc(100dvh-72px)] max-h-[calc(100dvh-72px)] overflow-hidden"
            : "w-full py-2 sm:py-3 flex-1 flex flex-col min-h-0 h-[calc(100dvh_-_4rem_-_1px_-_var(--seeker-nav-height,0px))] max-h-[calc(100dvh_-_4rem_-_1px_-_var(--seeker-nav-height,0px))] overflow-hidden"
        }
      >
        {/* Master Chat Box - Full-height viewport container with scrollable panels */}
        <div className="flex-1 min-h-0 h-full rounded-2xl sm:rounded-3xl border border-[#E2EAF3] dark:border-[#1E2B4D] bg-white dark:bg-[#071336] shadow-sm overflow-hidden flex flex-col md:flex-row">
          
          {/* ===================== LEFT PANE: CONVERSATION LIST ===================== */}
          {/* On mobile: visible when mobileView === 'list'; on md+: always visible side-by-side */}
          <div
            className={`w-full md:w-[340px] lg:w-[380px] border-r border-[#E2EAF3] dark:border-[#1E2B4D] flex flex-col shrink-0 min-h-0 h-full bg-white dark:bg-[#071336] overflow-hidden ${
              mobileView === 'chat' ? 'hidden md:flex' : 'flex'
            }`}
          >
            {/* Search Input & Filter Tabs (Sticky Top of Left Pane) */}
            <div className="p-3.5 border-b border-[#F1F5F9] dark:border-[#1E2B4D] shrink-0 bg-white dark:bg-[#071336]">
              <div className="relative flex items-center">
                <Search className="absolute left-3.5 h-4 w-4 text-slate-400 pointer-events-none" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari pesan atau nama..."
                  className="w-full rounded-2xl border border-[#E2EAF3] dark:border-[#1E2B4D] bg-[#F8FAFC] dark:bg-[#050E2E] pl-10 pr-3.5 py-2 text-xs text-[#102B4B] dark:text-white placeholder:text-slate-400 focus:border-[#1769E0] focus:ring-2 focus:ring-[#1769E0]/20 outline-none transition min-h-[40px]"
                />
              </div>

              {/* Filter Tabs */}
              <div className="flex items-center gap-1.5 mt-3 text-xs">
                <button
                  type="button"
                  onClick={() => setFilterTab('all')}
                  className={`rounded-xl px-3 py-1.5 font-bold transition cursor-pointer select-none ${
                    filterTab === 'all'
                      ? 'bg-[#EBF5FA] text-[#123B5D] dark:bg-[#0D2352] dark:text-[#38BDF8]'
                      : 'text-[#64748B] hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-slate-200'
                  }`}
                >
                  Semua
                </button>

                <button
                  type="button"
                  onClick={() => setFilterTab('unread')}
                  className={`rounded-xl px-3 py-1.5 font-bold transition cursor-pointer select-none flex items-center gap-1.5 ${
                    filterTab === 'unread'
                      ? 'bg-[#EBF5FA] text-[#123B5D] dark:bg-[#0D2352] dark:text-[#38BDF8]'
                      : 'text-[#64748B] hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-slate-200'
                  }`}
                >
                  <span>Belum Dibaca</span>
                  {unreadAdminCount > 0 && (
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#E64B55] text-white text-[9px] font-black">
                      {unreadAdminCount}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setFilterTab('important')}
                  className={`rounded-xl px-3 py-1.5 font-bold transition cursor-pointer select-none ${
                    filterTab === 'important'
                      ? 'bg-[#EBF5FA] text-[#123B5D] dark:bg-[#0D2352] dark:text-[#38BDF8]'
                      : 'text-[#64748B] hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-slate-200'
                  }`}
                >
                  Pengumuman
                </button>
              </div>
            </div>

            {/* Scrollable Conversation List with Smooth Slim Scrollbar */}
            <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden custom-scrollbar divide-y divide-[#F1F5F9] dark:divide-[#1E2B4D] overscroll-contain">
              {/* PINNED ITEM: Administrator Prosera (Official) */}
              <div
                onClick={handleSelectAdmin}
                className={`flex items-start justify-between gap-3 p-3.5 transition cursor-pointer border-l-4 ${
                  isAdminSelected
                    ? 'bg-[#EBF5FA] border-l-[#1769E0] dark:bg-[#0D2352] dark:border-l-[#1769E0]'
                    : 'border-l-transparent hover:bg-slate-50 dark:hover:bg-white/5'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <ChatAvatar
                    src={adminContact?.avatar}
                    name={adminContact?.name || 'Administrator Prosera'}
                    className="h-11 w-11 rounded-2xl border-blue-200 bg-blue-50 text-[#1769E0] shadow-xs dark:border-blue-900/50 dark:bg-blue-950/60 dark:text-[#38BDF8]"
                    fallbackIcon={<ShieldCheck className="h-6 w-6" />}
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h3 className="font-extrabold text-xs text-[#102B4B] dark:text-white truncate">
                        Administrator Prosera
                      </h3>
                      <span className="rounded bg-blue-100 dark:bg-blue-950 text-[#1769E0] dark:text-[#38BDF8] text-[9px] px-1 font-bold">
                        Resmi
                      </span>
                    </div>
                    <p className="text-[11px] font-medium text-slate-500 dark:text-slate-300 truncate mt-0.5">
                      {adminDirectMessages.length > 0
                        ? adminDirectMessages[adminDirectMessages.length - 1].body
                        : adminAnnouncements.length > 0
                        ? adminAnnouncements[0].title
                        : 'Pusat pengumuman dan pesan admin'}
                    </p>
                    <span className="text-[10px] text-slate-400 dark:text-slate-400 block mt-0.5">
                      Pengumuman & Pesan Resmi
                    </span>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-1 shrink-0">
                  <span className="text-[10px] font-medium text-[#94A3B8] dark:text-slate-400">
                    {adminDirectMessages.length > 0
                      ? adminDirectMessages[adminDirectMessages.length - 1].time_ago
                      : 'Admin'}
                  </span>
                  {unreadAdminCount > 0 && (
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#E64B55] text-white text-[9px] font-black">
                      {unreadAdminCount}
                    </span>
                  )}
                </div>
              </div>

              {/* Application Conversations */}
              {filteredConversations.length === 0 && !isAdminSelected ? (
                <div className="py-12 text-center text-xs text-slate-400 dark:text-slate-500 px-4">
                  Belum ada percakapan lamaran pekerjaan yang sesuai.
                </div>
              ) : (
                filteredConversations.map((conv) => {
                  const isSelected = !isAdminSelected && activeApplication?.id === conv.id;
                  const title = isPelamar
                    ? conv.vacancy.company_profile.company_name
                    : conv.job_seeker_profile?.user.name || 'Pelamar';
                  const subtitle = conv.vacancy.title;
                  const convAvatar = getConversationAvatar(conv);
                  const unread = conv.unread_messages_count ?? 0;
                  const snippet = conv.latest_message?.body || 'Klik untuk membuka percakapan...';
                  const timeFormatted = formatMessageTime(conv.latest_message?.created_at || conv.updated_at);

                  return (
                    <div
                      key={conv.id}
                      onClick={() => handleSelectConversation(conv.id)}
                      className={`flex items-start justify-between gap-3 p-3.5 transition cursor-pointer border-l-4 ${
                        isSelected
                          ? 'bg-[#EBF5FA] border-l-[#1769E0] dark:bg-[#0D2352] dark:border-l-[#1769E0]'
                          : 'border-l-transparent hover:bg-slate-50 dark:hover:bg-white/5'
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <ChatAvatar
                          src={convAvatar}
                          name={title}
                          className="h-11 w-11 border-[#D0E5F0] bg-[#EBF5FA] text-[#123B5D] dark:border-[#1E3A6D] dark:bg-[#0D2352] dark:text-[#38BDF8]"
                        />
                        <div className="min-w-0">
                          <h3 className="font-extrabold text-xs text-[#102B4B] dark:text-white truncate">
                            {title}
                          </h3>
                          <p className="text-[11px] font-semibold text-[#64748B] dark:text-slate-300 truncate mt-0.5">
                            {subtitle}
                          </p>
                          <p className="text-[10px] text-slate-400 dark:text-slate-400 truncate mt-0.5">
                            {snippet}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-1.5 shrink-0">
                        <span className="text-[10px] font-medium text-[#94A3B8] dark:text-slate-400">
                          {timeFormatted}
                        </span>
                        {unread > 0 && (
                          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#E64B55] text-white text-[9px] font-black">
                            {unread}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* ===================== RIGHT PANE: ACTIVE CONVERSATION ===================== */}
          {/* On mobile: visible when mobileView === 'chat'; on md+: always visible side-by-side */}
          <div
            className={`flex-1 flex flex-col min-w-0 min-h-0 bg-white dark:bg-[#071336] ${
              mobileView === 'list' ? 'hidden md:flex' : 'flex'
            }`}
          >
            {isAdminSelected ? (
              /* ================== ADMIN / ANNOUNCEMENTS THREAD ================== */
              <>
                {/* Admin Header (Sticky Top of Right Pane) */}
                <div className="flex items-center justify-between p-3.5 sm:p-4 border-b border-[#F1F5F9] dark:border-[#1E2B4D] shrink-0 bg-white dark:bg-[#071336] z-10">
                  <div className="flex items-center gap-3 min-w-0">
                    {/* Back to List Button on Mobile */}
                    <button
                      type="button"
                      onClick={() => setMobileView('list')}
                      className="md:hidden flex items-center justify-center h-9 w-9 rounded-xl border border-[#E2E8F0] dark:border-white/15 bg-[#F8FAFC] hover:bg-[#EBF5FA] dark:bg-slate-800 dark:hover:bg-slate-700 text-[#102B4B] dark:text-white transition shrink-0"
                      aria-label="Kembali ke daftar pesan"
                      title="Kembali ke daftar pesan"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>

                    <ChatAvatar
                      src={adminContact?.avatar}
                      name={adminContact?.name || 'Administrator Prosera'}
                      className="h-10 w-10 sm:h-11 sm:w-11 rounded-2xl border-blue-200 bg-blue-50 text-[#1769E0] dark:border-blue-900/50 dark:bg-blue-950/60 dark:text-[#38BDF8]"
                      fallbackIcon={<ShieldCheck className="h-5 w-5 sm:h-6 sm:w-6" />}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h2 className="font-extrabold text-sm sm:text-base text-[#102B4B] dark:text-white truncate">
                          Administrator Prosera
                        </h2>
                        <span className="rounded-full bg-blue-50 dark:bg-blue-950/80 border border-blue-200 dark:border-blue-900/50 px-2 py-0.5 text-[9px] sm:text-[10px] font-bold text-[#1769E0] dark:text-[#38BDF8] shrink-0">
                          Resmi
                        </span>
                      </div>
                      <p className="text-[11px] sm:text-xs text-[#64748B] dark:text-slate-400 truncate">
                        Pemberitahuan resmi & bantuan dukungan langsung platform
                      </p>
                    </div>
                  </div>
                </div>

                {/* Messages & Announcements List (Scrollable Area) */}
                <div ref={chatScrollContainerRef} className="flex-1 min-h-0 overflow-y-auto custom-scrollbar p-4 sm:p-6 space-y-5 bg-[#F8FBFE]/50 dark:bg-[#020B3C] overscroll-contain">
                  {/* Official Announcements Section */}
                  {adminAnnouncements.length > 0 && (
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 text-xs font-bold text-[#1769E0] dark:text-[#38BDF8] uppercase tracking-wider">
                        <Megaphone className="h-4 w-4" />
                        <span>Pengumuman Siaran Resmi</span>
                      </div>

                      {adminAnnouncements.map((anc) => (
                        <div
                          key={anc.id}
                          className="rounded-2xl border border-blue-200 dark:border-white/10 bg-white dark:bg-[#0B1E48] p-4 shadow-xs"
                        >
                          <div className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-white/10 pb-2 mb-2">
                            <span className="rounded-full bg-blue-50 dark:bg-blue-950/80 px-2.5 py-0.5 text-[10px] font-bold text-[#1769E0] dark:text-[#38BDF8]">
                              {anc.target_label}
                            </span>
                            <span className="text-[10px] text-slate-400 dark:text-slate-400">{anc.time_ago}</span>
                          </div>
                          <h3 className="font-bold text-sm text-[#102B4B] dark:text-white">{anc.title}</h3>
                          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                            {anc.content}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Direct Messages Section */}
                  <div className="space-y-3 pt-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#102B4B] dark:text-white uppercase tracking-wider">
                      <Mail className="h-4 w-4 text-[#1769E0] dark:text-[#38BDF8]" />
                      <span>Percakapan Personal dengan Admin</span>
                    </div>

                    {adminDirectMessages.length === 0 ? (
                      <div className="rounded-2xl border border-slate-100 dark:border-white/10 bg-white dark:bg-[#0B1E48] p-6 text-center text-xs text-slate-400 dark:text-slate-400">
                        Belum ada pesan personal dari Administrator. Anda dapat mengetikkan pertanyaan atau tanggapan di bawah ini.
                      </div>
                    ) : (
                      adminDirectMessages.map((msg) => {
                        const isMine = msg.sender_id === currentUserId;
                        const senderAvatar = isMine
                          ? msg.sender_avatar || currentUserAvatar
                          : msg.sender_avatar || adminContact?.avatar || null;
                        const senderName = isMine ? auth?.user?.name || 'Saya' : 'Administrator Prosera';

                        return (
                          <div
                            key={msg.id}
                            className={`flex items-end gap-2.5 ${isMine ? 'flex-row-reverse' : 'flex-row'}`}
                          >
                            <ChatAvatar
                              src={senderAvatar}
                              name={senderName}
                              className="h-8 w-8 border-[#D0E5F0] dark:border-white/15"
                              fallbackIcon={!isMine ? <ShieldCheck className="h-4 w-4" /> : undefined}
                            />

                            <div
                              className={`flex flex-col max-w-[80%] sm:max-w-[70%] ${
                                isMine ? 'items-end' : 'items-start'
                              }`}
                            >
                              <div
                                className={`flex items-center gap-2 mb-1 text-[11px] text-[#64748B] dark:text-slate-400 ${
                                  isMine ? 'flex-row-reverse' : ''
                                }`}
                              >
                                <span className="font-bold text-[#102B4B] dark:text-white">
                                  {isMine ? 'Saya' : 'Administrator Prosera'}
                                </span>
                                <span>•</span>
                                <span>{msg.time_ago}</span>
                              </div>

                              <div
                                className={`w-full rounded-2xl p-3.5 sm:p-4 text-xs sm:text-sm leading-relaxed ${
                                  isMine
                                    ? 'bg-[#1769E0] text-white rounded-br-none shadow-xs'
                                    : 'bg-white border border-[#E2E8F0] dark:bg-[#0B1E48] dark:border-white/10 text-[#102B4B] dark:text-white rounded-bl-none shadow-xs'
                                }`}
                              >
                                {msg.subject && (
                                  <p className="font-bold border-b dark:border-white/10 pb-1 mb-1 text-xs opacity-90">
                                    Subjek: {msg.subject}
                                  </p>
                                )}
                                <p className="whitespace-pre-wrap">{msg.body}</p>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Reply Form to Admin (Fixed Bottom of Right Pane like WhatsApp) */}
                <form
                  onSubmit={handleSendAdminReply}
                  className="p-3 sm:p-3.5 border-t border-[#E2EAF3] dark:border-[#1E2B4D] flex items-center gap-2.5 bg-white dark:bg-[#071336] shrink-0 z-20 shadow-[0_-4px_20px_rgba(0,0,0,0.03)] dark:shadow-[0_-4px_20px_rgba(0,0,0,0.3)]"
                >
                  <input
                    type="text"
                    value={adminReplyBody}
                    onChange={(e) => setAdminReplyBody(e.target.value)}
                    placeholder="Balas pesan ke Administrator Prosera..."
                    className="flex-1 rounded-2xl border border-[#E2EAF3] dark:border-[#1E2B4D] bg-[#F8FAFC] dark:bg-[#050E2E] px-4 py-2.5 text-xs sm:text-sm text-[#102B4B] dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-[#1769E0] focus:ring-2 focus:ring-[#1769E0]/20 outline-none transition min-h-[44px]"
                    disabled={isSendingAdminReply}
                  />

                  <button
                    type="submit"
                    disabled={isSendingAdminReply || !adminReplyBody.trim()}
                    className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#1769E0] hover:bg-[#1254B5] text-white shadow-sm transition disabled:opacity-50 cursor-pointer shrink-0"
                    aria-label="Kirim balasan ke admin"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </form>
              </>
            ) : activeApplication ? (
              /* ================== JOB APPLICATION CONVERSATION THREAD ================== */
              <>
                {/* Application Header (Sticky Top of Right Pane) */}
                <div className="flex items-center justify-between p-3.5 sm:p-4 border-b border-[#F1F5F9] dark:border-[#1E2B4D] shrink-0 bg-white dark:bg-[#071336] z-10">
                  <div className="flex items-center gap-3 min-w-0">
                    {/* Back to List Button on Mobile */}
                    <button
                      type="button"
                      onClick={() => setMobileView('list')}
                      className="md:hidden flex items-center justify-center h-9 w-9 rounded-xl border border-[#E2E8F0] dark:border-white/15 bg-[#F8FAFC] hover:bg-[#EBF5FA] dark:bg-slate-800 dark:hover:bg-slate-700 text-[#102B4B] dark:text-white transition shrink-0"
                      aria-label="Kembali ke daftar pesan"
                      title="Kembali ke daftar pesan"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>

                    <ChatAvatar
                      src={activeAvatar}
                      name={activeTitle}
                      className="h-10 w-10 sm:h-11 sm:w-11 border-[#D0E5F0] bg-[#EBF5FA] text-[#123B5D] dark:border-[#1E3A6D] dark:bg-[#0D2352] dark:text-[#38BDF8]"
                    />
                    <div className="min-w-0">
                      <h2 className="font-extrabold text-sm sm:text-base text-[#102B4B] dark:text-white truncate">
                        {activeTitle}
                      </h2>
                      <p className="text-[11px] sm:text-xs text-[#64748B] dark:text-slate-400 truncate">
                        {activeSubtitle}
                      </p>
                    </div>
                  </div>

                  <span className="hidden sm:inline-flex rounded-full bg-slate-100 dark:bg-slate-800 text-[#64748B] dark:text-slate-300 text-[10px] font-bold px-2.5 py-1">
                    Lamaran Aktif
                  </span>
                </div>

                {/* Messages Thread Scroll Area with Smooth Scrollbar */}
                <div ref={chatScrollContainerRef} className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden custom-scrollbar p-4 sm:p-6 space-y-4 bg-[#F8FBFE]/40 dark:bg-[#020B3C] overscroll-contain">
                  {messages.length === 0 ? (
                    <div className="py-16 text-center text-xs text-slate-400 dark:text-slate-500">
                      Belum ada pesan dalam percakapan ini. Mulai kirimkan pesan di bawah.
                    </div>
                  ) : (
                    messages.map((msg) => {
                      const isMine = msg.sender_id === currentUserId;
                      const senderAvatar =
                        msg.sender?.avatar || (isMine ? currentUserAvatar : activeAvatar);

                      return (
                        <div
                          key={msg.id}
                          className={`flex items-end gap-2.5 ${isMine ? 'flex-row-reverse' : 'flex-row'}`}
                        >
                          <ChatAvatar
                            src={senderAvatar}
                            name={msg.sender.name}
                            className="h-8 w-8 border-[#D0E5F0] dark:border-white/15"
                          />

                          <div
                            className={`flex flex-col max-w-[80%] sm:max-w-[70%] ${
                              isMine ? 'items-end' : 'items-start'
                            }`}
                          >
                            {/* Sender Meta */}
                            <div
                              className={`flex items-center gap-2 mb-1 text-[11px] text-[#64748B] dark:text-slate-400 ${
                                isMine ? 'flex-row-reverse' : ''
                              }`}
                            >
                              <span className="font-bold text-[#102B4B] dark:text-white">{msg.sender.name}</span>
                              <span>•</span>
                              <span>
                                {new Date(msg.created_at).toLocaleDateString('id-ID', {
                                  day: 'numeric',
                                  month: 'short',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </span>
                            </div>

                            {/* Message Bubble */}
                            <div
                              className={`w-full rounded-2xl p-3.5 sm:p-4 text-xs sm:text-sm leading-relaxed ${
                                isMine
                                  ? 'bg-[#1769E0] text-white rounded-br-none shadow-xs'
                                  : 'bg-[#F8FAFC] border border-[#F1F5F9] dark:bg-[#0B1E48] dark:border-white/10 text-[#102B4B] dark:text-white rounded-bl-none'
                              }`}
                            >
                              <p className="whitespace-pre-wrap">{msg.body}</p>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Bottom Input Form (Fixed Bottom of Right Pane like WhatsApp) */}
                <form
                  onSubmit={handleSendMessage}
                  className="p-3 sm:p-3.5 border-t border-[#E2EAF3] dark:border-[#1E2B4D] flex items-center gap-2.5 bg-white dark:bg-[#071336] shrink-0 z-20 shadow-[0_-4px_20px_rgba(0,0,0,0.03)] dark:shadow-[0_-4px_20px_rgba(0,0,0,0.3)]"
                >
                  <input
                    type="text"
                    value={inputBody}
                    onChange={(e) => setInputBody(e.target.value)}
                    placeholder={isPelamar ? "Tulis pesan ke perusahaan..." : "Tulis balasan pesan ke pelamar..."}
                    className="flex-1 rounded-2xl border border-[#E2EAF3] dark:border-[#1E2B4D] bg-[#F8FAFC] dark:bg-[#050E2E] px-4 py-2.5 text-xs sm:text-sm text-[#102B4B] dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-[#1769E0] focus:ring-2 focus:ring-[#1769E0]/20 outline-none transition min-h-[44px]"
                    disabled={isSending}
                  />

                  <button
                    type="submit"
                    disabled={isSending || !inputBody.trim()}
                    className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#1769E0] hover:bg-[#1254B5] text-white shadow-sm transition disabled:opacity-50 cursor-pointer shrink-0"
                    aria-label="Kirim pesan"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </form>
              </>
            ) : (
              /* ================== EMPTY STATE (NO CHAT SELECTED) ================== */
              <div className="flex-1 min-h-0 flex flex-col items-center justify-center text-center p-8 bg-[#F8FBFE]/40 dark:bg-[#071336]">
                <div className="h-16 w-16 rounded-3xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-900/50 text-[#1769E0] dark:text-[#38BDF8] flex items-center justify-center shadow-xs mb-4">
                  <MessageSquare className="h-8 w-8" />
                </div>
                <h3 className="font-extrabold text-base text-[#102B4B] dark:text-white">
                  Pilih Percakapan
                </h3>
                <p className="mt-1 max-w-sm text-xs text-[#64748B] dark:text-slate-400">
                  Pilih salah satu kontak di kolom sebelah kiri untuk mulai membaca atau membalas pesan.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </LayoutComponent>
  );
}
