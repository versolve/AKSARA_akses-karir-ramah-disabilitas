import { FormEvent, useEffect, useRef, useState } from 'react';
import { BrandLogo } from '@/components/BrandLogo';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { router } from '@inertiajs/react';
import {
  Crop,
  Crosshair,
  Globe,
  LayoutGrid,
  LogIn,
  RotateCcw,
  Sparkles,
  Upload,
  ZoomIn,
} from 'lucide-react';

export interface BannerRecord {
  id: number;
  title: string;
  subtitle: string | null;
  type: 'interactive' | 'image' | 'info';
  image_path: string | null;
  image_url: string | null;
  display_image_url: string | null;
  image_position?: string | null;
  image_scale?: number | null;
  link_url: string | null;
  link_target: string;
  cta_text: string | null;
  search_placeholder: string | null;
  bg_gradient: string | null;
  text_color: 'dark' | 'light';
  target_role: string;
  order: number;
  is_active: boolean;
}

interface BannerBackgroundModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  placement: 'welcome_hero' | 'welcome_showcase' | 'auth_panel';
  editingBanner: BannerRecord | null;
  defaultOrder: number;
}

/**
 * Modal terpisah khusus untuk mengatur foto latar Welcome Page (Hero / Kategori & AI)
 * atau panel kiri Login & Register tanpa tercampur field carousel pelamar.
 */
