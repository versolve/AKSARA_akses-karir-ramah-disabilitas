import { csrfHeaders } from '@/lib/csrf';
import { FormEvent, useState, useEffect, useRef } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { UnsavedChangesGuard } from '@/components/unsaved-changes-dialog';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import AdminLayout from '@/layouts/admin-layout';
import { Head, router, usePage } from '@inertiajs/react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Code2,
  Copy,
  ExternalLink,
  Eye,
  FileText,
  History,
  Info,
  Layers,
  Layout,
  Lightbulb,
  Mail,
  MailCheck,
  MapPin,
  Palette,
  Pencil,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Sparkles,
  Smartphone,
  Monitor,
  Trash2,
  Upload,
  Users,
  X,
  Zap,
} from 'lucide-react';
import type { ReactElement } from 'react';

interface VariableItem {
  key: string;
  label: string;
}

interface EmailAutomationItem {
  id: number;
  key: string;
  name: string;
  category: 'pelamar' | 'perusahaan' | 'keamanan' | 'sistem';
  recipient_type: string;
  trigger_event: string;
  subject: string;
  is_active: boolean;
  variables: VariableItem[] | null;
  view_path: string;
  created_at: string;
  updated_at: string;
}

type SocialLink = {
  platform: string;
  url: string;
};

interface EmailSettingsData {
  id: number;
  header_logo_type: 'text' | 'image' | 'both';
  header_logo_text: string;
  header_logo_subtitle: string;
  header_logo_url: string | null;
  header_bg_type: 'gradient' | 'solid';
  header_bg_color: string;
  header_bg_gradient_end: string;
  header_text_color: string;
  header_subtitle_color: string;
  header_padding: 'compact' | 'normal' | 'spacious';
  footer_disclaimer: string | null;
  footer_help_text: string | null;
  footer_support_email: string | null;
  footer_support_phone: string | null;
  footer_address: string | null;
  footer_copyright: string;
  footer_social_links: SocialLink[] | null;
  footer_bg_color: string;
  footer_text_color: string;
}

interface EmailLogItem {
  id: number;
  automation_key: string | null;
  recipient_email: string;
  recipient_name: string | null;
  subject: string;
  status: 'sent' | 'failed';
  error_message: string | null;
  sent_at: string;
}

interface Props {
  automations: EmailAutomationItem[];
  settings: EmailSettingsData;
  recentLogs: EmailLogItem[];
  stats: {
    total_automations: number;
    active_automations: number;
    inactive_automations: number;
    total_logs: number;
    total_sent: number;
    total_failed: number;
  };
}

