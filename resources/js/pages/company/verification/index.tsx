import { useEffect, useRef, useState, type ReactElement, type ChangeEvent, type FormEvent } from 'react';
import { UnsavedChangesGuard } from '@/components/unsaved-changes-dialog';
import CompanyLayout from '@/layouts/company-layout';
import { Head, router } from '@inertiajs/react';
import {
    AlertCircle,
    AlertTriangle,
    ArrowRight,
    Bookmark,
    Building,
    Building2,
    Camera,
    Check,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Clock,
    ExternalLink,
    FileCheck,
    FileSpreadsheet,
    FileText,
    Globe,
    HelpCircle,
    Image as ImageIcon,
    Info,
    Lock,
    MapPin,
    Plus,
    Save,
    Send,
    Shield,
    ShieldAlert,
    ShieldCheck,
    Sparkles,
    Store,
    Trash2,
    Upload,
    UploadCloud,
    User,
    UserCheck,
    X,
} from 'lucide-react';

interface FacilityProofItem {
    id?: number;
    category: 'mobility' | 'sensory' | 'inclusive_workspace';
    facility_key: string;
    facility_name: string;
    photo_path?: string;
    photo_url?: string;
    caption: string;
    file?: File | null;
}

interface VerificationData {
    id: number;
    business_type: 'badan_usaha' | 'umkm';
    status: 'unsubmitted' | 'pending' | 'verified' | 'needs_revision' | 'rejected';
    nib_number?: string;
    nib_file_path?: string;
    npwp_number?: string;
    npwp_file_path?: string;
    akta_file_path?: string;
    operational_license_file_path?: string;
    owner_ktp_file_path?: string;
    owner_npwp_file_path?: string;
    business_photo_1_path?: string;
    business_photo_2_path?: string;
    business_location_url?: string;
    pic_name?: string;
    pic_position?: string;
    pic_email?: string;
    pic_phone?: string;
    pic_id_card_path?: string;
    pic_auth_letter_path?: string;
    is_public_email?: boolean;
    facilities_data?: Record<string, boolean>;
    admin_notes?: string;
    submitted_at?: string;
    reviewed_at?: string;
    badge_legal_verified?: boolean;
    badge_accessible_workplace?: boolean;
    badge_inclusive_remote?: boolean;
    facility_proofs?: FacilityProofItem[];
}

interface CompanyData {
    id: number;
    company_name: string;
    industry?: string;
    description?: string;
    location?: string;
    address?: string;
    website?: string;
    company_size?: string;
    founded_year?: string;
    company_type?: string;
    logo_url?: string | null;
    is_approved: boolean;
    verification_status: string;
    badge_legal_verified: boolean;
    badge_accessible_workplace: boolean;
    badge_inclusive_remote: boolean;
}

interface Props {
    company: CompanyData;
    verification?: VerificationData | null;
    documentUrls?: Record<string, string>;
    industryOptions?: string[];
    companySizeOptions?: string[];
    companyTypeOptions?: string[];
}

const PUBLIC_DOMAINS = [
    'gmail.com', 'googlemail.com', 'yahoo.com', 'ymail.com', 'yahoo.co.id',
    'hotmail.com', 'outlook.com', 'live.com', 'icloud.com', 'mail.com', 'protonmail.com', 'zoho.com'
];

function isPublicEmail(email: string): boolean {
    const domain = email.split('@')[1]?.toLowerCase();
    return !!domain && PUBLIC_DOMAINS.includes(domain);
}

const CORPORATE_TYPES = [
    'Perseroan Terbatas (PT)',
    'Commanditaire Vennootschap (CV)',
    'Badan Usaha Milik Negara (BUMN)',
    'Yayasan / Lembaga Swadaya Masyarakat (NGO)',
];

const ALL_FACILITIES = [
    // Kategori A: Mobilitas
    { key: 'ramp_access', name: 'Jalur Landai (Ramp)', desc: 'Ramp di pintu masuk / penghubung antar-area', category: 'mobility' as const },
    { key: 'wide_doors', name: 'Pintu & Koridor Lebar', desc: 'Akses koridor leluasa untuk kursi roda', category: 'mobility' as const },
    { key: 'elevator_and_parking', name: 'Lift & Parkir Khusus', desc: 'Lift gedung & tempat parkir prioritas', category: 'mobility' as const },
    { key: 'accessible_restroom', name: 'Toilet Khusus Disabilitas', desc: 'Dilengkapi grab bar & ruang gerak memadai', category: 'mobility' as const },
    // Kategori B: Sensorik
    { key: 'guiding_blocks', name: 'Guiding Block (Ubin Pemandu)', desc: 'Jalur pemandu kuning di area luar/dalam gedung', category: 'sensory' as const },
    { key: 'braille_features', name: 'Penanda Berhuruf Braille', desc: 'Tombol lift atau papan ruangan dengan huruf Braille', category: 'sensory' as const },
    { key: 'visual_facilities', name: 'Fasilitas Komunikasi Visual', desc: 'Layar pengumuman visual, jalur evakuasi visual, pencahayaan isyarat', category: 'sensory' as const },
    // Kategori C: Akomodasi Inklusif
    { key: 'accessible_desks', name: 'Meja Kerja Adjustable / Khusus', desc: 'Meja dapat diatur ketinggiannya atau ruang istirahat ramah disabilitas', category: 'inclusive_workspace' as const },
    { key: 'inclusive_policy', name: 'Kebijakan WFH / Kerja Remote & Alat Bantu', desc: 'Dukungan screen reader, live caption rapat, atau interpreter isyarat', category: 'inclusive_workspace' as const },
];