export function BannerBackgroundModal({
  open,
  onOpenChange,
  placement,
  editingBanner,
  defaultOrder,
}: BannerBackgroundModalProps) {
  const isWelcomeHero = placement === 'welcome_hero';
  const isWelcomeShowcase = placement === 'welcome_showcase';
  const isWelcomeSection = isWelcomeHero || isWelcomeShowcase;
  const isEditing = Boolean(editingBanner);

  const [title, setTitle] = useState('');
  const [image, setImage] = useState<File | null>(null);
  const [imageUrl, setImageUrl] = useState('');
  const [imagePosition, setImagePosition] = useState('50% 50%');
  const [imageScale, setImageScale] = useState(100);
  const [textColor, setTextColor] = useState<'dark' | 'light'>('dark');
  const [order, setOrder] = useState(1);
  const [isActive, setIsActive] = useState(true);
  const [uploadMode, setUploadMode] = useState<'file' | 'url'>('file');
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [showOverlaySim, setShowOverlaySim] = useState(true);
  const [isDraggingPosition, setIsDraggingPosition] = useState(false);
  const [isCroppingCanvas, setIsCroppingCanvas] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cropContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    if (editingBanner) {
      setTitle(editingBanner.title || '');
      setImage(null);
      setImageUrl(editingBanner.image_url || '');
      setImagePosition(editingBanner.image_position || '50% 50%');
      setImageScale(editingBanner.image_scale || 100);
      setTextColor(editingBanner.text_color || (isWelcomeSection ? 'dark' : 'light'));
      setOrder(editingBanner.order || 1);
      setIsActive(editingBanner.is_active);
      setPreviewImage(editingBanner.display_image_url);
      setUploadMode(editingBanner.image_url && !editingBanner.image_path ? 'url' : 'file');
    } else {
      setTitle(
        isWelcomeHero
          ? 'Background Hero Welcome Page'
          : isWelcomeShowcase
            ? 'Background Kategori Akomodasi & AI Assistant'
            : 'Background Kotak Kiri Login & Register',
      );
      setImage(null);
      setImageUrl('');
      setImagePosition('50% 50%');
      setImageScale(100);
      setTextColor(isWelcomeSection ? 'dark' : 'light');
      setOrder(defaultOrder);
      setIsActive(true);
      setPreviewImage(null);
      setUploadMode('file');
    }
  }, [open, editingBanner, placement, defaultOrder, isWelcomeHero, isWelcomeShowcase, isWelcomeSection]);

  const parsePosition = (posStr: string): [number, number] => {
    const parts = posStr.trim().split(/\s+/);
    if (parts.length >= 2) {
      const x = parseFloat(parts[0]);
      const y = parseFloat(parts[1]);
      return [
        Number.isNaN(x) ? 50 : Math.max(0, Math.min(100, Math.round(x))),
        Number.isNaN(y) ? 50 : Math.max(0, Math.min(100, Math.round(y))),
      ];
    }
    return [50, 50];
  };

  const [cropX, cropY] = parsePosition(imagePosition);

  const setFocalPosition = (x: number, y: number) => {
    const safeX = Math.max(0, Math.min(100, Math.round(x)));
    const safeY = Math.max(0, Math.min(100, Math.round(y)));
    setImagePosition(`${safeX}% ${safeY}%`);
  };

  const updatePositionFromMouseEvent = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cropContainerRef.current) return;
    const rect = cropContainerRef.current.getBoundingClientRect();
    const rawX = ((e.clientX - rect.left) / rect.width) * 100;
    const rawY = ((e.clientY - rect.top) / rect.height) * 100;
    setFocalPosition(rawX, rawY);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImage(file);
    const reader = new FileReader();
    reader.onload = () => setPreviewImage(reader.result as string);
    reader.readAsDataURL(file);
  };

  const isCurrentFileGif =
    (image && image.type === 'image/gif') ||
    (imageUrl && imageUrl.toLowerCase().endsWith('.gif')) ||
    (previewImage && previewImage.toLowerCase().includes('.gif')) ||
    (previewImage && previewImage.startsWith('data:image/gif'));

  const handleApplyCanvasCrop = () => {
    if (!previewImage) return;
    setIsCroppingCanvas(true);

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = previewImage;
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const targetWidth = isWelcomeSection ? 1600 : 1000;
        const targetHeight = isWelcomeHero ? 900 : isWelcomeShowcase ? 1000 : 1200;
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setIsCroppingCanvas(false);
          return;
        }

        const imgWidth = img.naturalWidth;
        const imgHeight = img.naturalHeight;
        const targetRatio = targetWidth / targetHeight;
        const scale = (imageScale || 100) / 100;

        let srcW = imgWidth;
        let srcH = imgHeight;
        if (imgWidth / imgHeight > targetRatio) {
          srcH = imgHeight / scale;
          srcW = (imgHeight * targetRatio) / scale;
        } else {
          srcW = imgWidth / scale;
          srcH = imgWidth / targetRatio / scale;
        }

        const maxSrcX = Math.max(0, imgWidth - srcW);
        const maxSrcY = Math.max(0, imgHeight - srcH);
        const srcX = (cropX / 100) * maxSrcX;
        const srcY = (cropY / 100) * maxSrcY;

        ctx.drawImage(img, srcX, srcY, srcW, srcH, 0, 0, targetWidth, targetHeight);
        canvas.toBlob(
          (blob) => {
            if (blob) {
              const croppedFile = new File([blob], `cropped-${placement}-${Date.now()}.jpg`, {
                type: 'image/jpeg',
              });
              setImage(croppedFile);
              setPreviewImage(canvas.toDataURL('image/jpeg', 0.92));
              setImagePosition('50% 50%');
              setImageScale(100);
              setUploadMode('file');
            }
            setIsCroppingCanvas(false);
          },
          'image/jpeg',
          0.92,
        );
      } catch {
        setIsCroppingCanvas(false);
      }
    };
    img.onerror = () => setIsCroppingCanvas(false);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    const payload = new FormData();
    payload.append('title', title);
    payload.append('type', 'image');
    payload.append('target_role', placement);
    payload.append('bg_gradient', isWelcomeSection ? 'blue' : 'dark');
    payload.append('text_color', isWelcomeSection ? textColor : 'light');
    payload.append('order', String(order));
    payload.append('is_active', isActive ? '1' : '0');
    payload.append('image_position', imagePosition);
    payload.append('image_scale', String(imageScale || 100));

    if (uploadMode === 'file' && image) {
      payload.append('image', image);
    } else if (uploadMode === 'url' && imageUrl) {
      payload.append('image_url', imageUrl);
    }

    if (isEditing && editingBanner) {
      payload.append('_method', 'PUT');
      router.post(`/admin/banners/${editingBanner.id}`, payload, {
        onSuccess: () => {
          onOpenChange(false);
          setIsSubmitting(false);
        },
        onError: () => setIsSubmitting(false),
      });
    } else {
      router.post('/admin/banners', payload, {
        onSuccess: () => {
          onOpenChange(false);
          setIsSubmitting(false);
        },
        onError: () => setIsSubmitting(false),
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="w-[95vw] sm:max-w-[700px] max-h-[92vh] overflow-y-auto rounded-2xl p-6 sm:p-7"
        style={{ maxWidth: '700px', width: '95vw' }}
      >
        <DialogHeader className="pb-3 border-b border-slate-100">
          <DialogTitle className="text-lg font-bold text-[#111827] flex items-center gap-2">
            {isWelcomeSection ? (
              <Globe className="w-5 h-5 text-[#1D4ED8]" />
            ) : (
              <LogIn className="w-5 h-5 text-[#1D4ED8]" />
            )}
            <span>
              {isWelcomeHero
                ? isEditing
                  ? 'Edit Background Welcome Page (Parallax)'
                  : 'Atur Background Welcome Page (Parallax)'
                : isWelcomeShowcase
                  ? isEditing
                    ? 'Edit Background Kategori & AI Career Assistant'
                    : 'Atur Background Kategori & AI Career Assistant'
                  : isEditing
                    ? 'Edit Background Kotak Kiri Login & Register'
                    : 'Atur Background Kotak Kiri Login & Register'}
            </span>
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500">
            {isWelcomeHero
              ? 'Unggah foto latar halaman depan (/) bagian atas yang bergerak halus dengan efek parallax.'
              : isWelcomeShowcase
                ? 'Unggah foto latar untuk bagian Kategori Akomodasi & AI Career Assistant dengan kartu kaca transparan dan efek parallax.'
                : 'Unggah foto atau visual latar untuk kotak branding sebelah kiri berlogo Prosera putih pada halaman Masuk & Daftar.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          {/* Upload Foto atau URL */}
          <div className="p-4 rounded-xl bg-[#F4F5F7] border border-slate-200 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <Label className="text-xs font-bold text-[#111827]">
                Sumber Foto / Gambar Latar <span className="text-rose-500">*</span>
              </Label>
              <div className="flex items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setUploadMode('file')}
                  className={`px-3 py-1 rounded-lg font-bold text-[11px] transition ${
                    uploadMode === 'file'
                      ? 'bg-[#0F172A] text-white'
                      : 'bg-white text-slate-600 border border-slate-200'
                  }`}
                >
                  Upload File
                </button>
                <button
                  type="button"
                  onClick={() => setUploadMode('url')}
                  className={`px-3 py-1 rounded-lg font-bold text-[11px] transition ${
                    uploadMode === 'url'
                      ? 'bg-[#0F172A] text-white'
                      : 'bg-white text-slate-600 border border-slate-200'
                  }`}
                >
                  Tempel URL Gambar
                </button>
              </div>
            </div>

            {uploadMode === 'file' ? (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-300 hover:border-[#2563EB] bg-white rounded-xl p-5 text-center cursor-pointer transition"
              >
                <Upload className="w-6 h-6 text-[#1D4ED8] mx-auto mb-1.5" />
                <p className="text-xs font-bold text-[#111827]">
                  Klik untuk memilih foto atau gambar latar
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Mendukung JPG, PNG, WebP, atau GIF maksimal 10MB
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>
            ) : (
              <Input
                type="url"
                value={imageUrl}
                onChange={(e) => {
                  setImageUrl(e.target.value);
                  setPreviewImage(e.target.value);
                }}
                placeholder="https://contoh.com/background-kantor.jpg"
                className="text-xs h-9 rounded-xl bg-white"
              />
            )}

            {/* Preview Interaktif & Focal Point */}
            {previewImage && (
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <div className="flex items-center gap-1.5">
                    <Crosshair className="w-4 h-4 text-[#1D4ED8]" />
                    <span className="text-xs font-bold text-[#111827]">
                      Pratinjau & Atur Posisi Fokus Foto
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowOverlaySim((prev) => !prev)}
                      className={`text-[10px] font-bold px-2.5 py-1 rounded-lg border transition ${
                        showOverlaySim
                          ? 'bg-[#0F172A] text-white border-[#0F172A]'
                          : 'bg-white text-slate-600 border-slate-200'
                      }`}
                    >
                      {showOverlaySim ? 'Sembunyikan Simulasi' : 'Tampilkan Simulasi'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setImagePosition('50% 50%');
                        setImageScale(100);
                      }}
                      className="text-[10px] font-bold text-slate-500 hover:text-[#111827] flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-white transition"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Reset</span>
                    </button>
                  </div>
                </div>

                <div
                  ref={cropContainerRef}
                  onMouseDown={(e) => {
                    setIsDraggingPosition(true);
                    updatePositionFromMouseEvent(e);
                  }}
                  onMouseMove={(e) => {
                    if (isDraggingPosition) updatePositionFromMouseEvent(e);
                  }}
                  onMouseUp={() => setIsDraggingPosition(false)}
                  onMouseLeave={() => setIsDraggingPosition(false)}
                  className="relative w-full h-48 sm:h-56 rounded-2xl overflow-hidden border-2 border-[#1D4ED8]/25 bg-slate-950 select-none cursor-crosshair shadow-inner"
                >
                  <img
                    src={previewImage}
                    alt="Pratinjau Background"
                    style={{
                      objectPosition: `${cropX}% ${cropY}%`,
                      transform: `scale(${imageScale / 100})`,
                      transformOrigin: `${cropX}% ${cropY}%`,
                    }}
                    className="w-full h-full object-cover pointer-events-none transition-all duration-75"
                  />

                  {/* Pin Focal Point */}
                  <div
                    style={{ left: `${cropX}%`, top: `${cropY}%` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none z-30"
                  >
                    <div className="relative flex items-center justify-center">
                      <div className="w-7 h-7 rounded-full border-2 border-white bg-[#2563EB]/45 shadow-md" />
                      <div className="absolute w-2 h-2 rounded-full bg-white" />
                    </div>
                  </div>

                  {/* Simulasi Authentic Overlay */}
                  {showOverlaySim && isWelcomeHero && (
                    <div
                      className={`absolute inset-0 p-5 flex flex-col justify-center pointer-events-none z-10 ${
                        textColor === 'light'
                          ? 'bg-gradient-to-r from-[#0F172A]/92 via-[#172554]/80 to-transparent text-white'
                          : 'bg-gradient-to-r from-[#F4F5F7]/95 via-[#F4F5F7]/85 to-transparent text-[#111827]'
                      }`}
                    >
                      <span className="text-[9px] font-bold uppercase tracking-wider opacity-80">
                        Simulasi Hero Welcome Page (Parallax)
                      </span>
                      <h4 className="text-sm sm:text-base font-black leading-tight mt-0.5 max-w-xs">
                        Kesempatan Kerja Setara untuk Semua Talenta
                      </h4>
                      <span className="mt-2 inline-flex w-fit rounded-lg bg-[#1D4ED8] px-2.5 py-1 text-[10px] font-bold text-white">
                        Cari Lowongan
                      </span>
                    </div>
                  )}

                  {showOverlaySim && isWelcomeShowcase && (
                    <div
                      className={`absolute inset-0 p-4 flex flex-col justify-between pointer-events-none z-10 ${
                        textColor === 'light'
                          ? 'bg-gradient-to-b from-[#0F172A]/88 via-[#172554]/78 to-[#0F172A]/92 text-white'
                          : 'bg-gradient-to-b from-[#F4F5F7]/90 via-[#F4F5F7]/82 to-[#F4F5F7]/92 text-[#111827]'
                      }`}
                    >
                      <div>
                        <span className={`text-[9px] font-extrabold uppercase tracking-wider ${textColor === 'light' ? 'text-[#93C5FD]' : 'text-[#1D4ED8]'}`}>
                          Kategori Akomodasi Tempat Kerja
                        </span>
                        <div className="mt-2 grid grid-cols-4 gap-1.5">
                          {['Remote', 'Netra', 'Kursi Roda', 'Tertulis'].map((item) => (
                            <div
                              key={item}
                              className="rounded-lg bg-white/95 p-1.5 text-[9px] font-bold text-[#111827] shadow-xs"
                            >
                              {item}
                            </div>
                          ))}
                        </div>
                      </div>
                      <div className="rounded-xl bg-white/95 p-2.5 text-[#111827] shadow-sm flex items-center justify-between">
                        <div>
                          <div className="text-[10px] font-black">AI Career Assistant</div>
                          <div className="text-[9px] text-slate-500">Job Matching & Skill Gap</div>
                        </div>
                        <span className="rounded-md bg-[#1D4ED8] px-2 py-0.5 text-[9px] font-bold text-white">
                          92% Cocok
                        </span>
                      </div>
                    </div>
                  )}

                  {showOverlaySim && !isWelcomeSection && (
                    <div className="absolute inset-0 bg-gradient-to-br from-[#0F172A]/85 via-[#172554]/70 to-[#1D4ED8]/80 flex flex-col items-center justify-center p-4 pointer-events-none z-10">
                      <BrandLogo surface="dark" className="h-9 w-auto object-contain drop-shadow-md" />
                    </div>
                  )}
                </div>

                {/* Preset Fokus & Zoom */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-3 bg-white p-3 rounded-xl border border-slate-200">
                  <div className="md:col-span-5 space-y-1.5">
                    <Label className="text-[11px] font-bold text-slate-700 flex items-center gap-1">
                      <LayoutGrid className="w-3 h-3 text-[#1D4ED8]" />
                      <span>Preset Posisi Fokus:</span>
                    </Label>
                    <div className="grid grid-cols-3 gap-1">
                      {[
                        { label: 'Atas Kiri', x: 0, y: 0 },
                        { label: 'Atas', x: 50, y: 0 },
                        { label: 'Atas Kanan', x: 100, y: 0 },
                        { label: 'Kiri', x: 0, y: 50 },
                        { label: 'Tengah', x: 50, y: 50 },
                        { label: 'Kanan', x: 100, y: 50 },
                        { label: 'Bawah Kiri', x: 0, y: 100 },
                        { label: 'Bawah', x: 50, y: 100 },
                        { label: 'Bawah Kanan', x: 100, y: 100 },
                      ].map((preset) => {
                        const isMatch = Math.abs(cropX - preset.x) < 5 && Math.abs(cropY - preset.y) < 5;
                        return (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() => setFocalPosition(preset.x, preset.y)}
                            className={`py-1 px-1 rounded-lg text-[10px] font-bold transition text-center border ${
                              isMatch
                                ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                                : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                            }`}
                          >
                            {preset.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="md:col-span-7 space-y-2">
                    <div>
                      <div className="flex justify-between text-[11px] font-bold text-slate-700">
                        <span>Posisi Vertikal (Y):</span>
                        <span className="text-[#1D4ED8] font-mono">{cropY}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={cropY}
                        onChange={(e) => setFocalPosition(cropX, Number(e.target.value))}
                        className="w-full accent-[#1D4ED8] cursor-pointer h-1.5 bg-slate-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between text-[11px] font-bold text-slate-700">
                        <span>Posisi Horizontal (X):</span>
                        <span className="text-[#1D4ED8] font-mono">{cropX}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={cropX}
                        onChange={(e) => setFocalPosition(Number(e.target.value), cropY)}
                        className="w-full accent-[#1D4ED8] cursor-pointer h-1.5 bg-slate-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between text-[11px] font-bold text-slate-700">
                        <span className="flex items-center gap-1">
                          <ZoomIn className="w-3 h-3 text-[#1D4ED8]" />
                          <span>Zoom Foto:</span>
                        </span>
                        <span className="text-[#1D4ED8] font-mono">{imageScale}%</span>
                      </div>
                      <input
                        type="range"
                        min={100}
                        max={200}
                        step={5}
                        value={imageScale}
                        onChange={(e) => setImageScale(Number(e.target.value))}
                        className="w-full accent-[#1D4ED8] cursor-pointer h-1.5 bg-slate-200 rounded-lg"
                      />
                    </div>
                  </div>
                </div>

                {!isCurrentFileGif && (
                  <button
                    type="button"
                    onClick={handleApplyCanvasCrop}
                    disabled={isCroppingCanvas}
                    className="text-xs font-bold text-[#111827] hover:bg-slate-200 bg-white border border-slate-200 px-3 py-1.5 rounded-xl transition inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Crop className="w-3.5 h-3.5" />
                    <span>{isCroppingCanvas ? 'Memproses Crop...' : 'Terapkan Potong Gambar HD'}</span>
                  </button>
                )}
                {isCurrentFileGif && (
                  <span className="inline-flex items-center gap-1.5 text-[11px] text-[#111827] bg-white border border-slate-200 px-3 py-1 rounded-lg">
                    <Sparkles className="w-3.5 h-3.5 text-[#1D4ED8]" />
                    <span>Animasi GIF tetap bergerak; posisi fokus disimpan otomatis.</span>
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Khusus Welcome Page: Gaya Overlay & Warna Teks Bagian Welcome */}
          {isWelcomeSection && (
            <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-2">
              <Label className="text-xs font-bold text-[#111827]">
                Gaya Lapisan Overlay & Warna Teks Judul:
              </Label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setTextColor('dark')}
                  className={`p-3 rounded-xl border text-left transition ${
                    textColor === 'dark'
                      ? 'border-[#1D4ED8] bg-[#EEF2FF] ring-2 ring-[#1D4ED8]/15'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="text-xs font-bold text-[#111827]">Overlay Terang (Teks Gelap)</div>
                  <div className="text-[11px] text-slate-600 mt-0.5">
                    Lapisan putih netral lembut agar teks utama tetap terbaca jelas.
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setTextColor('light')}
                  className={`p-3 rounded-xl border text-left transition ${
                    textColor === 'light'
                      ? 'border-[#2563EB] bg-[#0F172A] text-white ring-2 ring-[#2563EB]/25'
                      : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="text-xs font-bold">Overlay Safir Gelap (Teks Putih)</div>
                  <div className="text-[11px] opacity-85 mt-0.5">
                    Nuansa slate-safir gelap elegan dengan teks utama berwarna putih bersih.
                  </div>
                </button>
              </div>
            </div>
          )}

          {/* Label Internal & Urutan Prioritas */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="bg_title" className="text-xs font-bold text-slate-700">
                Label / Nama Identifikasi <span className="text-rose-500">*</span>
              </Label>
              <Input
                id="bg_title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  isWelcomeHero
                    ? 'Contoh: Foto Suasana Kerja Inklusif'
                    : isWelcomeShowcase
                      ? 'Contoh: Foto Kolaborasi Tim Akomodasi & AI'
                      : 'Contoh: Foto Branding Login Q4'
                }
                className="text-xs h-9 rounded-xl"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="bg_order" className="text-xs font-bold text-slate-700">
                Prioritas Urutan:
              </Label>
              <Input
                id="bg_order"
                type="number"
                min={1}
                value={order}
                onChange={(e) => setOrder(parseInt(e.target.value, 10) || 1)}
                className="text-xs h-9 rounded-xl"
              />
            </div>
          </div>

          {/* Toggle Aktif */}
          <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-[#F4F5F7]">
            <div>
              <Label htmlFor="bg_active" className="text-xs font-bold text-[#111827] cursor-pointer">
                Tayangkan Sekarang
              </Label>
              <p className="text-[11px] text-slate-500">
                {isWelcomeHero
                  ? 'Foto dengan status Aktif dan urutan terkecil otomatis menjadi background Hero Welcome Page.'
                  : isWelcomeShowcase
                    ? 'Foto dengan status Aktif dan urutan terkecil otomatis menjadi latar Kategori Akomodasi & AI Assistant.'
                    : 'Foto dengan status Aktif dan urutan terkecil otomatis tampil pada panel kiri Login & Register.'}
              </p>
            </div>
            <input
              id="bg_active"
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="w-4 h-4 accent-[#1D4ED8] rounded border-slate-300 cursor-pointer"
            />
          </div>

          <DialogFooter className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="text-xs font-semibold rounded-xl"
            >
              Batal
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || (!isEditing && !image && !imageUrl)}
              className="bg-brand-cta text-white text-xs font-bold rounded-xl px-5"
            >
              {isSubmitting ? 'Menyimpan...' : isEditing ? 'Simpan Perubahan' : 'Simpan Background'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