export default function EmailAutomationsIndex({
  automations,
  settings,
  recentLogs,
  stats,
}: Props): ReactElement {
  const { flash } = usePage().props as any;

  // Active Tab: 'automations' | 'header' | 'footer' | 'logs'
  const [activeTab, setActiveTab] = useState<'automations' | 'header' | 'footer' | 'logs'>('automations');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  // Edit Automation Modal
  const [editingAutomation, setEditingAutomation] = useState<EmailAutomationItem | null>(null);
  const [editSubject, setEditSubject] = useState('');
  const [editTrigger, setEditTrigger] = useState('');
  const [isUpdatingAutomation, setIsUpdatingAutomation] = useState(false);

  // Preview Modal
  const [previewingAutomation, setPreviewingAutomation] = useState<EmailAutomationItem | null>(null);
  const [previewHtml, setPreviewHtml] = useState<string>('');
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [previewSubject, setPreviewSubject] = useState<string>('');
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [previewFrameHeight, setPreviewFrameHeight] = useState<number>(560);

  // Test Send Modal
  const [testSendAutomation, setTestSendAutomation] = useState<EmailAutomationItem | null>(null);
  const [testEmailAddress, setTestEmailAddress] = useState('');
  const [isSendingTest, setIsSendingTest] = useState(false);

  // Quick Test Form (in tab 4)
  const [quickTestTemplateId, setQuickTestTemplateId] = useState<number>(automations[0]?.id || 1);
  const [quickTestEmail, setQuickTestEmail] = useState('');

  // Branding Settings Form (Tab 2 & 3)
  const normalizeBrandingSettings = (source: EmailSettingsData): EmailSettingsData => ({
    ...source,
    footer_social_links: source.footer_social_links || [
      { platform: 'website', url: 'https://prosera.org' },
      { platform: 'instagram', url: 'https://instagram.com/prosera.id' },
      { platform: 'linkedin', url: 'https://linkedin.com/company/prosera' },
    ],
  });

  const [formData, setFormData] = useState<EmailSettingsData>(() => normalizeBrandingSettings(settings));
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreviewUrl, setLogoPreviewUrl] = useState<string | null>(null);
  const [removeLogo, setRemoveLogo] = useState<boolean>(false);
  const [logoUploadError, setLogoUploadError] = useState<string | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [brandingError, setBrandingError] = useState<string | null>(null);
  const [copiedVariable, setCopiedVariable] = useState<string | null>(null);

  const applySavedBranding = (saved: EmailSettingsData) => {
    setFormData(normalizeBrandingSettings(saved));
    setLogoFile(null);
    setRemoveLogo(false);
    setLogoUploadError(null);
    setLogoPreviewUrl(null);
    setBrandingError(null);
    if (logoInputRef.current) logoInputRef.current.value = '';
  };

  useEffect(() => {
    return () => {
      if (logoPreviewUrl) {
        URL.revokeObjectURL(logoPreviewUrl);
      }
    };
  }, [logoPreviewUrl]);

  const effectiveHeaderLogoUrl = removeLogo ? null : logoPreviewUrl || formData.header_logo_url;

  const handleSelectLogoFile = (file: File | null) => {
    setLogoUploadError(null);
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setLogoUploadError('Ukuran file maksimal 2 MB (PNG, JPG, WEBP, atau SVG).');
      return;
    }
    if (logoPreviewUrl) {
      URL.revokeObjectURL(logoPreviewUrl);
    }
    setLogoFile(file);
    setLogoPreviewUrl(URL.createObjectURL(file));
    setRemoveLogo(false);
  };

  const handleRemoveLogo = () => {
    if (logoPreviewUrl) {
      URL.revokeObjectURL(logoPreviewUrl);
    }
    setLogoFile(null);
    setLogoPreviewUrl(null);
    setRemoveLogo(true);
    setLogoUploadError(null);
    if (logoInputRef.current) {
      logoInputRef.current.value = '';
    }
  };

  // Open Edit Modal
  const handleOpenEdit = (automation: EmailAutomationItem) => {
    setEditingAutomation(automation);
    setEditSubject(automation.subject);
    setEditTrigger(automation.trigger_event);
  };

  // Submit Edit Automation
  const handleSaveAutomation = (e: FormEvent) => {
    e.preventDefault();
    if (!editingAutomation) return;

    setIsUpdatingAutomation(true);
    router.put(
      `/admin/email-automations/${editingAutomation.id}`,
      {
        subject: editSubject,
        trigger_event: editTrigger,
      },
      {
        onSuccess: () => {
          setIsUpdatingAutomation(false);
          setEditingAutomation(null);
        },
        onError: () => {
          setIsUpdatingAutomation(false);
        },
      }
    );
  };

  // Toggle Active
  const handleToggleActive = (automation: EmailAutomationItem) => {
    router.post(
      `/admin/email-automations/${automation.id}/toggle`,
      {},
      {
        preserveScroll: true,
      }
    );
  };

  // Open Preview Modal
  const handleOpenPreview = async (automation: EmailAutomationItem) => {
    setPreviewingAutomation(automation);
    setIsLoadingPreview(true);
    setPreviewHtml('');
    setPreviewError(null);
    setPreviewSubject('');
    setPreviewFrameHeight(560);

    try {
      const response = await fetch(`/admin/email-automations/${automation.id}/preview`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          ...csrfHeaders(),
        },
      });
      const data = await response.json();
      if (data.success) {
        setPreviewHtml(data.html);
        setPreviewSubject(data.rendered_subject);
      } else {
        setPreviewError(data.message || 'Terjadi kesalahan saat merender template.');
      }
    } catch (err: any) {
      setPreviewError(`Gagal memuat pratinjau: ${err.message}`);
    } finally {
      setIsLoadingPreview(false);
    }
  };

  // Open Send Test Modal
  const handleOpenTestSend = (automation: EmailAutomationItem) => {
    setTestSendAutomation(automation);
    setTestEmailAddress('');
  };

  // Submit Test Send
  const handleSubmitTestSend = (e: FormEvent) => {
    e.preventDefault();
    if (!testSendAutomation || !testEmailAddress) return;

    setIsSendingTest(true);
    router.post(
      `/admin/email-automations/${testSendAutomation.id}/test`,
      {
        test_email: testEmailAddress,
      },
      {
        onSuccess: () => {
          setIsSendingTest(false);
          setTestSendAutomation(null);
        },
        onError: () => {
          setIsSendingTest(false);
        },
      }
    );
  };

  // Submit Quick Test from tab 4
  const handleQuickTestSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!quickTestEmail || !quickTestTemplateId) return;

    setIsSendingTest(true);
    router.post(
      `/admin/email-automations/${quickTestTemplateId}/test`,
      {
        test_email: quickTestEmail,
      },
      {
        onSuccess: () => {
          setIsSendingTest(false);
          setQuickTestEmail('');
        },
        onError: () => {
          setIsSendingTest(false);
        },
      }
    );
  };

  // Save Header & Footer Settings
  const saveBrandingAsync = (): Promise<boolean> => {
    setIsSavingSettings(true);
    setBrandingError(null);
    const { header_logo_url: _previewUrl, ...fields } = formData;
    return new Promise<boolean>((resolve) => {
      router.post(
        '/admin/email-automations/settings/header-footer',
        {
          ...fields,
          header_logo_file: logoFile,
          remove_header_logo: removeLogo ? 1 : 0,
        },
        {
          forceFormData: true,
          preserveScroll: true,
          onSuccess: (page) => {
            applySavedBranding(page.props.settings as EmailSettingsData);
            resolve(true);
          },
          onError: (errors) => {
            setBrandingError(Object.values(errors).join(' '));
          },
          onHttpException: (response) => {
            setBrandingError(`Pengaturan gagal disimpan (HTTP ${response.status}). Coba lagi.`);
            return false;
          },
          onNetworkError: () => {
            setBrandingError('Koneksi terputus saat menyimpan pengaturan. Coba lagi.');
            return false;
          },
          onFinish: () => {
            setIsSavingSettings(false);
            resolve(false);
          },
        }
      );
    });
  };

  const handleSaveBranding = (e: FormEvent) => {
    e.preventDefault();
    void saveBrandingAsync();
  };

  // Reset to Defaults
  const handleResetDefaults = () => {
    if (confirm('Apakah Anda yakin ingin mengembalikan seluruh desain header dan footer ke setelan default Prosera?')) {
      router.post(
        '/admin/email-automations/settings/reset',
        {},
        {
          preserveScroll: true,
          onSuccess: (page) => applySavedBranding(page.props.settings as EmailSettingsData),
        }
      );
    }
  };

  // Copy variable helper
  const copyVariableToClipboard = (variableKey: string) => {
    const textToCopy = `{{${variableKey}}}`;
    navigator.clipboard.writeText(textToCopy);
    setCopiedVariable(variableKey);
    setTimeout(() => setCopiedVariable(null), 2000);
  };

  // Insert variable into subject input
  const insertVariableToSubject = (variableKey: string) => {
    setEditSubject((prev) => `${prev} {{${variableKey}}}`);
  };

  // Filter automations
  const filteredAutomations = automations.filter((auto) => {
    const matchesSearch =
      auto.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      auto.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
      auto.key.toLowerCase().includes(searchQuery.toLowerCase()) ||
      auto.recipient_type.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || auto.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const getCategoryBadge = (category: string) => {
    switch (category) {
      case 'pelamar':
        return (
          <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 dark:bg-sky-950/40 border border-blue-200 dark:border-sky-800/40 px-2 py-0.5 text-[10px] font-bold text-[#1769E0] dark:text-sky-300">
            <Users className="h-3 w-3" />
            Pelamar
          </span>
        );
      case 'perusahaan':
        return (
          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/40 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
            <ShieldCheck className="h-3 w-3" />
            Perusahaan
          </span>
        );
      case 'keamanan':
        return (
          <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/40 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
            <Shield className="h-3 w-3" />
            Keamanan / OTP
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 rounded-md bg-[#E0F9FB] dark:bg-cyan-950/40 border border-cyan-200 dark:border-cyan-800/40 px-2 py-0.5 text-[10px] font-bold text-[#023D87] dark:text-cyan-300">
            <Zap className="h-3 w-3" />
            Sistem
          </span>
        );
    }
  };

  const isBrandingDirty =
    JSON.stringify(formData) !== JSON.stringify(normalizeBrandingSettings(settings)) ||
    logoFile !== null ||
    removeLogo;
  const isModalDirty = Boolean(
    editingAutomation &&
      (editSubject !== editingAutomation.subject || editTrigger !== editingAutomation.trigger_event)
  );
  const isFormDirty = isBrandingDirty || isModalDirty;

  return (
    <AdminLayout>
      <UnsavedChangesGuard
        isDirty={isFormDirty}
        isSubmitting={isSavingSettings}
        onSave={isBrandingDirty && !isModalDirty ? saveBrandingAsync : undefined}
      />
      <Head title="Kelola Otomatisasi & Desain Email - Prosera Admin" />

      <div className="min-h-full px-4 py-6 sm:px-6 lg:px-8 pb-16">
        <div className="mx-auto max-w-[1440px] space-y-6">
          {/* Flash Notifications */}
          {flash?.success && (
            <div className="flex items-center gap-2.5 rounded-2xl border border-emerald-200 dark:border-emerald-800/40 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3 text-xs sm:text-sm font-semibold text-emerald-800 dark:text-emerald-300 shadow-xs">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>{flash.success}</span>
            </div>
          )}
          {flash?.error && (
            <div className="flex items-center gap-2.5 rounded-2xl border border-rose-200 dark:border-rose-800/40 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-xs sm:text-sm font-semibold text-rose-800 dark:text-rose-300 shadow-xs">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
              <span>{flash.error}</span>
            </div>
          )}

          {/* Header Title Section */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 dark:bg-sky-950/40 text-[#1769E0] dark:text-sky-300 border border-blue-200 dark:border-sky-800/40 shadow-xs">
                <Mail className="h-5 w-5" />
              </span>
              <h1 className="text-2xl font-black text-[#102B4B] dark:text-white tracking-tight">
                Otomatisasi & Template Email
              </h1>
            </div>
            <p className="mt-1 text-xs sm:text-sm text-[#64748B] dark:text-slate-400">
              Kelola 11 pemicu email otomatis sistem, kustomisasi subjek dan variabel dinamis, serta sesuaikan desain header & footer email secara terpusat.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              onClick={() => setActiveTab('logs')}
              variant="outline"
              className="text-xs h-9 font-semibold gap-1.5 border-slate-200 dark:border-white/10 dark:bg-white/5"
            >
              <History className="h-3.5 w-3.5 text-slate-500" />
              <span>Log Pengiriman</span>
            </Button>
            <Button
              type="button"
              onClick={() => handleOpenTestSend(automations[0])}
              className="bg-[#1769E0] hover:bg-[#1258c2] text-white text-xs h-9 font-bold gap-1.5 shadow-sm"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Kirim Email Tes</span>
            </Button>
          </div>
        </div>

        {/* 4 Summary Stats Cards */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="rounded-2xl border border-slate-100 dark:border-white/10 bg-white dark:bg-[#071336] p-4 shadow-xs">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
              <span className="text-xs font-semibold">Total Otomatisasi</span>
              <Zap className="h-4 w-4 text-[#1769E0]" />
            </div>
            <div className="mt-2 text-2xl font-black text-[#102B4B] dark:text-white">
              {stats.total_automations}
            </div>
            <div className="mt-0.5 text-[11px] font-medium text-slate-500">
              Pemicu alur kerja aktif
            </div>
          </div>

          <div className="rounded-2xl border border-slate-100 dark:border-white/10 bg-white dark:bg-[#071336] p-4 shadow-xs">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
              <span className="text-xs font-semibold">Status Pemicu</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="mt-2 text-2xl font-black text-emerald-600">
              {stats.active_automations} <span className="text-sm font-bold text-slate-400">/ {stats.total_automations}</span>
            </div>
            <div className="mt-0.5 text-[11px] font-medium text-emerald-600">
              {stats.inactive_automations === 0 ? 'Semua aktif bekerja' : `${stats.inactive_automations} pemicu dinonaktifkan`}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-100 dark:border-white/10 bg-white dark:bg-[#071336] p-4 shadow-xs">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
              <span className="text-xs font-semibold">Email Terkirim</span>
              <MailCheck className="h-4 w-4 text-[#1769E0]" />
            </div>
            <div className="mt-2 text-2xl font-black text-[#102B4B] dark:text-white">
              {stats.total_sent}
            </div>
            <div className="mt-0.5 text-[11px] font-medium text-slate-500">
              Log pengiriman tercatat
            </div>
          </div>

          <div className="rounded-2xl border border-slate-100 dark:border-white/10 bg-white dark:bg-[#071336] p-4 shadow-xs">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
              <span className="text-xs font-semibold">Branding Template</span>
              <Palette className="h-4 w-4 text-[#008899]" />
            </div>
            <div className="mt-2 text-2xl font-black text-[#102B4B] dark:text-white">
              Aktif
            </div>
            <div className="mt-0.5 text-[11px] font-medium text-[#008899]">
              Header & Footer Terpusat
            </div>
          </div>
        </div>

        {/* Tab Navigation Navigation Bar */}
        <div className="flex border-b border-slate-200 dark:border-white/10 overflow-x-auto gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('automations')}
            className={`flex items-center gap-2 px-4 py-3 text-xs sm:text-sm font-bold transition border-b-2 whitespace-nowrap ${
              activeTab === 'automations'
                ? 'border-[#1769E0] text-[#1769E0] dark:text-sky-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-white'
            }`}
          >
            <Zap className="h-4 w-4" />
            <span>Daftar Otomatisasi Email ({automations.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('header')}
            className={`flex items-center gap-2 px-4 py-3 text-xs sm:text-sm font-bold transition border-b-2 whitespace-nowrap ${
              activeTab === 'header'
                ? 'border-[#1769E0] text-[#1769E0] dark:text-sky-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-white'
            }`}
          >
            <Layout className="h-4 w-4" />
            <span>Desain Header Email</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('footer')}
            className={`flex items-center gap-2 px-4 py-3 text-xs sm:text-sm font-bold transition border-b-2 whitespace-nowrap ${
              activeTab === 'footer'
                ? 'border-[#1769E0] text-[#1769E0] dark:text-sky-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-white'
            }`}
          >
            <FileText className="h-4 w-4" />
            <span>Desain Footer Email</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('logs')}
            className={`flex items-center gap-2 px-4 py-3 text-xs sm:text-sm font-bold transition border-b-2 whitespace-nowrap ${
              activeTab === 'logs'
                ? 'border-[#1769E0] text-[#1769E0] dark:text-sky-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-white'
            }`}
          >
            <History className="h-4 w-4" />
            <span>Log & Uji Coba Pengiriman</span>
          </button>
        </div>

        {/* ======================================================== */}
        {/* TAB 1: DAFTAR OTOMATISASI EMAIL (TRIGGERS & TEMPLATES)   */}
        {/* ======================================================== */}
        {activeTab === 'automations' && (
          <div className="space-y-5">
            {/* Search and Category Filter Toolbar */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-slate-100 dark:border-white/10 bg-white dark:bg-[#071336] p-4 shadow-xs">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-600 dark:text-slate-300" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama otomatisasi, subjek, atau target..."
                  className="h-10 w-full rounded-xl border border-slate-300 dark:border-white/20 bg-slate-50 dark:bg-white/5 pl-10 pr-4 text-xs font-medium text-slate-800 dark:text-white placeholder:text-slate-600 dark:placeholder:text-slate-400 focus:border-[#1769E0] focus:bg-white dark:focus:bg-[#050E2E] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: 'all', label: 'Semua' },
                  { id: 'pelamar', label: 'Pelamar' },
                  { id: 'perusahaan', label: 'Perusahaan' },
                  { id: 'keamanan', label: 'Keamanan' },
                  { id: 'sistem', label: 'Sistem' },
                ].map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                      selectedCategory === cat.id
                        ? 'border border-[#1769E0] bg-[#1769E0] text-white shadow-xs'
                        : 'border border-slate-300/90 dark:border-white/15 bg-slate-200/75 dark:bg-white/10 text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-white/20 hover:border-slate-400'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Automation Cards Grid */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              {filteredAutomations.map((auto) => (
                <div
                  key={auto.id}
                  className={`flex flex-col justify-between rounded-2xl border bg-white dark:bg-[#071336] p-5 shadow-xs transition duration-200 ${
                    auto.is_active
                      ? 'border-slate-200 dark:border-white/10 hover:border-blue-300'
                      : 'border-slate-200/60 dark:border-white/5 bg-slate-50/40 dark:bg-white/2 opacity-75'
                  }`}
                >
                  <div className="space-y-3">
                    {/* Header Row: Category Badge + Recipient + Switch Toggle */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {getCategoryBadge(auto.category)}
                        <span className="rounded-md bg-slate-100 dark:bg-white/10 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:text-slate-300">
                          {auto.recipient_type}
                        </span>
                      </div>

                      {/* On/Off Switch */}
                      <div className="flex items-center gap-2">
                        <span className={`text-[11px] font-bold ${auto.is_active ? 'text-emerald-600' : 'text-slate-400'}`}>
                          {auto.is_active ? 'Aktif' : 'Nonaktif'}
                        </span>
                        <label className="relative inline-flex cursor-pointer items-center shrink-0">
                          <input
                            type="checkbox"
                            checked={auto.is_active}
                            onChange={() => handleToggleActive(auto)}
                            className="peer sr-only"
                          />
                          <div className="peer h-5 w-9 rounded-full bg-slate-300 dark:bg-slate-700 after:absolute after:left-[2px] after:top-[2px] after:h-4 after:w-4 after:rounded-full after:border after:border-gray-300 after:bg-white after:transition-all after:content-[''] peer-checked:bg-[#1769E0] peer-checked:after:translate-x-full peer-checked:after:border-white peer-focus:outline-none"></div>
                        </label>
                      </div>
                    </div>

                    {/* Automation Title & System Key */}
                    <div>
                      <h3 className="text-base font-extrabold text-[#102B4B] dark:text-white leading-snug">
                        {auto.name}
                      </h3>
                      <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-400">
                        <code className="rounded bg-slate-100 dark:bg-white/10 px-1.5 py-0.5 text-[10px] font-mono text-slate-600 dark:text-slate-300">
                          key: {auto.key}
                        </code>
                        <span>•</span>
                        <span className="font-mono text-[10px] text-slate-500">
                          {auto.view_path}.blade.php
                        </span>
                      </div>
                    </div>

                    {/* Trigger Event Description */}
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed bg-slate-50/70 dark:bg-white/5 p-3 rounded-xl border border-slate-100 dark:border-white/5">
                      <span className="font-bold text-[#102B4B] dark:text-white">Pemicu: </span>
                      {auto.trigger_event}
                    </p>

                    {/* Subject Line Template */}
                    <div className="rounded-xl border border-blue-50 dark:border-white/5 bg-blue-50/40 dark:bg-sky-950/20 p-3">
                      <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 mb-1">
                        <span className="flex items-center gap-1">
                          <Mail className="h-3 w-3 text-[#1769E0]" />
                          Template Subjek Email:
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-[#102B4B] dark:text-white break-words">
                        {auto.subject}
                      </p>
                    </div>

                    {/* Available Variables Chips */}
                    {auto.variables && auto.variables.length > 0 && (
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                          Variabel Tersedia:
                        </span>
                        <div className="flex flex-wrap gap-1">
                          {auto.variables.map((v) => (
                            <button
                              key={v.key}
                              type="button"
                              onClick={() => copyVariableToClipboard(v.key)}
                              title={`Klik untuk salin {{${v.key}}}`}
                              className="inline-flex items-center gap-1 rounded-md bg-white dark:bg-white/10 border border-slate-200 dark:border-white/10 px-2 py-0.5 text-[10px] font-mono text-slate-700 dark:text-slate-300 hover:border-[#1769E0] hover:text-[#1769E0] transition cursor-pointer"
                            >
                              <Code2 className="h-2.5 w-2.5 text-slate-400" />
                              <span>{`{{${v.key}}}`}</span>
                              {copiedVariable === v.key ? (
                                <Check className="h-2.5 w-2.5 text-emerald-600 stroke-[3]" />
                              ) : null}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Actions Footer */}
                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-white/10 flex items-center justify-between gap-2">
                    <Button
                      type="button"
                      onClick={() => handleOpenPreview(auto)}
                      variant="outline"
                      className="text-xs h-8 font-bold gap-1 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-white/10 hover:bg-slate-50"
                    >
                      <Eye className="h-3 w-3 text-slate-500" />
                      <span>Pratinjau HTML</span>
                    </Button>

                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        onClick={() => handleOpenTestSend(auto)}
                        variant="ghost"
                        className="text-xs h-8 font-bold gap-1 text-slate-600 dark:text-slate-300 hover:text-[#1769E0]"
                        title="Kirim email uji coba"
                      >
                        <Send className="h-3 w-3" />
                        <span>Kirim Tes</span>
                      </Button>

                      <Button
                        type="button"
                        onClick={() => handleOpenEdit(auto)}
                        className="bg-[#1769E0] hover:bg-[#1258c2] text-white text-xs h-8 font-bold gap-1 shadow-2xs"
                      >
                        <Pencil className="h-3 w-3" />
                        <span>Edit Subjek</span>
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {filteredAutomations.length === 0 && (
              <div className="rounded-2xl border border-dashed border-slate-200 dark:border-white/10 p-12 text-center bg-white dark:bg-[#071336]">
                <Mail className="mx-auto h-8 w-8 text-slate-300 dark:text-slate-600 mb-2" />
                <p className="text-sm font-bold text-[#102B4B] dark:text-white">Tidak Ada Otomatisasi yang Cocok</p>
                <p className="text-xs text-slate-500 mt-1">Coba gunakan kata kunci pencarian atau kategori lain.</p>
              </div>
            )}
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 2: DESAIN HEADER EMAIL (BRANDING & KUSTOMISASI)      */}
        {/* ======================================================== */}
        {activeTab === 'header' && (
          <form onSubmit={handleSaveBranding} className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Form Settings (Left 7 cols) */}
            <div className="space-y-5 rounded-2xl border border-slate-100 dark:border-white/10 bg-white dark:bg-[#071336] p-6 shadow-xs lg:col-span-7">
              <div className="border-b border-slate-100 dark:border-white/10 pb-4">
                <h2 className="text-base font-bold text-[#102B4B] dark:text-white flex items-center gap-2">
                  <Layout className="h-4 w-4 text-[#1769E0]" />
                  <span>Kustomisasi Desain Header Email</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Pengaturan ini akan diterapkan secara serentak ke seluruh 11 template email yang dikirimkan oleh sistem Prosera.
                </p>
              </div>

              {/* Mode Tampilan Logo */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                  Tipe Tampilan Logo
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'text', label: 'Teks Saja' },
                    { id: 'image', label: 'Gambar Saja' },
                    { id: 'both', label: 'Teks & Gambar' },
                  ].map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setFormData({ ...formData, header_logo_type: mode.id as any })}
                      className={`h-10 rounded-xl border text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                        formData.header_logo_type === mode.id
                          ? 'border-[#1769E0] bg-blue-50/70 dark:bg-sky-950/40 text-[#1769E0] dark:text-sky-300'
                          : 'border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <span>{mode.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Nama Logo & Subtitle */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                    Teks Nama Logo <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.header_logo_text}
                    onChange={(e) => setFormData({ ...formData, header_logo_text: e.target.value })}
                    className="h-10 w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 px-3.5 text-xs font-semibold text-slate-800 dark:text-white focus:border-[#1769E0] focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                    Tagline / Subtitle Header
                  </label>
                  <input
                    type="text"
                    value={formData.header_logo_subtitle}
                    onChange={(e) => setFormData({ ...formData, header_logo_subtitle: e.target.value })}
                    placeholder="Platform Karier Ramah Disabilitas"
                    className="h-10 w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 px-3.5 text-xs font-medium text-slate-800 dark:text-white focus:border-[#1769E0] focus:outline-none"
                  />
                </div>
              </div>

              {/* Unggah Gambar Logo */}
              {formData.header_logo_type !== 'text' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                    Gambar Logo Header
                  </label>
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept=".png,.jpg,.jpeg,.webp,.svg,image/png,image/jpeg,image/webp,image/svg+xml"
                    className="hidden"
                    onChange={(e) => handleSelectLogoFile(e.target.files?.[0] ?? null)}
                  />

                  {effectiveHeaderLogoUrl ? (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50/80 dark:bg-white/5 p-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex h-12 w-24 shrink-0 items-center justify-center rounded-lg border border-slate-200 dark:border-white/10 bg-[#0F172A] p-2">
                          <img
                            src={effectiveHeaderLogoUrl}
                            alt="Pratinjau Logo Header Email"
                            className="max-h-8 max-w-full object-contain"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                            {logoFile ? 'Logo Header Email (Baru diunggah)' : 'Logo Header Email'}
                          </p>
                          <p className="text-[11px] font-light text-slate-600 dark:text-slate-300">
                            PNG, JPG, WEBP, atau SVG · Maks. 2 MB
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => logoInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-white/10 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-white/20 transition cursor-pointer"
                        >
                          <Upload className="h-3.5 w-3.5" />
                          <span>Ganti Gambar</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleRemoveLogo}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 dark:border-rose-800/60 bg-rose-50 dark:bg-rose-950/40 px-3 py-1.5 text-xs font-bold text-rose-600 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-950/60 transition cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Hapus</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => logoInputRef.current?.click()}
                      className="flex w-full flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-slate-300 dark:border-white/20 bg-slate-50/70 dark:bg-white/5 px-4 py-5 text-center transition hover:border-[#1769E0] hover:bg-blue-50/40 dark:hover:bg-white/10 cursor-pointer"
                    >
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/60 text-[#1769E0] dark:text-[#38BDF8]">
                        <Upload className="h-5 w-5" />
                      </div>
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                        Klik untuk unggah gambar logo
                      </span>
                      <span className="text-[11px] font-light text-slate-600 dark:text-slate-300">
                        Format PNG, JPG, WEBP, atau SVG (maks. 2 MB)
                      </span>
                    </button>
                  )}

                  {logoUploadError && (
                    <p className="mt-1.5 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                      {logoUploadError}
                    </p>
                  )}
                </div>
              )}

              {/* Latar Belakang: Gradien vs Solid */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                  Tipe Latar Belakang Header
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, header_bg_type: 'gradient' })}
                    className={`h-10 rounded-xl border text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                      formData.header_bg_type === 'gradient'
                        ? 'border-[#1769E0] bg-blue-50/70 dark:bg-sky-950/40 text-[#1769E0] dark:text-sky-300'
                        : 'border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <span>Gradien Linier (Modern)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, header_bg_type: 'solid' })}
                    className={`h-10 rounded-xl border text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                      formData.header_bg_type === 'solid'
                        ? 'border-[#1769E0] bg-blue-50/70 dark:bg-sky-950/40 text-[#1769E0] dark:text-sky-300'
                        : 'border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <span>Warna Tunggal (Solid)</span>
                  </button>
                </div>
              </div>

              {/* Pemilihan Warna Latar Belakang */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                    {formData.header_bg_type === 'gradient' ? 'Warna Awal Gradien' : 'Warna Latar Header'}
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={formData.header_bg_color}
                      onChange={(e) => setFormData({ ...formData, header_bg_color: e.target.value })}
                      className="h-10 w-12 cursor-pointer rounded-xl border border-slate-200 bg-white p-1"
                    />
                    <input
                      type="text"
                      value={formData.header_bg_color}
                      onChange={(e) => setFormData({ ...formData, header_bg_color: e.target.value })}
                      className="h-10 flex-1 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 px-3.5 text-xs font-mono font-bold text-slate-800 dark:text-white"
                    />
                  </div>
                </div>

                {formData.header_bg_type === 'gradient' && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                      Warna Akhir Gradien
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={formData.header_bg_gradient_end}
                        onChange={(e) => setFormData({ ...formData, header_bg_gradient_end: e.target.value })}
                        className="h-10 w-12 cursor-pointer rounded-xl border border-slate-200 bg-white p-1"
                      />
                      <input
                        type="text"
                        value={formData.header_bg_gradient_end}
                        onChange={(e) => setFormData({ ...formData, header_bg_gradient_end: e.target.value })}
                        className="h-10 flex-1 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 px-3.5 text-xs font-mono font-bold text-slate-800 dark:text-white"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Warna Teks Header */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                    Warna Teks Judul
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={formData.header_text_color}
                      onChange={(e) => setFormData({ ...formData, header_text_color: e.target.value })}
                      className="h-10 w-12 cursor-pointer rounded-xl border border-slate-200 bg-white p-1"
                    />
                    <input
                      type="text"
                      value={formData.header_text_color}
                      onChange={(e) => setFormData({ ...formData, header_text_color: e.target.value })}
                      className="h-10 flex-1 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 px-3.5 text-xs font-mono font-bold text-slate-800 dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                    Warna Teks Tagline / Subtitle
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={formData.header_subtitle_color}
                      onChange={(e) => setFormData({ ...formData, header_subtitle_color: e.target.value })}
                      className="h-10 w-12 cursor-pointer rounded-xl border border-slate-200 bg-white p-1"
                    />
                    <input
                      type="text"
                      value={formData.header_subtitle_color}
                      onChange={(e) => setFormData({ ...formData, header_subtitle_color: e.target.value })}
                      className="h-10 flex-1 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 px-3.5 text-xs font-mono font-bold text-slate-800 dark:text-white"
                    />
                  </div>
                </div>
              </div>

              {/* Padding Header */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                  Tinggi Spasi (Padding) Header
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'compact', label: 'Ringkas (20px)' },
                    { id: 'normal', label: 'Standar (32px)' },
                    { id: 'spacious', label: 'Lega (42px)' },
                  ].map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setFormData({ ...formData, header_padding: p.id as any })}
                      className={`h-9 rounded-xl border text-xs font-bold transition flex items-center justify-center cursor-pointer ${
                        formData.header_padding === p.id
                          ? 'border-[#1769E0] bg-blue-50/70 dark:bg-sky-950/40 text-[#1769E0] dark:text-sky-300'
                          : 'border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="pt-4 border-t border-slate-100 dark:border-white/10 flex items-center justify-between">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleResetDefaults}
                  className="text-xs h-9 font-bold text-rose-600 border-rose-200 hover:bg-rose-50"
                >
                  <RotateCcw className="h-3.5 w-3.5 mr-1" />
                  <span>Reset ke Bawaan</span>
                </Button>

                <Button
                  type="submit"
                  disabled={isSavingSettings}
                  className="bg-[#1769E0] hover:bg-[#1258c2] text-white text-xs h-9 font-bold gap-1.5 shadow-sm"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>{isSavingSettings ? 'Menyimpan...' : 'Simpan Desain Header'}</span>
                </Button>
              </div>
              <InputError role="alert" message={brandingError ?? undefined} />
            </div>

            {/* Live Mockup Preview (Right 5 cols) */}
            <div className="space-y-4 lg:col-span-5">
              <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#071336] p-5 shadow-xs sticky top-24">
                <div className="flex items-center justify-between mb-4 border-b border-slate-100 dark:border-white/10 pb-3">
                  <span className="text-xs font-bold text-[#102B4B] dark:text-white flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                    <span>Pratinjau Langsung Header (Live Mockup)</span>
                  </span>
                  <span className="text-[10px] font-bold text-slate-400">Email Client Preview</span>
                </div>

                {/* Email Box Mockup */}
                <div className="rounded-2xl border border-slate-200 dark:border-white/10 shadow-sm overflow-hidden bg-slate-50 dark:bg-slate-900/40">
                  {/* Header Preview */}
                  <div
                    style={{
                      background:
                        formData.header_bg_type === 'gradient'
                          ? `linear-gradient(135deg, ${formData.header_bg_color} 0%, ${formData.header_bg_gradient_end} 100%)`
                          : formData.header_bg_color,
                      padding:
                        formData.header_padding === 'compact'
                          ? '20px 20px'
                          : formData.header_padding === 'spacious'
                          ? '42px 28px'
                          : '32px 24px',
                      textAlign: 'center',
                    }}
                  >
                    {formData.header_logo_type !== 'text' && effectiveHeaderLogoUrl && (
                      <div className="mb-2">
                        <img
                          src={effectiveHeaderLogoUrl}
                          alt={formData.header_logo_text}
                          className="h-8 max-w-[160px] mx-auto object-contain"
                          onError={(e) => ((e.currentTarget as HTMLElement).style.display = 'none')}
                        />
                      </div>
                    )}

                    {formData.header_logo_type !== 'image' && (
                      <h1
                        style={{
                          color: formData.header_text_color,
                          fontSize: '24px',
                          fontWeight: 800,
                          letterSpacing: '-0.5px',
                          margin: 0,
                          lineHeight: 1.2,
                        }}
                      >
                        {formData.header_logo_text || 'Prosera'}
                      </h1>
                    )}

                    {formData.header_logo_subtitle && (
                      <div
                        style={{
                          color: formData.header_subtitle_color,
                          fontSize: '12px',
                          fontWeight: 500,
                          marginTop: '4px',
                          letterSpacing: '0.2px',
                        }}
                      >
                        {formData.header_logo_subtitle}
                      </div>
                    )}
                  </div>

                  {/* Sample Email Body Mockup */}
                  <div className="p-6 bg-white dark:bg-[#071336] space-y-3">
                    <div className="h-4 w-3/4 bg-slate-200 dark:bg-white/10 rounded"></div>
                    <div className="space-y-2">
                      <div className="h-3 w-full bg-slate-100 dark:bg-white/5 rounded"></div>
                      <div className="h-3 w-5/6 bg-slate-100 dark:bg-white/5 rounded"></div>
                      <div className="h-3 w-2/3 bg-slate-100 dark:bg-white/5 rounded"></div>
                    </div>

                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5 text-center my-4">
                      <span className="text-xl font-mono font-bold text-[#1769E0]">748291</span>
                      <p className="text-[10px] text-slate-400 mt-1">Contoh Konten Email</p>
                    </div>
                  </div>
                </div>

                <p className="mt-3 text-[11px] text-slate-400 text-center flex items-center justify-center gap-1.5">
                  <Lightbulb className="h-3.5 w-3.5 shrink-0 text-amber-500" aria-hidden="true" />
                  <span>Tips: Gunakan kontras warna yang nyaman dibaca agar lolos standar aksesibilitas WCAG.</span>
                </p>
              </div>
            </div>
          </form>
        )}

        {/* ======================================================== */}
        {/* TAB 3: DESAIN FOOTER EMAIL (BRANDING & KONTAK)           */}
        {/* ======================================================== */}
        {activeTab === 'footer' && (
          <form onSubmit={handleSaveBranding} className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Form Settings (Left 7 cols) */}
            <div className="space-y-5 rounded-2xl border border-slate-100 dark:border-white/10 bg-white dark:bg-[#071336] p-6 shadow-xs lg:col-span-7">
              <div className="border-b border-slate-100 dark:border-white/10 pb-4">
                <h2 className="text-base font-bold text-[#102B4B] dark:text-white flex items-center gap-2">
                  <FileText className="h-4 w-4 text-[#1769E0]" />
                  <span>Kustomisasi Desain Footer Email</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Ubah teks legal, pesan bantuan, alamat kantor, kontak support, dan hak cipta footer email resmi.
                </p>
              </div>

              {/* Teks Disclaimer Sistem */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                  Teks Pernyataan / Disclaimer Sistem
                </label>
                <textarea
                  rows={2}
                  value={formData.footer_disclaimer || ''}
                  onChange={(e) => setFormData({ ...formData, footer_disclaimer: e.target.value })}
                  placeholder="Email ini dikirim secara otomatis oleh sistem Prosera..."
                  className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 p-3 text-xs font-medium text-slate-800 dark:text-white focus:border-[#1769E0] focus:outline-none"
                />
              </div>

              {/* Pesan Bantuan / Support Help Text */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                  Pesan Bantuan Pengguna
                </label>
                <textarea
                  rows={2}
                  value={formData.footer_help_text || ''}
                  onChange={(e) => setFormData({ ...formData, footer_help_text: e.target.value })}
                  placeholder="Jika Anda membutuhkan bantuan, silakan hubungi tim layanan pengguna kami..."
                  className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 p-3 text-xs font-medium text-slate-800 dark:text-white focus:border-[#1769E0] focus:outline-none"
                />
              </div>

              {/* Kontak Email & Telepon */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                    Email Dukungan (Support Email)
                  </label>
                  <input
                    type="email"
                    value={formData.footer_support_email || ''}
                    onChange={(e) => setFormData({ ...formData, footer_support_email: e.target.value })}
                    placeholder="support@prosera.org"
                    className="h-10 w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 px-3.5 text-xs font-medium text-slate-800 dark:text-white focus:border-[#1769E0] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                    Telepon / WhatsApp Dukungan
                  </label>
                  <input
                    type="text"
                    value={formData.footer_support_phone || ''}
                    onChange={(e) => setFormData({ ...formData, footer_support_phone: e.target.value })}
                    placeholder="+62 21 1234 5678"
                    className="h-10 w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 px-3.5 text-xs font-medium text-slate-800 dark:text-white focus:border-[#1769E0] focus:outline-none"
                  />
                </div>
              </div>

              {/* Alamat Kantor & Teks Copyright */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                    Alamat Fisik / Lokasi Kantor
                  </label>
                  <input
                    type="text"
                    value={formData.footer_address || ''}
                    onChange={(e) => setFormData({ ...formData, footer_address: e.target.value })}
                    placeholder="Bandung, Jawa Barat, Indonesia"
                    className="h-10 w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 px-3.5 text-xs font-medium text-slate-800 dark:text-white focus:border-[#1769E0] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                    Teks Hak Cipta (Gunakan {'{{year}}'}) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.footer_copyright}
                    onChange={(e) => setFormData({ ...formData, footer_copyright: e.target.value })}
                    placeholder="© {{year}} Prosera. Seluruh hak cipta dilindungi."
                    className="h-10 w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 px-3.5 text-xs font-medium text-slate-800 dark:text-white focus:border-[#1769E0] focus:outline-none"
                    required
                  />
                </div>
              </div>

              {/* Warna Latar & Teks Footer */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                    Warna Latar Footer
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={formData.footer_bg_color}
                      onChange={(e) => setFormData({ ...formData, footer_bg_color: e.target.value })}
                      className="h-10 w-12 cursor-pointer rounded-xl border border-slate-200 bg-white p-1"
                    />
                    <input
                      type="text"
                      value={formData.footer_bg_color}
                      onChange={(e) => setFormData({ ...formData, footer_bg_color: e.target.value })}
                      className="h-10 flex-1 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 px-3.5 text-xs font-mono font-bold text-slate-800 dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                    Warna Teks Footer
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={formData.footer_text_color}
                      onChange={(e) => setFormData({ ...formData, footer_text_color: e.target.value })}
                      className="h-10 w-12 cursor-pointer rounded-xl border border-slate-200 bg-white p-1"
                    />
                    <input
                      type="text"
                      value={formData.footer_text_color}
                      onChange={(e) => setFormData({ ...formData, footer_text_color: e.target.value })}
                      className="h-10 flex-1 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 px-3.5 text-xs font-mono font-bold text-slate-800 dark:text-white"
                    />
                  </div>
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="pt-4 border-t border-slate-100 dark:border-white/10 flex items-center justify-between">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleResetDefaults}
                  className="text-xs h-9 font-bold text-rose-600 border-rose-200 hover:bg-rose-50"
                >
                  <RotateCcw className="h-3.5 w-3.5 mr-1" />
                  <span>Reset ke Bawaan</span>
                </Button>

                <Button
                  type="submit"
                  disabled={isSavingSettings}
                  className="bg-[#1769E0] hover:bg-[#1258c2] text-white text-xs h-9 font-bold gap-1.5 shadow-sm"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>{isSavingSettings ? 'Menyimpan...' : 'Simpan Desain Footer'}</span>
                </Button>
              </div>
              <InputError role="alert" message={brandingError ?? undefined} />
            </div>

            {/* Live Mockup Preview (Right 5 cols) */}
            <div className="space-y-4 lg:col-span-5">
              <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#071336] p-5 shadow-xs sticky top-24">
                <div className="flex items-center justify-between mb-4 border-b border-slate-100 dark:border-white/10 pb-3">
                  <span className="text-xs font-bold text-[#102B4B] dark:text-white flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                    <span>Pratinjau Langsung Footer (Live Mockup)</span>
                  </span>
                  <span className="text-[10px] font-bold text-slate-400">Email Footer Preview</span>
                </div>

                {/* Email Box Mockup */}
                <div className="rounded-2xl border border-slate-200 dark:border-white/10 shadow-sm overflow-hidden bg-slate-50 dark:bg-slate-900/40">
                  {/* Sample content above footer */}
                  <div className="p-5 bg-white dark:bg-[#071336] text-center border-b border-slate-100 dark:border-white/5">
                    <p className="text-xs text-slate-400 italic">... Bagian Isi Konten Email ...</p>
                  </div>

                  {/* Footer Mockup */}
                  <div
                    style={{
                      backgroundColor: formData.footer_bg_color,
                      color: formData.footer_text_color,
                      padding: '24px 24px',
                      textAlign: 'center',
                      fontSize: '12px',
                    }}
                    className="space-y-2"
                  >
                    {formData.footer_disclaimer && (
                      <p style={{ margin: '0 0 6px 0', fontSize: '11px', color: formData.footer_text_color, lineHeight: 1.5 }}>
                        {formData.footer_disclaimer}
                      </p>
                    )}

                    {formData.footer_help_text && (
                      <p style={{ margin: '0 0 8px 0', fontSize: '11px', color: formData.footer_text_color, lineHeight: 1.5 }}>
                        {formData.footer_help_text}
                      </p>
                    )}

                    {(formData.footer_support_email || formData.footer_support_phone) && (
                      <p style={{ margin: '0 0 8px 0', fontSize: '11px', color: '#64748B' }}>
                        {formData.footer_support_email && (
                          <span>
                            Bantuan: <strong style={{ color: '#1769E0' }}>{formData.footer_support_email}</strong>
                          </span>
                        )}
                        {formData.footer_support_email && formData.footer_support_phone && <span> • </span>}
                        {formData.footer_support_phone && (
                          <span>
                            Telp: <strong>{formData.footer_support_phone}</strong>
                          </span>
                        )}
                      </p>
                    )}

                    {formData.footer_address && (
                      <p style={{ margin: '0 0 8px 0', fontSize: '11px', color: '#94A3B8' }}>
                        <MapPin className="inline h-3 w-3 mr-1 align-text-bottom" aria-hidden="true" />
                        {formData.footer_address}
                      </p>
                    )}

                    <p style={{ margin: '8px 0 0 0', fontSize: '11px', color: '#94A3B8' }}>
                      {formData.footer_copyright.replace('{{year}}', String(new Date().getFullYear()))}
                    </p>
                  </div>
                </div>

                <p className="mt-3 text-[11px] text-slate-400 text-center flex items-center justify-center gap-1.5">
                  <Lightbulb className="h-3.5 w-3.5 shrink-0 text-amber-500" aria-hidden="true" />
                  <span>Tips: Seluruh email sistem akan otomatis memuat identitas footer ini secara konsisten.</span>
                </p>
              </div>
            </div>
          </form>
        )}

        {/* ======================================================== */}
        {/* TAB 4: LOG & UJI COBA PENGIRIMAN                         */}
        {/* ======================================================== */}
        {activeTab === 'logs' && (
          <div className="space-y-6">
            {/* Quick Test Send Box */}
            <div className="rounded-2xl border border-blue-100 dark:border-white/10 bg-[#F5F9FF] dark:bg-[#050E2E] p-6 shadow-xs">
              <div className="flex items-center gap-2 mb-2">
                <Send className="h-4 w-4 text-[#1769E0]" />
                <h3 className="text-sm font-bold text-[#102B4B] dark:text-white">Uji Coba Pengiriman Email Nyata</h3>
              </div>
              <p className="text-xs text-slate-500 mb-4 max-w-xl">
                Kirim email uji coba langsung menggunakan konfigurasi SMTP server aktif untuk memverifikasi tampilan dan keterbacaan email di inbox Anda.
              </p>

              <form onSubmit={handleQuickTestSubmit} className="grid grid-cols-1 gap-3 sm:grid-cols-12 items-end">
                <div className="sm:col-span-5">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Pilih Template Otomatisasi
                  </label>
                  <select
                    value={quickTestTemplateId}
                    onChange={(e) => setQuickTestTemplateId(Number(e.target.value))}
                    className="h-10 w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 px-3 text-xs font-semibold text-slate-800 dark:text-white focus:outline-none focus:border-[#1769E0]"
                  >
                    {automations.map((a) => (
                      <option key={a.id} value={a.id} className="text-slate-800">
                        {a.name} ({a.recipient_type})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-5">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Alamat Email Penerima Tes
                  </label>
                  <input
                    type="email"
                    value={quickTestEmail}
                    onChange={(e) => setQuickTestEmail(e.target.value)}
                    placeholder="email.anda@gmail.com"
                    className="h-10 w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 px-3.5 text-xs font-medium text-slate-800 dark:text-white focus:outline-none focus:border-[#1769E0]"
                    required
                  />
                </div>

                <div className="sm:col-span-2">
                  <Button
                    type="submit"
                    disabled={isSendingTest}
                    className="h-10 w-full bg-[#1769E0] hover:bg-[#1258c2] text-white text-xs font-bold gap-1 shadow-sm"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>{isSendingTest ? 'Mengirim...' : 'Kirim Sekarang'}</span>
                  </Button>
                </div>
              </form>
            </div>

            {/* Email Logs Table */}
            <div className="rounded-2xl border border-slate-100 dark:border-white/10 bg-white dark:bg-[#071336] p-5 shadow-xs">
              <div className="flex items-center justify-between mb-4 border-b border-slate-100 dark:border-white/10 pb-3">
                <div>
                  <h3 className="text-sm font-bold text-[#102B4B] dark:text-white flex items-center gap-1.5">
                    <History className="h-4 w-4 text-[#1769E0]" />
                    <span>Riwayat Log Pengiriman Email Terakhir</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Menampilkan 30 catatan aktivitas pengiriman email sistem terbaru.
                  </p>
                </div>
                <span className="text-xs font-bold text-slate-400">
                  Total: {recentLogs.length} Log
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/5 text-slate-600 dark:text-slate-300 font-bold">
                    <tr>
                      <th className="py-3 px-4">Penerima</th>
                      <th className="py-3 px-4">Template / Pemicu</th>
                      <th className="py-3 px-4">Subjek</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Waktu</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-white/5 font-medium text-slate-700 dark:text-slate-300">
                    {recentLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50/50 dark:hover:bg-white/5 transition">
                        <td className="py-3 px-4">
                          <div className="font-bold text-[#102B4B] dark:text-white">{log.recipient_email}</div>
                          {log.recipient_name && (
                            <div className="text-[11px] text-slate-400">{log.recipient_name}</div>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <span className="inline-block rounded-md bg-slate-100 dark:bg-white/10 px-2 py-0.5 text-[10px] font-mono">
                            {log.automation_key || 'Manual Test'}
                          </span>
                        </td>
                        <td className="py-3 px-4 max-w-xs truncate" title={log.subject}>
                          {log.subject}
                        </td>
                        <td className="py-3 px-4">
                          {log.status === 'sent' ? (
                            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 text-emerald-700 px-2 py-0.5 text-[10px] font-bold">
                              <CheckCircle2 className="h-3 w-3" />
                              Terkirim
                            </span>
                          ) : (
                            <span
                              className="inline-flex items-center gap-1 rounded-md bg-rose-50 text-rose-700 px-2 py-0.5 text-[10px] font-bold"
                              title={log.error_message || 'Gagal'}
                            >
                              <AlertCircle className="h-3 w-3" />
                              Gagal
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-slate-400 whitespace-nowrap text-[11px]">
                          {log.sent_at}
                        </td>
                      </tr>
                    ))}

                    {recentLogs.length === 0 && (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-slate-400">
                          Belum ada riwayat pengiriman email yang tercatat.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
        </div>
      </div>

      {/* ======================================================== */}
      {/* MODAL 1: EDIT AUTOMATION (SUBJECT & TRIGGER)             */}
      {/* ======================================================== */}
      <Dialog open={Boolean(editingAutomation)} onOpenChange={(open) => !open && setEditingAutomation(null)}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-[#102B4B]">
              Edit Konfigurasi Otomatisasi Email
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Sesuaikan kalimat subjek dan deskripsi pemicu untuk: <strong>{editingAutomation?.name}</strong>
            </DialogDescription>
          </DialogHeader>

          {editingAutomation && (
            <form onSubmit={handleSaveAutomation} className="space-y-4 py-2">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Template Subjek Email <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={editSubject}
                  onChange={(e) => setEditSubject(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-200 px-3.5 text-xs font-semibold text-slate-800 focus:border-[#1769E0] focus:outline-none"
                  required
                />
                <p className="mt-1 text-[11px] text-slate-400">
                  Gunakan placeholder variabel seperti <code>{'{{user_name}}'}</code> untuk menyisipkan data dinamis.
                </p>
              </div>

              {/* Variable Chips to click and insert */}
              {editingAutomation.variables && editingAutomation.variables.length > 0 && (
                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-2">
                    Klik untuk menyisipkan variabel ke subjek:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {editingAutomation.variables.map((v) => (
                      <button
                        key={v.key}
                        type="button"
                        onClick={() => insertVariableToSubject(v.key)}
                        className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-200 px-2.5 py-1 text-xs font-mono font-semibold text-[#1769E0] hover:bg-blue-50 transition cursor-pointer"
                        title={v.label}
                      >
                        <Code2 className="h-3 w-3 text-slate-400" />
                        <span>{`{{${v.key}}}`}</span>
                        <span className="text-[10px] text-slate-400 font-sans font-normal">({v.label})</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Deskripsi Kapan Pemicu Ini Bekerja
                </label>
                <textarea
                  rows={3}
                  value={editTrigger}
                  onChange={(e) => setEditTrigger(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 p-3 text-xs font-medium text-slate-800 focus:border-[#1769E0] focus:outline-none"
                  required
                />
              </div>

              <DialogFooter className="pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditingAutomation(null)}
                  className="text-xs h-9 font-semibold"
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  disabled={isUpdatingAutomation}
                  className="bg-[#1769E0] hover:bg-[#1258c2] text-white text-xs h-9 font-bold"
                >
                  {isUpdatingAutomation ? 'Menyimpan...' : 'Simpan Perubahan'}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* ======================================================== */}
      {/* MODAL 2: PRATINJAU LIVE HTML (MOCKUP RENDER)             */}
      {/* ======================================================== */}
      <Dialog open={Boolean(previewingAutomation)} onOpenChange={(open) => !open && setPreviewingAutomation(null)}>
        <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col p-0 overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-white/10 flex items-center justify-between">
            <div>
              <DialogTitle className="text-base font-bold text-[#102B4B] dark:text-white">
                Pratinjau Email: {previewingAutomation?.name}
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500 mt-0.5">
                Subjek: <strong>{previewSubject || previewingAutomation?.subject}</strong>
              </DialogDescription>
            </div>

            <div className="flex items-center gap-1 bg-slate-100 dark:bg-white/10 rounded-xl p-1">
              <button
                type="button"
                onClick={() => setPreviewDevice('desktop')}
                className={`p-1.5 rounded-lg text-xs font-bold transition ${
                  previewDevice === 'desktop'
                    ? 'bg-white dark:bg-[#071336] text-[#1769E0] shadow-xs'
                    : 'text-slate-500'
                }`}
                title="Tampilan Desktop (560px)"
              >
                <Monitor className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setPreviewDevice('mobile')}
                className={`p-1.5 rounded-lg text-xs font-bold transition ${
                  previewDevice === 'mobile'
                    ? 'bg-white dark:bg-[#071336] text-[#1769E0] shadow-xs'
                    : 'text-slate-500'
                }`}
                title="Tampilan Ponsel (380px)"
              >
                <Smartphone className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 bg-slate-100 dark:bg-slate-900/50 p-4 overflow-y-auto flex justify-center items-start">
            {isLoadingPreview ? (
              <div className="py-20 text-center space-y-2">
                <RefreshCw className="h-6 w-6 animate-spin mx-auto text-[#1769E0]" />
                <p className="text-xs text-slate-500 font-semibold">Sedang merender template email...</p>
              </div>
            ) : previewError ? (
              <div className="w-full max-w-lg rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-white dark:bg-[#071336] p-6 text-center shadow-sm">
                <AlertCircle className="mx-auto mb-2 h-6 w-6 text-rose-500" />
                <p className="text-xs font-semibold text-rose-600 dark:text-rose-400 break-words">
                  Error: {previewError}
                </p>
              </div>
            ) : (
              <div
                style={{
                  width: previewDevice === 'mobile' ? '380px' : '620px',
                  transition: 'width 0.2s ease',
                }}
                className="max-w-full rounded-2xl border border-slate-200 dark:border-white/10 shadow-lg bg-[#F1F5F9] overflow-hidden"
              >
                <iframe
                  key={`${previewingAutomation?.id ?? 'preview'}-${previewDevice}`}
                  title={`Pratinjau Email ${previewingAutomation?.name ?? ''}`}
                  srcDoc={previewHtml}
                  sandbox="allow-same-origin"
                  style={{ height: `${previewFrameHeight}px` }}
                  className="block w-full border-0 bg-[#F1F5F9]"
                  onLoad={(e) => {
                    try {
                      const doc = e.currentTarget.contentDocument;
                      if (doc) {
                        const height = Math.max(
                          doc.documentElement?.scrollHeight || 0,
                          doc.body?.scrollHeight || 0,
                          480
                        );
                        setPreviewFrameHeight(height + 8);
                      }
                    } catch {
                      // Ignore cross-origin frame access errors
                    }
                  }}
                />
              </div>
            )}
          </div>

          <div className="p-4 border-t border-slate-100 dark:border-white/10 flex items-center justify-between bg-white dark:bg-[#071336]">
            <span className="text-[11px] text-slate-400">
              Template: <code>{previewingAutomation?.view_path}.blade.php</code>
            </span>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setPreviewingAutomation(null)}
                className="text-xs h-8"
              >
                Tutup
              </Button>
              <Button
                type="button"
                onClick={() => {
                  const auto = previewingAutomation;
                  setPreviewingAutomation(null);
                  if (auto) handleOpenTestSend(auto);
                }}
                className="bg-[#1769E0] hover:bg-[#1258c2] text-white text-xs h-8 font-bold gap-1"
              >
                <Send className="h-3 w-3" />
                <span>Kirim Tes ke Email</span>
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* ======================================================== */}
      {/* MODAL 3: KIRIM EMAIL UJI COBA                            */}
      {/* ======================================================== */}
      <Dialog open={Boolean(testSendAutomation)} onOpenChange={(open) => !open && setTestSendAutomation(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-[#102B4B]">
              Kirim Email Uji Coba (Test Send)
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Kirimkan contoh email <strong>{testSendAutomation?.name}</strong> dengan format branding header & footer saat ini.
            </DialogDescription>
          </DialogHeader>

          {testSendAutomation && (
            <form onSubmit={handleSubmitTestSend} className="space-y-4 py-2">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Alamat Email Penerima <span className="text-rose-500">*</span>
                </label>
                <input
                  type="email"
                  value={testEmailAddress}
                  onChange={(e) => setTestEmailAddress(e.target.value)}
                  placeholder="nama.anda@gmail.com"
                  className="h-10 w-full rounded-xl border border-slate-200 px-3.5 text-xs font-medium text-slate-800 focus:border-[#1769E0] focus:outline-none"
                  required
                />
                <p className="mt-1 text-[11px] text-slate-400">
                  Pastikan konfigurasi SMTP di file .env server aktif agar email dapat terkirim.
                </p>
              </div>

              <div className="rounded-xl border border-blue-50 bg-blue-50/40 p-3 text-xs text-slate-600">
                <span className="font-bold text-[#102B4B] block mb-0.5">Subjek yang akan dikirim:</span>
                <span className="text-slate-700 italic">[TEST] {testSendAutomation.subject}</span>
              </div>

              <DialogFooter className="pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setTestSendAutomation(null)}
                  className="text-xs h-9 font-semibold"
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  disabled={isSendingTest}
                  className="bg-[#1769E0] hover:bg-[#1258c2] text-white text-xs h-9 font-bold gap-1"
                >
                  <Send className="h-3 w-3" />
                  <span>{isSendingTest ? 'Mengirim...' : 'Kirim Sekarang'}</span>
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