export default function CompanyVerificationPage({
    company,
    verification,
    documentUrls = {},
    industryOptions = [
        'Teknologi Informasi',
        'Keuangan & Perbankan',
        'Kesehatan & Farmasi',
        'Pendidikan',
        'Manufaktur',
        'Retail & E-commerce',
        'Logistik & Transportasi',
        'Kreatif & Media',
        'Lainnya',
    ],
    companySizeOptions = [
        '< 50 karyawan',
        '51 – 200 karyawan',
        '201 – 500 karyawan',
        '501 – 1000 karyawan',
        '> 1000 karyawan',
    ],
    companyTypeOptions = [
        'Perseroan Terbatas (PT)',
        'Commanditaire Vennootschap (CV)',
        'Badan Usaha Milik Negara (BUMN)',
        'Startup',
        'Yayasan / Lembaga Swadaya Masyarakat (NGO)',
        'UMKM / Usaha Perorangan',
        'Lainnya',
    ],
}: Props): ReactElement {
    const [currentStep, setCurrentStep] = useState<number>(1);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [savedRevision, setSavedRevision] = useState(0);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    // STEP 1: Profil Perusahaan
    const [companyName, setCompanyName] = useState(company.company_name || '');
    const [industry, setIndustry] = useState(company.industry || industryOptions[0] || '');
    const [companyType, setCompanyType] = useState(company.company_type || companyTypeOptions[0] || '');
    const [companySize, setCompanySize] = useState(company.company_size || companySizeOptions[0] || '');
    const [website, setWebsite] = useState(company.website || '');
    const [address, setAddress] = useState(company.address === 'Belum diisi' ? '' : (company.address || ''));
    const [description, setDescription] = useState(company.description || '');
    const [logoFile, setLogoFile] = useState<File | null>(null);
    const [logoPreview, setLogoPreview] = useState<string | null>(company.logo_url || null);
    const logoInputRef = useRef<HTMLInputElement>(null);

    // STEP 2: Legalitas Usaha
    const initialBusinessType = verification?.business_type || (CORPORATE_TYPES.includes(company.company_type || '') ? 'badan_usaha' : 'badan_usaha');
    const [businessType, setBusinessType] = useState<'badan_usaha' | 'umkm'>(initialBusinessType);
    const [nibNumber, setNibNumber] = useState(verification?.nib_number || '');
    const [nibFile, setNibFile] = useState<File | null>(null);
    const [npwpNumber, setNpwpNumber] = useState(verification?.npwp_number || '');
    const [npwpFile, setNpwpFile] = useState<File | null>(null);
    const [aktaFile, setAktaFile] = useState<File | null>(null);
    const [operationalLicenseFile, setOperationalLicenseFile] = useState<File | null>(null);

    // UMKM specific
    const [ownerKtpFile, setOwnerKtpFile] = useState<File | null>(null);
    const [ownerNpwpFile, setOwnerNpwpFile] = useState<File | null>(null);
    const [businessPhoto1, setBusinessPhoto1] = useState<File | null>(null);
    const [businessPhoto2, setBusinessPhoto2] = useState<File | null>(null);
    const [businessLocationUrl, setBusinessLocationUrl] = useState(verification?.business_location_url || '');

    // STEP 3: PIC
    const [picName, setPicName] = useState(verification?.pic_name || '');
    const [picPosition, setPicPosition] = useState(verification?.pic_position || '');
    const [picEmail, setPicEmail] = useState(verification?.pic_email || '');
    const [picPhone, setPicPhone] = useState(verification?.pic_phone || '');
    const [picIdCardFile, setPicIdCardFile] = useState<File | null>(null);
    const [picAuthLetterFile, setPicAuthLetterFile] = useState<File | null>(null);

    // STEP 4: Fasilitas Aksesibilitas Checklist & Proof Photos
    const [facilities, setFacilities] = useState<Record<string, boolean>>(() => {
        const initial: Record<string, boolean> = {
            ramp_access: false,
            wide_doors: false,
            elevator_and_parking: false,
            accessible_restroom: false,
            guiding_blocks: false,
            braille_features: false,
            visual_facilities: false,
            accessible_desks: false,
            inclusive_policy: false,
        };
        if (verification?.facilities_data && typeof verification.facilities_data === 'object') {
            Object.entries(verification.facilities_data).forEach(([k, v]) => {
                initial[k] = Boolean(v);
            });
        }
        if (verification?.facility_proofs && Array.isArray(verification.facility_proofs)) {
            verification.facility_proofs.forEach(fp => {
                if (fp.facility_key) {
                    initial[fp.facility_key] = true;
                }
            });
        }
        return initial;
    });

    // Facility proof items with photo preview/path/file
    const [facilityProofList, setFacilityProofList] = useState<FacilityProofItem[]>(() => {
        if (verification?.facility_proofs && Array.isArray(verification.facility_proofs)) {
            return verification.facility_proofs.map(fp => ({
                id: fp.id,
                category: fp.category,
                facility_key: fp.facility_key,
                facility_name: fp.facility_name,
                photo_path: fp.photo_path,
                photo_url: fp.photo_url,
                caption: fp.caption || '',
                file: null,
            }));
        }
        return [];
    });

    // STEP 5: Pernyataan
    const [agreementChecked, setAgreementChecked] = useState(false);

    const emailIsPublic = isPublicEmail(picEmail);
    const isCorporate = CORPORATE_TYPES.includes(companyType);

    // Sync companyType with businessType
    const handleCompanyTypeChange = (newType: string) => {
        setCompanyType(newType);
        if (CORPORATE_TYPES.includes(newType)) {
            setBusinessType('badan_usaha');
        } else if (newType === 'UMKM / Usaha Perorangan') {
            setBusinessType('umkm');
        }
    };

    const handleLogoChange = (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0] || null;
        setLogoFile(file);
        if (file) {
            const url = URL.createObjectURL(file);
            setLogoPreview(url);
        }
    };

    const toggleFacility = (key: string, name: string, category: 'mobility' | 'sensory' | 'inclusive_workspace') => {
        const nextState = !facilities[key];
        setFacilities(prev => ({ ...prev, [key]: nextState }));

        if (nextState) {
            if (!facilityProofList.some(item => item.facility_key === key)) {
                setFacilityProofList(prev => [
                    ...prev,
                    {
                        category,
                        facility_key: key,
                        facility_name: name,
                        caption: '',
                        file: null,
                    }
                ]);
            }
        }
    };

    const handleFacilityFileChange = (key: string, file: File | null) => {
        const previewUrl = file ? URL.createObjectURL(file) : undefined;
        setFacilityProofList(prev => {
            const existingIndex = prev.findIndex(item => item.facility_key === key);
            if (existingIndex >= 0) {
                const next = [...prev];
                next[existingIndex] = {
                    ...next[existingIndex],
                    file,
                    photo_url: previewUrl || next[existingIndex].photo_url,
                };
                return next;
            } else {
                const def = ALL_FACILITIES.find(f => f.key === key);
                return [
                    ...prev,
                    {
                        facility_key: key,
                        facility_name: def?.name || key,
                        category: def?.category || 'mobility',
                        caption: '',
                        file,
                        photo_url: previewUrl,
                    }
                ];
            }
        });
    };

    const handleFacilityCaptionChange = (key: string, caption: string) => {
        setFacilityProofList(prev => {
            const existingIndex = prev.findIndex(item => item.facility_key === key);
            if (existingIndex >= 0) {
                const next = [...prev];
                next[existingIndex] = { ...next[existingIndex], caption };
                return next;
            } else {
                const def = ALL_FACILITIES.find(f => f.key === key);
                return [
                    ...prev,
                    {
                        facility_key: key,
                        facility_name: def?.name || key,
                        category: def?.category || 'mobility',
                        caption,
                        file: null,
                    }
                ];
            }
        });
    };

    // Validation completeness checks for each step
    const isStep1Complete = (): boolean => {
        return !!(
            companyName.trim() &&
            industry &&
            companyType &&
            address.trim() &&
            address !== 'Belum diisi'
        );
    };

    const isStep2Complete = (): boolean => {
        if (businessType === 'badan_usaha') {
            const hasNibFile = !!(nibFile || documentUrls.nib_file_path);
            const hasNpwpFile = !!(npwpFile || documentUrls.npwp_file_path);
            return !!(nibNumber.trim() && npwpNumber.trim() && hasNibFile && hasNpwpFile);
        } else {
            const hasKtp = !!(ownerKtpFile || documentUrls.owner_ktp_file_path);
            const hasNpwp = !!(ownerNpwpFile || documentUrls.owner_npwp_file_path);
            const hasPhoto1 = !!(businessPhoto1 || documentUrls.business_photo_1_path);
            const hasPhoto2 = !!(businessPhoto2 || documentUrls.business_photo_2_path);
            return !!(businessLocationUrl.trim() && hasKtp && hasNpwp && hasPhoto1 && hasPhoto2);
        }
    };

    const isStep3Complete = (): boolean => {
        const hasIdCard = !!(picIdCardFile || documentUrls.pic_id_card_path);
        const basicInfo = !!(picName.trim() && picPosition.trim() && picEmail.trim() && picPhone.trim() && hasIdCard);
        if (emailIsPublic) {
            const hasAuthLetter = !!(picAuthLetterFile || documentUrls.pic_auth_letter_path);
            return basicInfo && hasAuthLetter;
        }
        return basicInfo;
    };

    const isStep4Complete = (): boolean => {
        const activeFacilityKeys = Object.entries(facilities).filter(([_, v]) => Boolean(v)).map(([k]) => k);
        if (activeFacilityKeys.length === 0) return false;
        return activeFacilityKeys.every(key => {
            const item = facilityProofList.find(p => p.facility_key === key);
            return item && (item.file || item.photo_url || item.photo_path);
        });
    };

    const isStep5Complete = (): boolean => {
        return isStep1Complete() && isStep2Complete() && isStep3Complete() && isStep4Complete() && agreementChecked;
    };

    const handleSave = (saveMode: 'draft' | 'submit') => {
        void submitVerification(saveMode);
    };

    const submitVerification = (saveMode: 'draft' | 'submit'): Promise<boolean> => {
        setErrorMessage(null);
        setSuccessMessage(null);

        if (saveMode === 'submit') {
            if (!isStep1Complete()) {
                setErrorMessage('Profil Perusahaan belum lengkap. Mohon lengkapi seluruh kolom bertanda bintang di Langkah 1.');
                setCurrentStep(1);
                return Promise.resolve(false);
            }
            if (!isStep2Complete()) {
                setErrorMessage('Dokumen Legalitas Usaha belum lengkap. Mohon lengkapi nomor dan berkas wajib di Langkah 2.');
                setCurrentStep(2);
                return Promise.resolve(false);
            }
            if (!isStep3Complete()) {
                setErrorMessage('Data PIC / Penanggung Jawab belum lengkap. Mohon lengkapi identitas dan surat kuasa jika ada di Langkah 3.');
                setCurrentStep(3);
                return Promise.resolve(false);
            }
            if (!isStep4Complete()) {
                setErrorMessage('Fasilitas Aksesibilitas belum lengkap. Pilih minimal 1 fasilitas dan lampirkan foto buktinya di Langkah 4.');
                setCurrentStep(4);
                return Promise.resolve(false);
            }
            if (!agreementChecked) {
                setErrorMessage('Anda harus mencentang pernyataan keabsahan dokumen sebelum mengirim verifikasi.');
                setCurrentStep(5);
                return Promise.resolve(false);
            }
        }

        setIsSubmitting(true);
        const formData = new FormData();
        formData.append('save_mode', saveMode);

        // Step 1: Profil Perusahaan
        formData.append('company_name', companyName);
        formData.append('industry', industry);
        formData.append('company_type', companyType);
        formData.append('company_size', companySize);
        formData.append('website', website);
        formData.append('address', address);
        formData.append('description', description);
        if (logoFile) {
            formData.append('logo', logoFile);
        }

        // Step 2: Legalitas Usaha
        formData.append('business_type', businessType);
        if (businessType === 'badan_usaha') {
            formData.append('nib_number', nibNumber);
            formData.append('npwp_number', npwpNumber);
            if (nibFile) formData.append('nib_file', nibFile);
            if (npwpFile) formData.append('npwp_file', npwpFile);
            if (aktaFile) formData.append('akta_file', aktaFile);
            if (operationalLicenseFile) formData.append('operational_license_file', operationalLicenseFile);
        } else {
            formData.append('business_location_url', businessLocationUrl);
            if (nibFile) formData.append('nib_file', nibFile);
            if (ownerKtpFile) formData.append('owner_ktp_file', ownerKtpFile);
            if (ownerNpwpFile) formData.append('owner_npwp_file', ownerNpwpFile);
            if (businessPhoto1) formData.append('business_photo_1', businessPhoto1);
            if (businessPhoto2) formData.append('business_photo_2', businessPhoto2);
        }

        // Step 3: PIC
        formData.append('pic_name', picName);
        formData.append('pic_position', picPosition);
        formData.append('pic_email', picEmail);
        formData.append('pic_phone', picPhone);
        if (picIdCardFile) formData.append('pic_id_card_file', picIdCardFile);
        if (picAuthLetterFile) formData.append('pic_auth_letter_file', picAuthLetterFile);

        // Step 4: Facilities Data
        Object.entries(facilities).forEach(([k, v]) => {
            formData.append(`facilities_data[${k}]`, v ? '1' : '0');
        });

        // Facility proof items with files and captions
        const activeFacilityKeys = Object.entries(facilities).filter(([_, v]) => Boolean(v)).map(([k]) => k);
        activeFacilityKeys.forEach((key, index) => {
            const item = facilityProofList.find(p => p.facility_key === key);
            formData.append(`facility_items[${index}][category]`, item?.category || 'mobility');
            formData.append(`facility_items[${index}][facility_key]`, key);
            formData.append(`facility_items[${index}][facility_name]`, item?.facility_name || key);
            formData.append(`facility_items[${index}][caption]`, item?.caption || '');
            if (item?.file) {
                formData.append(`facility_photo_${key}`, item.file);
                formData.append(`facility_photo_${index}`, item.file);
            }
        });

        return new Promise<boolean>((resolve) => {
            router.post('/company/verification', formData, {
                forceFormData: true,
                preserveScroll: true,
                onSuccess: () => {
                    setIsSubmitting(false);
                    setSavedRevision((prev) => prev + 1);
                    if (saveMode === 'draft') {
                        setSuccessMessage('Draft profil dan berkas verifikasi berhasil disimpan! Anda dapat melanjutkannya kapan saja.');
                    }
                    resolve(true);
                },
                onError: (errors) => {
                    setIsSubmitting(false);
                    const firstKey = Object.keys(errors)[0];
                    if (firstKey) {
                        setErrorMessage(errors[firstKey]);
                    }
                    resolve(false);
                },
                onCancel: () => {
                    setIsSubmitting(false);
                    resolve(false);
                },
            });
        });
    };

    const currentSnapshot = JSON.stringify({
        companyName,
        industry,
        companyType,
        companySize,
        website,
        address,
        description,
        hasLogoFile: Boolean(logoFile),
        businessType,
        nibNumber,
        hasNibFile: Boolean(nibFile),
        npwpNumber,
        hasNpwpFile: Boolean(npwpFile),
        hasAktaFile: Boolean(aktaFile),
        hasOperationalLicenseFile: Boolean(operationalLicenseFile),
        hasOwnerKtpFile: Boolean(ownerKtpFile),
        hasOwnerNpwpFile: Boolean(ownerNpwpFile),
        hasBusinessPhoto1: Boolean(businessPhoto1),
        hasBusinessPhoto2: Boolean(businessPhoto2),
        businessLocationUrl,
        picName,
        picPosition,
        picEmail,
        picPhone,
        hasPicIdCardFile: Boolean(picIdCardFile),
        hasPicAuthLetterFile: Boolean(picAuthLetterFile),
        facilities,
        facilityProofs: facilityProofList.map((fp) => ({
            key: fp.facility_key,
            caption: fp.caption,
            hasFile: Boolean(fp.file),
        })),
        agreementChecked,
    });
    const [savedSnapshot, setSavedSnapshot] = useState<string>(currentSnapshot);
    useEffect(() => {
        if (savedRevision > 0) {
            setSavedSnapshot(currentSnapshot);
        }
    }, [savedRevision]);
    const isDirty = currentSnapshot !== savedSnapshot;

    const status = company.verification_status || (company.is_approved ? 'verified' : 'unsubmitted');
    const isVerified = company.is_approved || status === 'verified';

    const stepsConfig = [
        { num: 1, title: 'Profil Perusahaan', desc: 'Identitas & Logo', isComplete: isStep1Complete() },
        { num: 2, title: 'Legalitas Usaha', desc: 'NIB / NPWP / KTP', isComplete: isStep2Complete() },
        { num: 3, title: 'Verifikasi PIC', desc: 'Identitas & Surat Kuasa', isComplete: isStep3Complete() },
        { num: 4, title: 'Fasilitas Disabilitas', desc: 'Bukti Foto & Checklist', isComplete: isStep4Complete() },
        { num: 5, title: 'Konfirmasi', desc: 'Kirim Dokumen', isComplete: isStep5Complete() },
    ];

    return (
        <CompanyLayout>
            <UnsavedChangesGuard
                isDirty={isDirty}
                isSubmitting={isSubmitting}
                saveLabel="Simpan Draft & Lanjutkan"
                onSave={() => submitVerification('draft')}
            />
            <Head title="Verifikasi Akun Perusahaan - Prosera" />
            <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
                {/* Header */}
                <div className="mb-8">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div>
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800/40 px-3 py-1 text-xs font-bold text-blue-700 dark:text-blue-400 mb-2">
                                <ShieldCheck className="h-3.5 w-3.5" />
                                Onboarding & Verifikasi Profil Inklusif
                            </span>
                            <h1 className="text-2xl sm:text-3xl font-black text-[#102B4B] dark:text-white">
                                Panduan Profil & Berkas Verifikasi Akun
                            </h1>
                            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                Lengkapi identitas perusahaan, dokumen legalitas usaha, PIC, dan bukti fasilitas kerja ramah disabilitas untuk mengaktifkan seluruh fitur rekrutmen.
                            </p>
                        </div>

                        {/* Quick Draft Save Button in Header */}
                        <div className="shrink-0 flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() => handleSave('draft')}
                                disabled={isSubmitting}
                                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#071336] px-4 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5 transition shadow-xs cursor-pointer disabled:opacity-50"
                            >
                                <Bookmark className="h-4 w-4 text-[#1769E0]" />
                                <span>Simpan Draft</span>
                            </button>
                        </div>
                    </div>
                </div>

                {/* EYE-CATCHING RED WARNING BANNER IF UNVERIFIED */}
                {!isVerified && status !== 'pending' && (
                    <div className="mb-8 rounded-2xl border-2 border-rose-500/90 dark:border-rose-600 bg-gradient-to-r from-rose-50 via-red-50 to-rose-100/60 dark:from-rose-950/70 dark:via-[#1c060d] dark:to-[#071336] p-5 shadow-lg shadow-rose-500/10">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <div className="flex items-start gap-3.5">
                                <div className="rounded-2xl bg-rose-600 p-3 text-white shrink-0 shadow-md shadow-rose-600/30 animate-pulse mt-0.5">
                                    <ShieldAlert className="h-6 w-6" />
                                </div>
                                <div className="space-y-1">
                                    <div className="flex items-center gap-2">
                                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-white shadow-xs">
                                            <ShieldAlert className="h-3 w-3 shrink-0" aria-hidden="true" />
                                            <span>Peringatan: Akun Belum Terverifikasi</span>
                                        </span>
                                        <span className="text-[11px] font-extrabold text-rose-700 dark:text-rose-400">
                                            (Publikasi Lowongan Dibatasi)
                                        </span>
                                    </div>
                                    <h2 className="text-base sm:text-lg font-black text-rose-950 dark:text-rose-100">
                                        Segera Lengkapi Profil & Berkas Verifikasi Akun Anda!
                                    </h2>
                                    <p className="text-xs text-rose-900/80 dark:text-rose-200/80 leading-relaxed max-w-2xl">
                                        Demi keamanan pencari kerja disabilitas dan kepatuhan hukum, lowongan kerja yang Anda buat <strong>TIDAK AKAN TAMPIL</strong> ke publik (otomatis berstatus draft) hingga akun diverifikasi. Anda dapat mencicil dokumen dan menyimpannya sebagai <strong>Draft</strong> kapan saja.
                                    </p>
                                </div>
                            </div>
                            <div className="shrink-0 flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => handleSave('draft')}
                                    disabled={isSubmitting}
                                    className="inline-flex items-center gap-1.5 rounded-xl bg-white dark:bg-rose-950/50 border border-rose-300 dark:border-rose-700 px-4 py-2 text-xs font-bold text-rose-800 dark:text-rose-200 hover:bg-rose-50 dark:hover:bg-rose-900/40 transition shadow-xs cursor-pointer"
                                >
                                    <Bookmark className="h-3.5 w-3.5" />
                                    Simpan sebagai Draft
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Status Banners */}
                {isVerified && (
                    <div className="mb-8 rounded-2xl border border-emerald-200 dark:border-emerald-800/50 bg-gradient-to-r from-emerald-50 via-teal-50 to-white dark:from-emerald-950/40 dark:via-[#071336] dark:to-[#071336] p-6 shadow-sm">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                            <div className="flex items-start gap-4">
                                <div className="rounded-2xl bg-emerald-600 p-3 text-white shadow-md shadow-emerald-500/20 shrink-0">
                                    <CheckCircle2 className="h-7 w-7" />
                                </div>
                                <div>
                                    <h3 className="text-lg font-extrabold text-[#102B4B] dark:text-white">
                                        Perusahaan Anda Telah Resmi Terverifikasi!
                                    </h3>
                                    <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                                        Akun {company.company_name} telah memenuhi standar legalitas dan aksesibilitas inklusif Prosera. Semua fitur publikasi lowongan dan rekrutmen aktif sepenuhnya.
                                    </p>

                                    <div className="mt-4 flex flex-wrap gap-2.5">
                                        {company.badge_legal_verified && (
                                            <span className="inline-flex items-center gap-1.5 rounded-xl bg-blue-100 dark:bg-blue-900/40 border border-blue-300 dark:border-blue-700/50 px-3 py-1.5 text-xs font-bold text-blue-800 dark:text-blue-300">
                                                <ShieldCheck className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                                                Verified Legal Employer
                                            </span>
                                        )}
                                        {company.badge_accessible_workplace && (
                                            <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-100 dark:bg-emerald-900/40 border border-emerald-300 dark:border-emerald-700/50 px-3 py-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                                                <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                                                Verified Accessible Workplace
                                            </span>
                                        )}
                                        {company.badge_inclusive_remote && (
                                            <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#E0F9FB] dark:bg-cyan-950/50 border border-cyan-300 dark:border-cyan-700/50 px-3 py-1.5 text-xs font-bold text-[#023D87] dark:text-cyan-300">
                                                <Building2 className="h-4 w-4 text-[#008899] dark:text-cyan-400" />
                                                Inclusive Remote Workplace
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>
                            <div className="shrink-0 flex items-center gap-2">
                                <a
                                    href="/company/vacancies/create"
                                    className="inline-flex items-center justify-center rounded-xl bg-[#1769E0] px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[#1254B5] transition"
                                >
                                    Pasang Lowongan Baru
                                </a>
                            </div>
                        </div>
                    </div>
                )}

                {status === 'pending' && (
                    <div className="mb-8 rounded-2xl border border-amber-200 dark:border-amber-800/50 bg-gradient-to-r from-amber-50 via-orange-50/50 to-white dark:from-amber-950/40 dark:via-[#071336] dark:to-[#071336] p-6 shadow-sm">
                        <div className="flex items-start gap-4">
                            <div className="rounded-2xl bg-amber-500 p-3 text-white shadow-md shadow-amber-500/20 shrink-0">
                                <Clock className="h-7 w-7" />
                            </div>
                            <div>
                                <h3 className="text-lg font-extrabold text-[#102B4B] dark:text-white">
                                    Dokumen Sedang Ditinjau Tim Verifikator
                                </h3>
                                <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                                    Pengajuan verifikasi akun perusahaan Anda telah diterima pada{' '}
                                    {verification?.submitted_at
                                        ? new Date(verification.submitted_at).toLocaleDateString('id-ID', {
                                              day: 'numeric',
                                              month: 'long',
                                              year: 'numeric',
                                              hour: '2-digit',
                                              minute: '2-digit',
                                          })
                                        : 'hari ini'}. Estimasi proses review adalah 1x24 jam kerja.
                                </p>
                                <p className="text-xs text-amber-700 dark:text-amber-400 font-semibold mt-2">
                                    Anda tetap dapat melengkapi profil dan menyiapkan draft lowongan kerja selama proses ini berlangsung.
                                </p>
                            </div>
                        </div>
                    </div>
                )}

                {status === 'needs_revision' && (
                    <div className="mb-8 rounded-2xl border-2 border-rose-500 bg-rose-50/80 dark:bg-rose-950/40 p-6 shadow-lg shadow-rose-500/10">
                        <div className="flex items-start gap-4">
                            <div className="rounded-2xl bg-rose-600 p-3 text-white shadow-md shadow-rose-600/30 shrink-0">
                                <ShieldAlert className="h-7 w-7" />
                            </div>
                            <div>
                                <h3 className="text-lg font-extrabold text-rose-900 dark:text-rose-200">
                                    Perlu Perbaikan Dokumen Verifikasi
                                </h3>
                                <p className="text-sm text-rose-800 dark:text-rose-300 mt-1">
                                    Tim verifikator kami menemukan beberapa dokumen yang memerlukan perbaikan sebelum akun dapat disetujui.
                                </p>
                                {verification?.admin_notes && (
                                    <div className="mt-3 rounded-xl border border-rose-200 dark:border-rose-900/50 bg-white dark:bg-[#071336] p-4 text-sm font-medium text-slate-800 dark:text-slate-200 shadow-xs">
                                        <p className="text-xs font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400 mb-1">
                                            Catatan dari Tim Verifikator:
                                        </p>
                                        <p className="whitespace-pre-wrap">{verification.admin_notes}</p>
                                    </div>
                                )}
                                <p className="text-xs text-rose-700 dark:text-rose-400 font-semibold mt-3">
                                    Silakan perbaiki field atau unggah ulang dokumen yang diminta di formulir bawah ini, lalu klik &quot;Kirim Berkas Verifikasi&quot;.
                                </p>
                            </div>
                        </div>
                    </div>
                )}

                {/* Step Indicator Wizard (Indikator Kuning jika belum lengkap & Hijau Ceklis jika selesai) */}
                <div className="mb-8 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#071336] p-4 shadow-sm">
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
                        {stepsConfig.map((step) => {
                            const isActive = currentStep === step.num;
                            const isDone = step.isComplete;
                            const isIncomplete = !isDone && !isActive;

                            return (
                                <button
                                    key={step.num}
                                    type="button"
                                    onClick={() => setCurrentStep(step.num)}
                                    className={`flex items-center gap-3 rounded-xl p-3 text-left transition cursor-pointer border ${
                                        isActive
                                            ? 'bg-blue-50 dark:bg-blue-950/50 border-blue-300 dark:border-blue-700 shadow-xs'
                                            : isDone
                                            ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/40 hover:bg-emerald-50 dark:hover:bg-emerald-950/30'
                                            : 'bg-amber-50/60 dark:bg-amber-950/20 border-amber-300/80 dark:border-amber-700/60 hover:bg-amber-100/40'
                                    }`}
                                >
                                    <div
                                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-black shadow-xs ${
                                            isActive
                                                ? 'bg-[#1769E0] text-white'
                                                : isDone
                                                ? 'bg-emerald-600 text-white'
                                                : 'bg-amber-500 text-white'
                                        }`}
                                    >
                                        {isDone ? (
                                            <Check className="h-4 w-4 stroke-[3]" />
                                        ) : isIncomplete ? (
                                            <AlertTriangle className="h-4 w-4" />
                                        ) : (
                                            step.num
                                        )}
                                    </div>
                                    <div className="min-w-0">
                                        <p
                                            className={`text-xs font-bold truncate ${
                                                isActive
                                                    ? 'text-[#1769E0] dark:text-[#38BDF8]'
                                                    : isDone
                                                    ? 'text-emerald-800 dark:text-emerald-300'
                                                    : 'text-amber-800 dark:text-amber-300'
                                            }`}
                                        >
                                            {step.title}
                                        </p>
                                        <p
                                            className={`inline-flex items-center gap-1 text-[11px] font-semibold truncate ${
                                                isActive
                                                    ? 'text-blue-600 dark:text-blue-400'
                                                    : isDone
                                                    ? 'text-emerald-600 dark:text-emerald-400'
                                                    : 'text-amber-700 dark:text-amber-400'
                                            }`}
                                        >
                                            {isDone ? (
                                                <>
                                                    <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
                                                    <span>Lengkap</span>
                                                </>
                                            ) : isActive ? (
                                                <span>Sedang Diisi</span>
                                            ) : (
                                                <>
                                                    <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
                                                    <span>Belum Lengkap</span>
                                                </>
                                            )}
                                        </p>
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Notifications & Flash Messages */}
                {successMessage && (
                    <div className="mb-6 rounded-xl border border-emerald-200 dark:border-emerald-800/50 bg-emerald-50 dark:bg-emerald-950/40 p-4 text-sm text-emerald-800 dark:text-emerald-300 flex items-center justify-between gap-3 shadow-xs">
                        <div className="flex items-center gap-3">
                            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                            <span className="font-semibold">{successMessage}</span>
                        </div>
                        <button
                            type="button"
                            onClick={() => setSuccessMessage(null)}
                            className="text-emerald-600 hover:text-emerald-800 dark:text-emerald-400 p-1 rounded-lg"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </div>
                )}

                {errorMessage && (
                    <div className="mb-6 rounded-xl border border-rose-200 dark:border-rose-900/50 bg-rose-50 dark:bg-rose-950/40 p-4 text-sm text-rose-700 dark:text-rose-300 flex items-center justify-between gap-3 shadow-xs">
                        <div className="flex items-center gap-3">
                            <AlertCircle className="h-5 w-5 shrink-0 text-rose-600" />
                            <span className="font-semibold">{errorMessage}</span>
                        </div>
                        <button
                            type="button"
                            onClick={() => setErrorMessage(null)}
                            className="text-rose-600 hover:text-rose-800 dark:text-rose-400 p-1 rounded-lg"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </div>
                )}

                {/* Main Step Form */}
                <div className="space-y-6">
                    {/* ================= STEP 1: PROFIL PERUSAHAAN ================= */}
                    {currentStep === 1 && (
                        <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#071336] p-6 shadow-sm space-y-6">
                            <div className="border-b border-slate-100 dark:border-white/10 pb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                                <div>
                                    <h2 className="text-lg font-extrabold text-[#102B4B] dark:text-white flex items-center gap-2">
                                        <Building2 className="h-5 w-5 text-[#1769E0]" />
                                        1. Informasi & Profil Perusahaan
                                    </h2>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                        Lengkapi identitas profil dasar perusahaan Anda agar pelamar kerja mengenal profil dan visi organisasi Anda.
                                    </p>
                                </div>
                                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-400 bg-slate-100 dark:bg-white/5 px-3 py-1 rounded-full">
                                    Langkah 1 dari 5
                                </span>
                            </div>

                            {/* Logo Upload Section */}
                            <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-slate-50/50 dark:bg-[#050E2E] p-4 flex flex-col sm:flex-row items-center gap-5">
                                <div className="relative group shrink-0">
                                    <div className="h-20 w-20 rounded-2xl overflow-hidden border-2 border-slate-200 dark:border-white/10 bg-white dark:bg-[#071336] flex items-center justify-center shadow-xs">
                                        {logoPreview ? (
                                            <img
                                                src={logoPreview}
                                                alt="Logo Perusahaan"
                                                className="h-full w-full object-cover"
                                            />
                                        ) : (
                                            <div className="flex flex-col items-center justify-center text-slate-400">
                                                <Building className="h-8 w-8 text-slate-300 dark:text-slate-600" />
                                                <span className="text-[10px] font-bold mt-1">No Logo</span>
                                            </div>
                                        )}
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => logoInputRef.current?.click()}
                                        className="absolute -bottom-1.5 -right-1.5 rounded-full bg-[#1769E0] p-1.5 text-white shadow-md hover:bg-[#1254B5] transition cursor-pointer"
                                        title="Ubah Logo"
                                    >
                                        <Camera className="h-3.5 w-3.5" />
                                    </button>
                                </div>
                                <div className="space-y-1 text-center sm:text-left">
                                    <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                                        Logo Perusahaan
                                    </p>
                                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                        Format PNG, JPG, atau WEBP. Maksimal ukuran file 2 MB. Logo akan tampil di profil dan kartu lowongan.
                                    </p>
                                    <div className="pt-1 flex items-center justify-center sm:justify-start gap-2">
                                        <input
                                            ref={logoInputRef}
                                            type="file"
                                            accept="image/*"
                                            onChange={handleLogoChange}
                                            className="hidden"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => logoInputRef.current?.click()}
                                            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#071336] px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5 transition cursor-pointer"
                                        >
                                            <Upload className="h-3.5 w-3.5" />
                                            Unggah Logo
                                        </button>
                                        {logoPreview && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setLogoFile(null);
                                                    setLogoPreview(null);
                                                }}
                                                className="text-xs text-rose-600 hover:underline px-2 py-1"
                                            >
                                                Hapus
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Grid Fields */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                <div className="space-y-1.5">
                                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                                        Nama Perusahaan <span className="text-rose-500">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        value={companyName}
                                        onChange={(e) => setCompanyName(e.target.value)}
                                        placeholder="Contoh: PT Inklusif Teknologi Nusantara"
                                        className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#050E2E] px-3.5 py-2.5 text-sm dark:text-white focus:border-[#1769E0] focus:ring-1 focus:ring-[#1769E0]"
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                                        Bidang Industri <span className="text-rose-500">*</span>
                                    </label>
                                    <select
                                        value={industry}
                                        onChange={(e) => setIndustry(e.target.value)}
                                        className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#050E2E] px-3.5 py-2.5 text-sm dark:text-white focus:border-[#1769E0] focus:ring-1 focus:ring-[#1769E0]"
                                    >
                                        {industryOptions.map((opt) => (
                                            <option key={opt} value={opt}>
                                                {opt}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="space-y-1.5">
                                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                                        Bentuk Badan Usaha <span className="text-rose-500">*</span>
                                    </label>
                                    <select
                                        value={companyType}
                                        onChange={(e) => handleCompanyTypeChange(e.target.value)}
                                        className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#050E2E] px-3.5 py-2.5 text-sm dark:text-white focus:border-[#1769E0] focus:ring-1 focus:ring-[#1769E0]"
                                    >
                                        {companyTypeOptions.map((opt) => (
                                            <option key={opt} value={opt}>
                                                {opt}
                                            </option>
                                        ))}
                                    </select>
                                    <p className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                                        <Info className="h-3 w-3 shrink-0 text-slate-400" aria-hidden="true" />
                                        <span>
                                            {isCorporate
                                                ? 'Berbadan hukum resmi (otomatis terkunci ke verifikasi NIB/NPWP Badan di Langkah 2).'
                                                : companyType === 'UMKM / Usaha Perorangan'
                                                ? 'Usaha perorangan (otomatis diarahkan ke verifikasi UMKM di Langkah 2).'
                                                : 'Dapat memilih jalur badan usaha atau UMKM di Langkah 2.'}
                                        </span>
                                    </p>
                                </div>

                                <div className="space-y-1.5">
                                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                                        Ukuran Perusahaan
                                    </label>
                                    <select
                                        value={companySize}
                                        onChange={(e) => setCompanySize(e.target.value)}
                                        className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#050E2E] px-3.5 py-2.5 text-sm dark:text-white focus:border-[#1769E0] focus:ring-1 focus:ring-[#1769E0]"
                                    >
                                        {companySizeOptions.map((opt) => (
                                            <option key={opt} value={opt}>
                                                {opt}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="space-y-1.5 md:col-span-2">
                                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                                        Website Resmi Perusahaan
                                    </label>
                                    <div className="relative">
                                        <Globe className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                                        <input
                                            type="url"
                                            value={website}
                                            onChange={(e) => setWebsite(e.target.value)}
                                            placeholder="https://www.perusahaan.co.id"
                                            className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#050E2E] pl-10 pr-3.5 py-2.5 text-sm dark:text-white focus:border-[#1769E0] focus:ring-1 focus:ring-[#1769E0]"
                                        />
                                    </div>
                                </div>

                                <div className="space-y-1.5 md:col-span-2">
                                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                                        Alamat Lengkap Kantor <span className="text-rose-500">*</span>
                                    </label>
                                    <textarea
                                        rows={2}
                                        value={address}
                                        onChange={(e) => setAddress(e.target.value)}
                                        placeholder="Gedung / Jalan, Lantai, Nomor, Kelurahan, Kecamatan, Kota / Kabupaten, Provinsi"
                                        className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#050E2E] px-3.5 py-2.5 text-sm dark:text-white focus:border-[#1769E0] focus:ring-1 focus:ring-[#1769E0]"
                                    />
                                </div>

                                <div className="space-y-1.5 md:col-span-2">
                                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                                        Deskripsi & Profil Singkat Perusahaan
                                    </label>
                                    <textarea
                                        rows={3}
                                        value={description}
                                        onChange={(e) => setDescription(e.target.value)}
                                        placeholder="Ceritakan tentang sejarah, visi misi inklusif, atau budaya kerja perusahaan Anda..."
                                        className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#050E2E] px-3.5 py-2.5 text-sm dark:text-white focus:border-[#1769E0] focus:ring-1 focus:ring-[#1769E0]"
                                    />
                                </div>
                            </div>

                            {/* Step Footer Actions */}
                            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-100 dark:border-white/10">
                                <button
                                    type="button"
                                    onClick={() => handleSave('draft')}
                                    disabled={isSubmitting}
                                    className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 px-4 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5 transition cursor-pointer disabled:opacity-50"
                                >
                                    <Bookmark className="h-4 w-4 text-[#1769E0]" />
                                    <span>Simpan Draft</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setCurrentStep(2)}
                                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#1769E0] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#1254B5] transition cursor-pointer"
                                >
                                    <span>Lanjut ke Langkah 2: Legalitas</span>
                                    <ChevronRight className="h-4 w-4" />
                                </button>
                            </div>
                        </div>
                    )}

                    {/* ================= STEP 2: LEGALITAS USAHA ================= */}
                    {currentStep === 2 && (
                        <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#071336] p-6 shadow-sm space-y-6">
                            <div className="border-b border-slate-100 dark:border-white/10 pb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                                <div>
                                    <h2 className="text-lg font-extrabold text-[#102B4B] dark:text-white flex items-center gap-2">
                                        <Building2 className="h-5 w-5 text-[#1769E0]" />
                                        2. Dokumen Legalitas Usaha
                                    </h2>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                        Pilih jenis entitas usaha Anda untuk menyesuaikan jenis dokumen yang diperlukan.
                                    </p>
                                </div>
                                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-400 bg-slate-100 dark:bg-white/5 px-3 py-1 rounded-full">
                                    Langkah 2 dari 5
                                </span>
                            </div>

                            {/* Anti-Bohong / Sinkronisasi Notice jika memilih PT/CV/BUMN/Yayasan */}
                            {isCorporate && (
                                <div className="rounded-xl border border-amber-200 dark:border-amber-800/40 bg-amber-50/80 dark:bg-amber-950/30 p-4 text-xs text-amber-900 dark:text-amber-200 space-y-1.5 shadow-xs">
                                    <p className="font-extrabold flex items-center gap-2 text-amber-950 dark:text-amber-100 text-sm">
                                        <ShieldCheck className="h-4 w-4 text-amber-600 shrink-0" />
                                        Sinkronisasi Bentuk Usaha Resmi ({companyType}):
                                    </p>
                                    <p className="leading-relaxed">
                                        Karena di <strong>Langkah 1: Profil Perusahaan</strong> Anda memilih <strong>{companyType}</strong>, maka sistem secara otomatis mengunci jalur verifikasi ke <strong>Badan Usaha Resmi</strong>. Perusahaan berbadan hukum wajib melampirkan NIB OSS dan NPWP Badan Usaha asli untuk mencegah pemalsuan identitas atau penyalahgunaan izin usaha.
                                    </p>
                                    <p className="text-[11px] text-amber-700 dark:text-amber-400 pt-1">
                                        Jika usaha Anda adalah usaha perorangan / UMKM tanpa badan hukum PT/CV, silakan sesuaikan bentuk usaha di{' '}
                                        <button
                                            type="button"
                                            onClick={() => setCurrentStep(1)}
                                            className="font-bold underline text-[#1769E0] hover:text-[#1254B5]"
                                        >
                                            Langkah 1: Profil Perusahaan
                                        </button>{' '}
                                        menjadi &quot;UMKM / Usaha Perorangan&quot;.
                                    </p>
                                </div>
                            )}

                            {/* Jalur Pilihan Usaha */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <label
                                    className={`flex items-start gap-3 rounded-xl border-2 p-4 cursor-pointer transition ${
                                        businessType === 'badan_usaha'
                                            ? 'border-[#1769E0] bg-blue-50/50 dark:bg-blue-950/20'
                                            : 'border-slate-200 dark:border-white/10 hover:border-slate-300'
                                    }`}
                                >
                                    <input
                                        type="radio"
                                        name="business_type"
                                        value="badan_usaha"
                                        checked={businessType === 'badan_usaha'}
                                        onChange={() => setBusinessType('badan_usaha')}
                                        className="mt-1 h-4 w-4 text-[#1769E0] focus:ring-[#1769E0]"
                                    />
                                    <div>
                                        <p className="font-extrabold text-sm text-[#102B4B] dark:text-white flex items-center gap-1.5">
                                            <Building2 className="h-4 w-4 text-[#1769E0]" />
                                            Badan Usaha Resmi
                                        </p>
                                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                            PT, CV, Yayasan, Koperasi, atau BUMN dengan NIB dari OSS dan NPWP Perusahaan.
                                        </p>
                                    </div>
                                </label>

                                <label
                                    className={`flex items-start gap-3 rounded-xl border-2 p-4 transition ${
                                        isCorporate
                                            ? 'opacity-50 cursor-not-allowed bg-slate-100 dark:bg-white/5 border-slate-200'
                                            : businessType === 'umkm'
                                            ? 'border-[#1769E0] bg-blue-50/50 dark:bg-blue-950/20 cursor-pointer'
                                            : 'border-slate-200 dark:border-white/10 hover:border-slate-300 cursor-pointer'
                                    }`}
                                >
                                    <input
                                        type="radio"
                                        name="business_type"
                                        value="umkm"
                                        disabled={isCorporate}
                                        checked={businessType === 'umkm'}
                                        onChange={() => {
                                            if (!isCorporate) setBusinessType('umkm');
                                        }}
                                        className="mt-1 h-4 w-4 text-[#1769E0] focus:ring-[#1769E0]"
                                    />
                                    <div>
                                        <p className="font-extrabold text-sm text-[#102B4B] dark:text-white flex items-center gap-1.5">
                                            <Store className="h-4 w-4 text-emerald-600" />
                                            Jalur Alternatif: UMKM / Usaha Perorangan
                                            {isCorporate && <Lock className="h-3 w-3 text-slate-400" />}
                                        </p>
                                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                            {isCorporate
                                                ? 'Terkunci karena bentuk usaha di profil adalah PT/CV/BUMN/Yayasan.'
                                                : 'Untuk usaha skala mikro/kecil dengan KTP & NPWP pemilik serta foto tempat usaha.'}
                                        </p>
                                    </div>
                                </label>
                            </div>

                            {/* Form Badan Usaha */}
                            {businessType === 'badan_usaha' && (
                                <div className="space-y-5 pt-2">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                        {/* NIB */}
                                        <div className="space-y-2">
                                            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                                                Nomor Induk Berusaha (NIB) <span className="text-rose-500">*</span>
                                            </label>
                                            <input
                                                type="text"
                                                value={nibNumber}
                                                onChange={(e) => setNibNumber(e.target.value)}
                                                placeholder="Contoh: 1234567890123"
                                                className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#050E2E] px-3.5 py-2.5 text-sm dark:text-white"
                                            />
                                            <div className="mt-2">
                                                <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                                                    Unggah Dokumen NIB Asli dari OSS (Format PDF, Maks. 5 MB dengan QR Code)
                                                </p>
                                                <input
                                                    type="file"
                                                    accept=".pdf"
                                                    onChange={(e) => setNibFile(e.target.files?.[0] || null)}
                                                    className="w-full text-xs text-slate-500 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 dark:file:bg-blue-950/50 dark:file:text-blue-300"
                                                />
                                                {documentUrls.nib_file_path && !nibFile && (
                                                    <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 flex items-center gap-1 font-semibold">
                                                        <FileCheck className="h-3.5 w-3.5" /> File NIB sebelumnya tersimpan.
                                                        <a href={documentUrls.nib_file_path} target="_blank" rel="noreferrer" className="underline ml-1">Lihat Dokumen</a>
                                                    </p>
                                                )}
                                            </div>
                                        </div>

                                        {/* NPWP Badan Usaha */}
                                        <div className="space-y-2">
                                            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                                                NPWP Badan Usaha (16 Digit) <span className="text-rose-500">*</span>
                                            </label>
                                            <input
                                                type="text"
                                                value={npwpNumber}
                                                onChange={(e) => setNpwpNumber(e.target.value)}
                                                placeholder="Contoh: 0123456789012345"
                                                className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#050E2E] px-3.5 py-2.5 text-sm dark:text-white"
                                            />
                                            <div className="mt-2">
                                                <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                                                    Unggah Kartu/SKT NPWP (Format PDF, JPG, atau PNG, Maks. 5 MB)
                                                </p>
                                                <input
                                                    type="file"
                                                    accept=".pdf,.jpg,.jpeg,.png"
                                                    onChange={(e) => setNpwpFile(e.target.files?.[0] || null)}
                                                    className="w-full text-xs text-slate-500 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 dark:file:bg-blue-950/50 dark:file:text-blue-300"
                                                />
                                                {documentUrls.npwp_file_path && !npwpFile && (
                                                    <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 flex items-center gap-1 font-semibold">
                                                        <FileCheck className="h-3.5 w-3.5" /> File NPWP sebelumnya tersimpan.
                                                        <a href={documentUrls.npwp_file_path} target="_blank" rel="noreferrer" className="underline ml-1">Lihat Dokumen</a>
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Akta & Izin Khusus */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-3 border-t border-slate-100 dark:border-white/10">
                                        <div className="space-y-1.5">
                                            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                                                Akta Pendirian & SK AHU Kemenkumham <span className="text-slate-400 font-normal">(Opsional)</span>
                                            </label>
                                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                                Format PDF (Maks. 10 MB). Diperlukan untuk verifikasi tingkat lanjut / instansi resmi.
                                            </p>
                                            <input
                                                type="file"
                                                accept=".pdf"
                                                onChange={(e) => setAktaFile(e.target.files?.[0] || null)}
                                                className="w-full text-xs text-slate-500 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-slate-100 file:text-slate-700 hover:file:bg-slate-200 dark:file:bg-white/10 dark:file:text-slate-300"
                                            />
                                            {documentUrls.akta_file_path && !aktaFile && (
                                                <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 flex items-center gap-1 font-semibold">
                                                    <FileCheck className="h-3.5 w-3.5" /> File Akta sebelumnya tersimpan.
                                                    <a href={documentUrls.akta_file_path} target="_blank" rel="noreferrer" className="underline ml-1">Lihat Dokumen</a>
                                                </p>
                                            )}
                                        </div>

                                        <div className="space-y-1.5">
                                            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                                                Izin Khusus / LPTKS Disnaker <span className="text-slate-400 font-normal">(Opsional jika agensi/outsourcing)</span>
                                            </label>
                                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                                Wajib bagi agensi penyalur tenaga kerja resmi agar terhindar dari indikasi pungli.
                                            </p>
                                            <input
                                                type="file"
                                                accept=".pdf"
                                                onChange={(e) => setOperationalLicenseFile(e.target.files?.[0] || null)}
                                                className="w-full text-xs text-slate-500 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-slate-100 file:text-slate-700 hover:file:bg-slate-200 dark:file:bg-white/10 dark:file:text-slate-300"
                                            />
                                            {documentUrls.operational_license_file_path && !operationalLicenseFile && (
                                                <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 flex items-center gap-1 font-semibold">
                                                    <FileCheck className="h-3.5 w-3.5" /> File Izin sebelumnya tersimpan.
                                                    <a href={documentUrls.operational_license_file_path} target="_blank" rel="noreferrer" className="underline ml-1">Lihat Dokumen</a>
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Form UMKM */}
                            {businessType === 'umkm' && (
                                <div className="space-y-5 pt-2">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                        <div className="space-y-2">
                                            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                                                KTP Pemilik Usaha <span className="text-rose-500">*</span>
                                            </label>
                                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                                Foto KTP jelas dan tidak terpotong (JPG, PNG, atau PDF Maks. 5 MB)
                                            </p>
                                            <input
                                                type="file"
                                                accept=".pdf,.jpg,.jpeg,.png"
                                                onChange={(e) => setOwnerKtpFile(e.target.files?.[0] || null)}
                                                className="w-full text-xs text-slate-500 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 dark:file:bg-blue-950/50 dark:file:text-blue-300"
                                            />
                                            {documentUrls.owner_ktp_file_path && !ownerKtpFile && (
                                                <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 flex items-center gap-1 font-semibold">
                                                    <FileCheck className="h-3.5 w-3.5" /> KTP Pemilik sebelumnya tersimpan.
                                                    <a href={documentUrls.owner_ktp_file_path} target="_blank" rel="noreferrer" className="underline ml-1">Lihat Dokumen</a>
                                                </p>
                                            )}
                                        </div>

                                        <div className="space-y-2">
                                            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                                                NPWP Pemilik Usaha <span className="text-rose-500">*</span>
                                            </label>
                                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                                Kartu atau bukti NPWP Pemilik (JPG, PNG, atau PDF Maks. 5 MB)
                                            </p>
                                            <input
                                                type="file"
                                                accept=".pdf,.jpg,.jpeg,.png"
                                                onChange={(e) => setOwnerNpwpFile(e.target.files?.[0] || null)}
                                                className="w-full text-xs text-slate-500 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 dark:file:bg-blue-950/50 dark:file:text-blue-300"
                                            />
                                            {documentUrls.owner_npwp_file_path && !ownerNpwpFile && (
                                                <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 flex items-center gap-1 font-semibold">
                                                    <FileCheck className="h-3.5 w-3.5" /> NPWP Pemilik sebelumnya tersimpan.
                                                    <a href={documentUrls.owner_npwp_file_path} target="_blank" rel="noreferrer" className="underline ml-1">Lihat Dokumen</a>
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    {/* Foto Tempat Usaha & Lokasi */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-3 border-t border-slate-100 dark:border-white/10">
                                        <div className="space-y-2">
                                            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                                                Foto Tampak Depan Usaha <span className="text-rose-500">*</span>
                                            </label>
                                            <input
                                                type="file"
                                                accept=".jpg,.jpeg,.png"
                                                onChange={(e) => setBusinessPhoto1(e.target.files?.[0] || null)}
                                                className="w-full text-xs text-slate-500 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 dark:file:bg-blue-950/50 dark:file:text-blue-300"
                                            />
                                            {documentUrls.business_photo_1_path && !businessPhoto1 && (
                                                <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 flex items-center gap-1 font-semibold">
                                                    <FileCheck className="h-3.5 w-3.5" /> Foto tampak depan tersimpan.
                                                    <a href={documentUrls.business_photo_1_path} target="_blank" rel="noreferrer" className="underline ml-1">Lihat Foto</a>
                                                </p>
                                            )}
                                        </div>

                                        <div className="space-y-2">
                                            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                                                Foto Aktivitas Tempat Usaha <span className="text-rose-500">*</span>
                                            </label>
                                            <input
                                                type="file"
                                                accept=".jpg,.jpeg,.png"
                                                onChange={(e) => setBusinessPhoto2(e.target.files?.[0] || null)}
                                                className="w-full text-xs text-slate-500 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 dark:file:bg-blue-950/50 dark:file:text-blue-300"
                                            />
                                            {documentUrls.business_photo_2_path && !businessPhoto2 && (
                                                <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 flex items-center gap-1 font-semibold">
                                                    <FileCheck className="h-3.5 w-3.5" /> Foto aktivitas tersimpan.
                                                    <a href={documentUrls.business_photo_2_path} target="_blank" rel="noreferrer" className="underline ml-1">Lihat Foto</a>
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                                            Tautan Google Maps / Media Sosial Aktif <span className="text-rose-500">*</span>
                                        </label>
                                        <input
                                            type="url"
                                            value={businessLocationUrl}
                                            onChange={(e) => setBusinessLocationUrl(e.target.value)}
                                            placeholder="https://maps.google.com/... atau https://instagram.com/..."
                                            className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#050E2E] px-3.5 py-2.5 text-sm dark:text-white"
                                        />
                                    </div>
                                </div>
                            )}

                            {/* Step Footer Actions */}
                            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-100 dark:border-white/10">
                                <button
                                    type="button"
                                    onClick={() => setCurrentStep(1)}
                                    className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 px-4 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5 transition cursor-pointer"
                                >
                                    <ChevronLeft className="h-4 w-4" />
                                    <span>Kembali ke Profil</span>
                                </button>
                                <div className="w-full sm:w-auto flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => handleSave('draft')}
                                        disabled={isSubmitting}
                                        className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 px-4 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5 transition cursor-pointer disabled:opacity-50"
                                    >
                                        <Bookmark className="h-4 w-4 text-[#1769E0]" />
                                        <span>Simpan Draft</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setCurrentStep(3)}
                                        className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-xl bg-[#1769E0] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#1254B5] transition cursor-pointer"
                                    >
                                        <span>Lanjut ke PIC</span>
                                        <ChevronRight className="h-4 w-4" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* ================= STEP 3: VERIFIKASI PIC ================= */}
                    {currentStep === 3 && (
                        <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#071336] p-6 shadow-sm space-y-6">
                            <div className="border-b border-slate-100 dark:border-white/10 pb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                                <div>
                                    <h2 className="text-lg font-extrabold text-[#102B4B] dark:text-white flex items-center gap-2">
                                        <UserCheck className="h-5 w-5 text-[#1769E0]" />
                                        3. Dokumen Verifikasi PIC / HRD Pendaftar
                                    </h2>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                        Memastikan akun dikelola oleh perwakilan resmi perusahaan demi keamanan dan pencegahan penipuan lowongan kerja.
                                    </p>
                                </div>
                                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-400 bg-slate-100 dark:bg-white/5 px-3 py-1 rounded-full">
                                    Langkah 3 dari 5
                                </span>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                <div className="space-y-1.5">
                                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                                        Nama Lengkap PIC / HRD <span className="text-rose-500">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        value={picName}
                                        onChange={(e) => setPicName(e.target.value)}
                                        placeholder="Nama sesuai KTP"
                                        className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#050E2E] px-3.5 py-2.5 text-sm dark:text-white"
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                                        Jabatan / Posisi di Perusahaan <span className="text-rose-500">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        value={picPosition}
                                        onChange={(e) => setPicPosition(e.target.value)}
                                        placeholder="Contoh: HR Manager / Recruiter / Owner"
                                        className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#050E2E] px-3.5 py-2.5 text-sm dark:text-white"
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                                        Email Kerja PIC <span className="text-rose-500">*</span>
                                    </label>
                                    <input
                                        type="email"
                                        value={picEmail}
                                        onChange={(e) => setPicEmail(e.target.value)}
                                        placeholder="hrd@perusahaan.co.id"
                                        className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#050E2E] px-3.5 py-2.5 text-sm dark:text-white"
                                    />
                                    {emailIsPublic && (
                                        <div className="mt-2 rounded-xl border border-amber-200 dark:border-amber-800/40 bg-amber-50/70 dark:bg-amber-950/30 p-3 text-xs text-amber-800 dark:text-amber-300">
                                            <p className="font-bold flex items-center gap-1.5">
                                                <Info className="h-4 w-4 shrink-0 text-amber-600" />
                                                Email Publik Terdeteksi (@{picEmail.split('@')[1] || 'domain'})
                                            </p>
                                            <p className="mt-0.5 text-[11px]">
                                                Karena Anda menggunakan email publik (bukan domain resmi perusahaan), <strong>Surat Penunjukan / Kuasa Admin</strong> wajib diunggah di bawah.
                                            </p>
                                        </div>
                                    )}
                                </div>

                                <div className="space-y-1.5">
                                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                                        Nomor Telepon / WhatsApp PIC <span className="text-rose-500">*</span>
                                    </label>
                                    <input
                                        type="tel"
                                        value={picPhone}
                                        onChange={(e) => setPicPhone(e.target.value)}
                                        placeholder="081234567890"
                                        className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#050E2E] px-3.5 py-2.5 text-sm dark:text-white"
                                    />
                                </div>
                            </div>

                            {/* Dokumen PIC */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-4 border-t border-slate-100 dark:border-white/10">
                                <div className="space-y-2">
                                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                                        KTP atau ID Card Karyawan PIC <span className="text-rose-500">*</span>
                                    </label>
                                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                        Foto KTP atau Kartu Tanda Pengenal Perusahaan (JPG, PNG, atau PDF Maks. 5 MB)
                                    </p>
                                    <input
                                        type="file"
                                        accept=".pdf,.jpg,.jpeg,.png"
                                        onChange={(e) => setPicIdCardFile(e.target.files?.[0] || null)}
                                        className="w-full text-xs text-slate-500 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 dark:file:bg-blue-950/50 dark:file:text-blue-300"
                                    />
                                    {documentUrls.pic_id_card_path && !picIdCardFile && (
                                        <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 flex items-center gap-1 font-semibold">
                                            <FileCheck className="h-3.5 w-3.5" /> Dokumen identitas PIC tersimpan.
                                            <a href={documentUrls.pic_id_card_path} target="_blank" rel="noreferrer" className="underline ml-1">Lihat Dokumen</a>
                                        </p>
                                    )}
                                </div>

                                <div className="space-y-2">
                                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                                        Surat Penunjukan / Kuasa Admin {emailIsPublic ? <span className="text-rose-500">* (Wajib)</span> : <span className="text-slate-400 font-normal">(Opsional jika email resmi korporat)</span>}
                                    </label>
                                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                        Format PDF (Maks. 5 MB), berkop surat resmi, ditandatangani pimpinan/HRD, dan berstempel perusahaan.
                                    </p>
                                    <input
                                        type="file"
                                        accept=".pdf"
                                        onChange={(e) => setPicAuthLetterFile(e.target.files?.[0] || null)}
                                        className="w-full text-xs text-slate-500 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 dark:file:bg-blue-950/50 dark:file:text-blue-300"
                                    />
                                    {documentUrls.pic_auth_letter_path && !picAuthLetterFile && (
                                        <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 flex items-center gap-1 font-semibold">
                                            <FileCheck className="h-3.5 w-3.5" /> Surat kuasa PIC sebelumnya tersimpan.
                                            <a href={documentUrls.pic_auth_letter_path} target="_blank" rel="noreferrer" className="underline ml-1">Lihat Dokumen</a>
                                        </p>
                                    )}
                                </div>
                            </div>

                            {/* Step Footer Actions */}
                            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-100 dark:border-white/10">
                                <button
                                    type="button"
                                    onClick={() => setCurrentStep(2)}
                                    className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 px-4 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5 transition cursor-pointer"
                                >
                                    <ChevronLeft className="h-4 w-4" />
                                    <span>Kembali ke Legalitas</span>
                                </button>
                                <div className="w-full sm:w-auto flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => handleSave('draft')}
                                        disabled={isSubmitting}
                                        className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 px-4 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5 transition cursor-pointer disabled:opacity-50"
                                    >
                                        <Bookmark className="h-4 w-4 text-[#1769E0]" />
                                        <span>Simpan Draft</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setCurrentStep(4)}
                                        className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-xl bg-[#1769E0] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#1254B5] transition cursor-pointer"
                                    >
                                        <span>Lanjut ke Fasilitas</span>
                                        <ChevronRight className="h-4 w-4" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* ================= STEP 4: FASILITAS AKSESIBILITAS ================= */}
                    {currentStep === 4 && (
                        <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#071336] p-6 shadow-sm space-y-6">
                            <div className="border-b border-slate-100 dark:border-white/10 pb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                                <div>
                                    <h2 className="text-lg font-extrabold text-[#102B4B] dark:text-white flex items-center gap-2">
                                        <ShieldCheck className="h-5 w-5 text-emerald-600" />
                                        4. Bukti & Foto Fasilitas Aksesibilitas Penyandang Disabilitas
                                    </h2>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                        Centang fasilitas yang tersedia di tempat kerja Anda dan lampirkan langsung foto buktinya di setiap kartu di bawah. Data dan foto akan tersimpan otomatis saat Anda menyimpan draft.
                                    </p>
                                </div>
                                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-400 bg-slate-100 dark:bg-white/5 px-3 py-1 rounded-full">
                                    Langkah 4 dari 5
                                </span>
                            </div>

                            {/* Kategori A: Mobilitas */}
                            <div className="space-y-3">
                                <h3 className="text-sm font-extrabold text-[#102B4B] dark:text-white flex items-center gap-2">
                                    <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-900/50 text-blue-700 text-xs font-bold">A</span>
                                    Aksesibilitas Mobilitas (Disabilitas Daksa & Pengguna Kursi Roda)
                                </h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {ALL_FACILITIES.filter(f => f.category === 'mobility').map((f) => {
                                        const isChecked = !!facilities[f.key];
                                        const proofItem = facilityProofList.find(p => p.facility_key === f.key);
                                        return (
                                            <div
                                                key={f.key}
                                                className={`rounded-2xl border-2 transition p-4 space-y-3.5 ${
                                                    isChecked
                                                        ? 'border-[#1769E0] bg-blue-50/25 dark:bg-blue-950/20 shadow-xs'
                                                        : 'border-slate-200 dark:border-white/10 hover:border-slate-300 bg-white dark:bg-[#071336]'
                                                }`}
                                            >
                                                {/* Header Checkbox */}
                                                <label className="flex items-start gap-3 cursor-pointer">
                                                    <input
                                                        type="checkbox"
                                                        checked={isChecked}
                                                        onChange={() => toggleFacility(f.key, f.name, f.category)}
                                                        className="mt-1 h-4 w-4 rounded text-[#1769E0] focus:ring-[#1769E0]"
                                                    />
                                                    <div className="flex-1">
                                                        <div className="flex items-center justify-between gap-2">
                                                            <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                                                                {f.name}
                                                            </p>
                                                            {isChecked && (
                                                                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#1769E0] dark:text-[#38BDF8] bg-blue-100 dark:bg-blue-900/40 px-2 py-0.5 rounded-md shrink-0">
                                                                    Aktif
                                                                </span>
                                                            )}
                                                        </div>
                                                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                                            {f.desc}
                                                        </p>
                                                    </div>
                                                </label>

                                                {/* In-Card Upload & Preview */}
                                                {isChecked && (
                                                    <div className="pt-3 border-t border-blue-100 dark:border-blue-900/40 space-y-3">
                                                        {proofItem?.photo_url ? (
                                                            <div className="flex items-center gap-3 bg-white dark:bg-[#050E2E] p-2.5 rounded-xl border border-slate-200 dark:border-white/10">
                                                                <img
                                                                    src={proofItem.photo_url}
                                                                    alt={f.name}
                                                                    className="h-14 w-20 rounded-lg object-cover border border-slate-200 dark:border-white/10 shrink-0"
                                                                />
                                                                <div className="flex-1 min-w-0">
                                                                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                                                                        <CheckCircle2 className="h-3.5 w-3.5" />
                                                                        <span>{proofItem.file ? 'Foto Baru Dipilih' : 'Foto Tersimpan di Draft'}</span>
                                                                    </div>
                                                                    <div className="mt-1 flex items-center gap-2">
                                                                        <label className="text-[11px] font-bold text-[#1769E0] hover:underline cursor-pointer">
                                                                            Ganti Foto
                                                                            <input
                                                                                type="file"
                                                                                accept=".jpg,.jpeg,.png"
                                                                                onChange={(e) => handleFacilityFileChange(f.key, e.target.files?.[0] || null)}
                                                                                className="hidden"
                                                                            />
                                                                        </label>
                                                                        <a
                                                                            href={proofItem.photo_url}
                                                                            target="_blank"
                                                                            rel="noreferrer"
                                                                            className="text-[11px] text-slate-500 hover:text-slate-700 dark:text-slate-400 underline"
                                                                        >
                                                                            Lihat Foto
                                                                        </a>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        ) : (
                                                            <div className="space-y-1">
                                                                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300">
                                                                    Lampirkan Foto Bukti <span className="text-rose-500">*</span>
                                                                </label>
                                                                <input
                                                                    type="file"
                                                                    accept=".jpg,.jpeg,.png"
                                                                    onChange={(e) => handleFacilityFileChange(f.key, e.target.files?.[0] || null)}
                                                                    className="w-full text-xs text-slate-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-[11px] file:font-bold file:bg-blue-100 file:text-blue-800 hover:file:bg-blue-200 dark:file:bg-blue-950/60 dark:file:text-blue-300"
                                                                />
                                                                <p className="text-[10px] text-slate-400">Format JPG atau PNG, Maks. 5 MB.</p>
                                                            </div>
                                                        )}

                                                        <div className="space-y-1">
                                                            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                                                                Keterangan Singkat Fasilitas
                                                            </label>
                                                            <input
                                                                type="text"
                                                                value={proofItem?.caption || ''}
                                                                onChange={(e) => handleFacilityCaptionChange(f.key, e.target.value)}
                                                                placeholder="Contoh: Ramp pintu lobi utama..."
                                                                className="w-full rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#050E2E] px-3 py-1.5 text-xs dark:text-white"
                                                            />
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Kategori B: Sensorik */}
                            <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-white/10">
                                <h3 className="text-sm font-extrabold text-[#102B4B] dark:text-white flex items-center gap-2">
                                    <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 text-xs font-bold">B</span>
                                    Aksesibilitas Sensorik (Tunanetra & Tunarungu/Tuli)
                                </h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {ALL_FACILITIES.filter(f => f.category === 'sensory').map((f) => {
                                        const isChecked = !!facilities[f.key];
                                        const proofItem = facilityProofList.find(p => p.facility_key === f.key);
                                        return (
                                            <div
                                                key={f.key}
                                                className={`rounded-2xl border-2 transition p-4 space-y-3.5 ${
                                                    isChecked
                                                        ? 'border-emerald-500 bg-emerald-50/25 dark:bg-emerald-950/20 shadow-xs'
                                                        : 'border-slate-200 dark:border-white/10 hover:border-slate-300 bg-white dark:bg-[#071336]'
                                                }`}
                                            >
                                                {/* Header Checkbox */}
                                                <label className="flex items-start gap-3 cursor-pointer">
                                                    <input
                                                        type="checkbox"
                                                        checked={isChecked}
                                                        onChange={() => toggleFacility(f.key, f.name, f.category)}
                                                        className="mt-1 h-4 w-4 rounded text-emerald-600 focus:ring-emerald-600"
                                                    />
                                                    <div className="flex-1">
                                                        <div className="flex items-center justify-between gap-2">
                                                            <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                                                                {f.name}
                                                            </p>
                                                            {isChecked && (
                                                                <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-900/40 px-2 py-0.5 rounded-md shrink-0">
                                                                    Aktif
                                                                </span>
                                                            )}
                                                        </div>
                                                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                                            {f.desc}
                                                        </p>
                                                    </div>
                                                </label>

                                                {/* In-Card Upload & Preview */}
                                                {isChecked && (
                                                    <div className="pt-3 border-t border-emerald-100 dark:border-emerald-900/40 space-y-3">
                                                        {proofItem?.photo_url ? (
                                                            <div className="flex items-center gap-3 bg-white dark:bg-[#050E2E] p-2.5 rounded-xl border border-slate-200 dark:border-white/10">
                                                                <img
                                                                    src={proofItem.photo_url}
                                                                    alt={f.name}
                                                                    className="h-14 w-20 rounded-lg object-cover border border-slate-200 dark:border-white/10 shrink-0"
                                                                />
                                                                <div className="flex-1 min-w-0">
                                                                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                                                                        <CheckCircle2 className="h-3.5 w-3.5" />
                                                                        <span>{proofItem.file ? 'Foto Baru Dipilih' : 'Foto Tersimpan di Draft'}</span>
                                                                    </div>
                                                                    <div className="mt-1 flex items-center gap-2">
                                                                        <label className="text-[11px] font-bold text-emerald-600 hover:underline cursor-pointer">
                                                                            Ganti Foto
                                                                            <input
                                                                                type="file"
                                                                                accept=".jpg,.jpeg,.png"
                                                                                onChange={(e) => handleFacilityFileChange(f.key, e.target.files?.[0] || null)}
                                                                                className="hidden"
                                                                            />
                                                                        </label>
                                                                        <a
                                                                            href={proofItem.photo_url}
                                                                            target="_blank"
                                                                            rel="noreferrer"
                                                                            className="text-[11px] text-slate-500 hover:text-slate-700 dark:text-slate-400 underline"
                                                                        >
                                                                            Lihat Foto
                                                                        </a>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        ) : (
                                                            <div className="space-y-1">
                                                                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300">
                                                                    Lampirkan Foto Bukti <span className="text-rose-500">*</span>
                                                                </label>
                                                                <input
                                                                    type="file"
                                                                    accept=".jpg,.jpeg,.png"
                                                                    onChange={(e) => handleFacilityFileChange(f.key, e.target.files?.[0] || null)}
                                                                    className="w-full text-xs text-slate-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-[11px] file:font-bold file:bg-emerald-100 file:text-emerald-800 hover:file:bg-emerald-200 dark:file:bg-emerald-950/60 dark:file:text-emerald-300"
                                                                />
                                                                <p className="text-[10px] text-slate-400">Format JPG atau PNG, Maks. 5 MB.</p>
                                                            </div>
                                                        )}

                                                        <div className="space-y-1">
                                                            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                                                                Keterangan Singkat Fasilitas
                                                            </label>
                                                            <input
                                                                type="text"
                                                                value={proofItem?.caption || ''}
                                                                onChange={(e) => handleFacilityCaptionChange(f.key, e.target.value)}
                                                                placeholder="Contoh: Guiding block lorong lobi..."
                                                                className="w-full rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#050E2E] px-3 py-1.5 text-xs dark:text-white"
                                                            />
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Kategori C: Akomodasi Inklusif */}
                            <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-white/10">
                                <h3 className="text-sm font-extrabold text-[#102B4B] dark:text-white flex items-center gap-2">
                                    <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#E0F9FB] dark:bg-cyan-950/50 text-[#023D87] dark:text-cyan-300 text-xs font-bold">C</span>
                                    Akomodasi Kerja Inklusif & Kebijakan Remote
                                </h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {ALL_FACILITIES.filter(f => f.category === 'inclusive_workspace').map((f) => {
                                        const isChecked = !!facilities[f.key];
                                        const proofItem = facilityProofList.find(p => p.facility_key === f.key);
                                        return (
                                            <div
                                                key={f.key}
                                                className={`rounded-2xl border-2 transition p-4 space-y-3.5 ${
                                                    isChecked
                                                        ? 'border-cyan-600 bg-cyan-50/30 dark:bg-cyan-950/20 shadow-xs'
                                                        : 'border-slate-200 dark:border-white/10 hover:border-slate-300 bg-white dark:bg-[#071336]'
                                                }`}
                                            >
                                                {/* Header Checkbox */}
                                                <label className="flex items-start gap-3 cursor-pointer">
                                                    <input
                                                        type="checkbox"
                                                        checked={isChecked}
                                                        onChange={() => toggleFacility(f.key, f.name, f.category)}
                                                        className="mt-1 h-4 w-4 rounded text-cyan-600 focus:ring-cyan-600"
                                                    />
                                                    <div className="flex-1">
                                                        <div className="flex items-center justify-between gap-2">
                                                            <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                                                                {f.name}
                                                            </p>
                                                            {isChecked && (
                                                                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#023D87] dark:text-cyan-300 bg-[#E0F9FB] dark:bg-cyan-950/50 px-2 py-0.5 rounded-md shrink-0">
                                                                    Aktif
                                                                </span>
                                                            )}
                                                        </div>
                                                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                                            {f.desc}
                                                        </p>
                                                    </div>
                                                </label>

                                                {/* In-Card Upload & Preview */}
                                                {isChecked && (
                                                    <div className="pt-3 border-t border-cyan-100 dark:border-cyan-900/40 space-y-3">
                                                        {proofItem?.photo_url ? (
                                                            <div className="flex items-center gap-3 bg-white dark:bg-[#050E2E] p-2.5 rounded-xl border border-slate-200 dark:border-white/10">
                                                                <img
                                                                    src={proofItem.photo_url}
                                                                    alt={f.name}
                                                                    className="h-14 w-20 rounded-lg object-cover border border-slate-200 dark:border-white/10 shrink-0"
                                                                />
                                                                <div className="flex-1 min-w-0">
                                                                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                                                                        <CheckCircle2 className="h-3.5 w-3.5" />
                                                                        <span>{proofItem.file ? 'Foto Baru Dipilih' : 'Foto Tersimpan di Draft'}</span>
                                                                    </div>
                                                                    <div className="mt-1 flex items-center gap-2">
                                                                        <label className="text-[11px] font-bold text-[#008899] dark:text-cyan-300 hover:underline cursor-pointer">
                                                                            Ganti Foto
                                                                            <input
                                                                                type="file"
                                                                                accept=".jpg,.jpeg,.png"
                                                                                onChange={(e) => handleFacilityFileChange(f.key, e.target.files?.[0] || null)}
                                                                                className="hidden"
                                                                            />
                                                                        </label>
                                                                        <a
                                                                            href={proofItem.photo_url}
                                                                            target="_blank"
                                                                            rel="noreferrer"
                                                                            className="text-[11px] text-slate-500 hover:text-slate-700 dark:text-slate-400 underline"
                                                                        >
                                                                            Lihat Foto
                                                                        </a>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        ) : (
                                                            <div className="space-y-1">
                                                                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300">
                                                                    Lampirkan Foto Bukti <span className="text-rose-500">*</span>
                                                                </label>
                                                                <input
                                                                    type="file"
                                                                    accept=".jpg,.jpeg,.png"
                                                                    onChange={(e) => handleFacilityFileChange(f.key, e.target.files?.[0] || null)}
                                                                    className="w-full text-xs text-slate-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-[11px] file:font-bold file:bg-[#E0F9FB] file:text-[#023D87] hover:file:bg-cyan-100 dark:file:bg-cyan-950/60 dark:file:text-cyan-300"
                                                                />
                                                                <p className="text-[10px] text-slate-400">Format JPG atau PNG, Maks. 5 MB.</p>
                                                            </div>
                                                        )}

                                                        <div className="space-y-1">
                                                            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                                                                Keterangan Singkat Fasilitas
                                                            </label>
                                                            <input
                                                                type="text"
                                                                value={proofItem?.caption || ''}
                                                                onChange={(e) => handleFacilityCaptionChange(f.key, e.target.value)}
                                                                placeholder="Contoh: Meja adjustable ruang kerja lantai 2..."
                                                                className="w-full rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#050E2E] px-3 py-1.5 text-xs dark:text-white"
                                                            />
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Step Footer Actions */}
                            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-100 dark:border-white/10">
                                <button
                                    type="button"
                                    onClick={() => setCurrentStep(3)}
                                    className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 px-4 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5 transition cursor-pointer"
                                >
                                    <ChevronLeft className="h-4 w-4" />
                                    <span>Kembali ke PIC</span>
                                </button>
                                <div className="w-full sm:w-auto flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => handleSave('draft')}
                                        disabled={isSubmitting}
                                        className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 px-4 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5 transition cursor-pointer disabled:opacity-50"
                                    >
                                        <Bookmark className="h-4 w-4 text-[#1769E0]" />
                                        <span>Simpan Draft</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setCurrentStep(5)}
                                        className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-xl bg-[#1769E0] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#1254B5] transition cursor-pointer"
                                    >
                                        <span>Lanjut ke Konfirmasi</span>
                                        <ChevronRight className="h-4 w-4" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* ================= STEP 5: KONFIRMASI & KIRIM ================= */}
                    {currentStep === 5 && (
                        <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#071336] p-6 shadow-sm space-y-6">
                            <div className="border-b border-slate-100 dark:border-white/10 pb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                                <div>
                                    <h2 className="text-lg font-extrabold text-[#102B4B] dark:text-white flex items-center gap-2">
                                        <FileCheck className="h-5 w-5 text-emerald-600" />
                                        5. Ringkasan & Konfirmasi Pengiriman Verifikasi
                                    </h2>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                        Periksa status kelengkapan data sebelum mengirim permohonan verifikasi ke tim Prosera.
                                    </p>
                                </div>
                                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-400 bg-slate-100 dark:bg-white/5 px-3 py-1 rounded-full">
                                    Langkah 5 dari 5
                                </span>
                            </div>

                            {/* Ringkasan Panel with Status Badges */}
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                                {/* Profil Card */}
                                <div className={`rounded-xl border p-4 space-y-2 transition ${
                                    isStep1Complete()
                                        ? 'border-emerald-200 dark:border-emerald-800/40 bg-emerald-50/30 dark:bg-emerald-950/10'
                                        : 'border-amber-300 dark:border-amber-700/60 bg-amber-50/50 dark:bg-amber-950/20'
                                }`}>
                                    <div className="flex items-center justify-between">
                                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                            Profil Perusahaan
                                        </p>
                                        {isStep1Complete() ? (
                                            <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-emerald-700 bg-emerald-100 dark:bg-emerald-900/50 px-2 py-0.5 rounded-full">
                                                <Check className="h-3 w-3 stroke-[3]" /> Lengkap
                                            </span>
                                        ) : (
                                            <button
                                                type="button"
                                                onClick={() => setCurrentStep(1)}
                                                className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-800 bg-amber-100 dark:bg-amber-900/50 px-2 py-0.5 rounded-full hover:bg-amber-200 cursor-pointer"
                                            >
                                                <AlertTriangle className="h-3 w-3" /> Belum Lengkap
                                            </button>
                                        )}
                                    </div>
                                    <p className="text-sm font-extrabold text-[#102B4B] dark:text-white truncate">
                                        {companyName || '-'}
                                    </p>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                        {industry || '-'} • {companyType || '-'}
                                    </p>
                                    <p className="text-[11px] text-slate-400 truncate">
                                        {address ? `${address.substring(0, 35)}...` : 'Alamat kantor belum diisi'}
                                    </p>
                                </div>

                                {/* Legalitas Card */}
                                <div className={`rounded-xl border p-4 space-y-2 transition ${
                                    isStep2Complete()
                                        ? 'border-emerald-200 dark:border-emerald-800/40 bg-emerald-50/30 dark:bg-emerald-950/10'
                                        : 'border-amber-300 dark:border-amber-700/60 bg-amber-50/50 dark:bg-amber-950/20'
                                }`}>
                                    <div className="flex items-center justify-between">
                                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                            Entitas Usaha
                                        </p>
                                        {isStep2Complete() ? (
                                            <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-emerald-700 bg-emerald-100 dark:bg-emerald-900/50 px-2 py-0.5 rounded-full">
                                                <Check className="h-3 w-3 stroke-[3]" /> Lengkap
                                            </span>
                                        ) : (
                                            <button
                                                type="button"
                                                onClick={() => setCurrentStep(2)}
                                                className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-800 bg-amber-100 dark:bg-amber-900/50 px-2 py-0.5 rounded-full hover:bg-amber-200 cursor-pointer"
                                            >
                                                <AlertTriangle className="h-3 w-3" /> Belum Lengkap
                                            </button>
                                        )}
                                    </div>
                                    <p className="text-sm font-extrabold text-[#102B4B] dark:text-white">
                                        {businessType === 'badan_usaha' ? 'Badan Usaha Resmi' : 'UMKM / Perorangan'}
                                    </p>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                        {businessType === 'badan_usaha' ? `NIB: ${nibNumber || '-'}` : `Lokasi: ${businessLocationUrl || '-'}`}
                                    </p>
                                    <p className="text-[11px] text-slate-400">
                                        {businessType === 'badan_usaha' ? `NPWP: ${npwpNumber || '-'}` : 'KTP & NPWP Pemilik'}
                                    </p>
                                </div>

                                {/* PIC Card */}
                                <div className={`rounded-xl border p-4 space-y-2 transition ${
                                    isStep3Complete()
                                        ? 'border-emerald-200 dark:border-emerald-800/40 bg-emerald-50/30 dark:bg-emerald-950/10'
                                        : 'border-amber-300 dark:border-amber-700/60 bg-amber-50/50 dark:bg-amber-950/20'
                                }`}>
                                    <div className="flex items-center justify-between">
                                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                            Penanggung Jawab (PIC)
                                        </p>
                                        {isStep3Complete() ? (
                                            <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-emerald-700 bg-emerald-100 dark:bg-emerald-900/50 px-2 py-0.5 rounded-full">
                                                <Check className="h-3 w-3 stroke-[3]" /> Lengkap
                                            </span>
                                        ) : (
                                            <button
                                                type="button"
                                                onClick={() => setCurrentStep(3)}
                                                className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-800 bg-amber-100 dark:bg-amber-900/50 px-2 py-0.5 rounded-full hover:bg-amber-200 cursor-pointer"
                                            >
                                                <AlertTriangle className="h-3 w-3" /> Belum Lengkap
                                            </button>
                                        )}
                                    </div>
                                    <p className="text-sm font-extrabold text-[#102B4B] dark:text-white truncate">
                                        {picName || '-'}
                                    </p>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                        {picPosition || '-'}
                                    </p>
                                    <p className="text-[11px] text-slate-400 truncate">
                                        {picEmail || '-'} • {picPhone || '-'}
                                    </p>
                                </div>

                                {/* Fasilitas Card */}
                                <div className={`rounded-xl border p-4 space-y-2 transition ${
                                    isStep4Complete()
                                        ? 'border-emerald-200 dark:border-emerald-800/40 bg-emerald-50/30 dark:bg-emerald-950/10'
                                        : 'border-amber-300 dark:border-amber-700/60 bg-amber-50/50 dark:bg-amber-950/20'
                                }`}>
                                    <div className="flex items-center justify-between">
                                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                            Fasilitas Aksesibilitas
                                        </p>
                                        {isStep4Complete() ? (
                                            <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-emerald-700 bg-emerald-100 dark:bg-emerald-900/50 px-2 py-0.5 rounded-full">
                                                <Check className="h-3 w-3 stroke-[3]" /> Lengkap
                                            </span>
                                        ) : (
                                            <button
                                                type="button"
                                                onClick={() => setCurrentStep(4)}
                                                className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-800 bg-amber-100 dark:bg-amber-900/50 px-2 py-0.5 rounded-full hover:bg-amber-200 cursor-pointer"
                                            >
                                                <AlertTriangle className="h-3 w-3" /> Belum Lengkap
                                            </button>
                                        )}
                                    </div>
                                    <p className="text-sm font-extrabold text-[#102B4B] dark:text-white">
                                        {Object.values(facilities).filter(Boolean).length} Fasilitas Dipilih
                                    </p>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                        {facilityProofList.filter(p => p.photo_url || p.file).length} Bukti Foto Terlampir
                                    </p>
                                    <p className="text-[11px] text-slate-400">
                                        Ditinjau untuk badge & galeri profil
                                    </p>
                                </div>
                            </div>

                            {/* Pernyataan Keabsahan Dokumen */}
                            <div className="rounded-xl border border-blue-200 dark:border-blue-900/40 bg-blue-50/50 dark:bg-blue-950/20 p-4">
                                <label className="flex items-start gap-3 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={agreementChecked}
                                        onChange={(e) => setAgreementChecked(e.target.checked)}
                                        className="mt-1 h-4 w-4 rounded text-[#1769E0] focus:ring-[#1769E0]"
                                    />
                                    <div className="text-xs text-slate-700 dark:text-slate-300 space-y-1">
                                        <p className="font-bold text-[#102B4B] dark:text-white">
                                            Pernyataan Keabsahan Dokumen & Kepatuhan Inklusif
                                        </p>
                                        <p>
                                            Dengan ini saya menyatakan bahwa seluruh profil, dokumen legalitas, dan foto fasilitas kerja yang diunggah adalah asli, sah, dan sesuai kondisi nyata perusahaan. Saya memahami bahwa data ini akan diverifikasi oleh tim Prosera dan informasi palsu dapat membatalkan verifikasi akun.
                                        </p>
                                    </div>
                                </label>
                            </div>

                            {/* Warning if any step incomplete */}
                            {!isStep5Complete() && (
                                <div className="rounded-xl border border-amber-200 dark:border-amber-800/40 bg-amber-50/80 dark:bg-amber-950/30 p-3.5 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
                                    <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                                    <div>
                                        <p className="font-bold">Beberapa formulir wajib masih belum lengkap (berwarna kuning).</p>
                                        <p className="text-[11px] text-amber-800 dark:text-amber-300 mt-0.5">
                                            Anda dapat mengklik kartu kuning di atas untuk melengkapinya sekarang, atau klik tombol <strong>&quot;Simpan sebagai Draft&quot;</strong> di bawah untuk menyimpannya terlebih dahulu dan melanjutkan kapan saja.
                                        </p>
                                    </div>
                                </div>
                            )}

                            {/* Step Footer Actions */}
                            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-100 dark:border-white/10">
                                <button
                                    type="button"
                                    onClick={() => setCurrentStep(4)}
                                    className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 px-4 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5 transition cursor-pointer"
                                >
                                    <ChevronLeft className="h-4 w-4" />
                                    <span>Kembali ke Fasilitas</span>
                                </button>
                                <div className="w-full sm:w-auto flex items-center gap-2.5">
                                    <button
                                        type="button"
                                        onClick={() => handleSave('draft')}
                                        disabled={isSubmitting}
                                        className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 dark:border-white/10 px-4 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5 transition cursor-pointer disabled:opacity-50"
                                    >
                                        <Bookmark className="h-4 w-4 text-[#1769E0]" />
                                        <span>Simpan sebagai Draft</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleSave('submit')}
                                        disabled={isSubmitting || !agreementChecked}
                                        className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-6 py-2.5 text-sm font-bold text-white shadow-md shadow-emerald-600/20 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        <Send className="h-4 w-4" />
                                        <span>{isSubmitting ? 'Mengirim Dokumen...' : 'Kirim Berkas Verifikasi'}</span>
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </CompanyLayout>
    );
}
