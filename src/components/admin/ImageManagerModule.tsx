import { useMemo, useState } from 'react';
import {
  Check,
  Crop,
  Eye,
  EyeOff,
  Image as ImageIcon,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  CropSettings,
  ImageAssignment,
  ImageCategory,
  MediaAsset,
  SiteContentBundle,
} from '../../types/cms';
import { filterMediaLibrary } from '../../utils/cmsValidation';

interface ImageManagerModuleProps {
  mode: 'image-manager' | 'media-library';
  token: string;
  mediaLibrary: MediaAsset[];
  assignments: ImageAssignment[];
  draft?: SiteContentBundle;
  onRefresh: () => Promise<void>;
  onUpdateDraftAndPublish?: (nextDraft: SiteContentBundle) => Promise<void>;
  onSelectForSlot?: (mediaId: string) => void;
}

const CATEGORY_TABS: Array<{ id: ImageCategory | 'all'; label: string }> = [
  { id: 'all', label: 'All Images' },
  { id: 'homepage', label: 'Homepage' },
  { id: 'services', label: 'Services' },
  { id: 'packages', label: 'Packages' },
  { id: 'appearances', label: 'Public Appearances' },
  { id: 'media', label: 'Media Coverage' },
  { id: 'testimonials', label: 'Testimonials' },
  { id: 'astrologer', label: 'Astrologer Profile' },
  { id: 'about', label: 'About Section' },
  { id: 'backgrounds', label: 'Background Images' },
  { id: 'branding', label: 'Logo & Branding' },
  { id: 'banners', label: 'Banners' },
  { id: 'footer', label: 'Footer' },
  { id: 'mobile', label: 'Mobile Images' },
  { id: 'other', label: 'Other Sections' },
];

async function convertFileToOptimizedWebP(
  file: File,
  crop: CropSettings,
  maxWidth = 1400
): Promise<{ blob: Blob; width: number; height: number }> {
  if (file.type === 'image/svg+xml') {
    return { blob: file, width: 800, height: 600 };
  }

  const bitmap = await createImageBitmap(file);
  const srcW = bitmap.width;
  const srcH = bitmap.height;

  const zoom = Math.max(1, crop.zoom || 1);
  const cropW = Math.round(srcW / zoom);
  const cropH = Math.round(srcH / zoom);
  const maxStartX = Math.max(0, srcW - cropW);
  const maxStartY = Math.max(0, srcH - cropH);
  const sx = Math.round((Math.min(100, Math.max(0, crop.x)) / 100) * maxStartX);
  const sy = Math.round((Math.min(100, Math.max(0, crop.y)) / 100) * maxStartY);

  const scale = cropW > maxWidth ? maxWidth / cropW : 1;
  const outW = Math.max(1, Math.round(cropW * scale));
  const outH = Math.max(1, Math.round(cropH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    bitmap.close();
    return { blob: file, width: srcW, height: srcH };
  }
  ctx.drawImage(bitmap, sx, sy, cropW, cropH, 0, 0, outW, outH);
  bitmap.close();

  const blob = await new Promise<Blob>((resolve) => {
    canvas.toBlob((b) => resolve(b || file), 'image/webp', 0.88);
  });

  return { blob, width: outW, height: outH };
}

export function ImageManagerModule({
  mode,
  token,
  mediaLibrary,
  assignments,
  draft,
  onRefresh,
  onUpdateDraftAndPublish,
  onSelectForSlot,
}: ImageManagerModuleProps) {
  const [categoryFilter, setCategoryFilter] = useState<ImageCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Upload new modal state
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadMobileFile, setUploadMobileFile] = useState<File | null>(null);
  const [uploadPreviewUrl, setUploadPreviewUrl] = useState<string | null>(null);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadAltHi, setUploadAltHi] = useState('');
  const [uploadAltEn, setUploadAltEn] = useState('');
  const [uploadCategory, setUploadCategory] = useState<ImageCategory>('homepage');
  const [uploadSectionKey, setUploadSectionKey] = useState('custom');
  const [uploadCrop, setUploadCrop] = useState<CropSettings>({ x: 50, y: 50, zoom: 1 });
  const [convertWebP, setConvertWebP] = useState(true);

  // Edit / Replace / Crop existing asset
  const [editingAsset, setEditingAsset] = useState<MediaAsset | null>(null);
  const [replaceFile, setReplaceFile] = useState<File | null>(null);
  const [replaceMobileFile, setReplaceMobileFile] = useState<File | null>(null);
  const [replacePreviewUrl, setReplacePreviewUrl] = useState<string | null>(null);

  // Safe Delete Confirmation
  const [deleteTarget, setDeleteTarget] = useState<{
    asset: MediaAsset;
    usages: string[];
  } | null>(null);

  // Slot Assignment Editor
  const [selectedSlot, setSelectedSlot] = useState<ImageAssignment | null>(null);

  const filteredMedia = useMemo(
    () => filterMediaLibrary(mediaLibrary, categoryFilter, searchQuery),
    [mediaLibrary, categoryFilter, searchQuery]
  );

  const mediaMap = useMemo(() => {
    const map: Record<string, MediaAsset> = {};
    for (const m of mediaLibrary) map[m.id] = m;
    return map;
  }, [mediaLibrary]);

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile) {
      setError('Please select an image file.');
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);

    try {
      const formData = new FormData();
      let finalFile: File | Blob = uploadFile;
      let width = 0;
      let height = 0;

      if (convertWebP && uploadFile.type !== 'image/svg+xml') {
        const optimized = await convertFileToOptimizedWebP(uploadFile, uploadCrop, 1400);
        finalFile = new File([optimized.blob], `${uploadFile.name.split('.')[0]}.webp`, {
          type: optimized.blob.type || 'image/webp',
        });
        width = optimized.width;
        height = optimized.height;
      }

      formData.append('file', finalFile);
      if (uploadMobileFile) {
        if (convertWebP && uploadMobileFile.type !== 'image/svg+xml') {
          const mobOpt = await convertFileToOptimizedWebP(uploadMobileFile, { x: 50, y: 50, zoom: 1 }, 760);
          formData.append(
            'mobileFile',
            new File([mobOpt.blob], `mobile-${uploadMobileFile.name.split('.')[0]}.webp`, {
              type: 'image/webp',
            })
          );
        } else {
          formData.append('mobileFile', uploadMobileFile);
        }
      }

      formData.append('title', uploadTitle || uploadFile.name);
      formData.append('altHi', uploadAltHi || uploadTitle || 'मनीष ज्योतिष चित्र');
      formData.append('altEn', uploadAltEn || uploadTitle || 'Manish Astrology image');
      formData.append('category', uploadCategory);
      formData.append('sectionKey', uploadSectionKey);
      formData.append('width', String(width));
      formData.append('height', String(height));
      formData.append('crop', JSON.stringify(uploadCrop));

      const res = await fetch('/api/admin/media/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Upload failed.');
      } else {
        setNotice(`Uploaded "${data.asset.title}" to Media Library.`);
        setShowUploadModal(false);
        setUploadFile(null);
        setUploadMobileFile(null);
        setUploadPreviewUrl(null);
        setUploadTitle('');
        await onRefresh();
      }
    } catch {
      setError('Failed to process and upload image.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveEditAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAsset) return;
    setBusy(true);
    setError(null);
    setNotice(null);

    try {
      if (replaceFile || replaceMobileFile) {
        const formData = new FormData();
        if (replaceFile) {
          const opt = await convertFileToOptimizedWebP(replaceFile, editingAsset.crop, 1400);
          formData.append(
            'file',
            new File([opt.blob], `${replaceFile.name.split('.')[0]}.webp`, {
              type: opt.blob.type || replaceFile.type,
            })
          );
          formData.append('width', String(opt.width));
          formData.append('height', String(opt.height));
        }
        if (replaceMobileFile) {
          const mobOpt = await convertFileToOptimizedWebP(
            replaceMobileFile,
            { x: 50, y: 50, zoom: 1 },
            760
          );
          formData.append(
            'mobileFile',
            new File([mobOpt.blob], `mobile-${replaceMobileFile.name.split('.')[0]}.webp`, {
              type: mobOpt.blob.type || replaceMobileFile.type,
            })
          );
        }
        formData.append('crop', JSON.stringify(editingAsset.crop));
        formData.append('title', editingAsset.title);
        formData.append('altHi', editingAsset.altHi);
        formData.append('altEn', editingAsset.altEn);

        const repRes = await fetch(`/api/admin/media/${editingAsset.id}/replace`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: formData,
        });
        if (!repRes.ok) {
          const errData = await repRes.json();
          setError(errData.error || 'Replacement failed.');
          setBusy(false);
          return;
        }
      }

      const res = await fetch(`/api/admin/media/${editingAsset.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: editingAsset.title,
          altHi: editingAsset.altHi,
          altEn: editingAsset.altEn,
          descriptionHi: editingAsset.descriptionHi,
          descriptionEn: editingAsset.descriptionEn,
          category: editingAsset.category,
          crop: editingAsset.crop,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not update image.');
      } else {
        setNotice(`Saved & published changes for "${editingAsset.title}".`);
        setEditingAsset(null);
        setReplaceFile(null);
        setReplaceMobileFile(null);
        setReplacePreviewUrl(null);
        await onRefresh();
      }
    } catch {
      setError('Failed to save image metadata.');
    } finally {
      setBusy(false);
    }
  };

  const handleQuickUploadAndApply = async (
    file: File,
    category: ImageCategory,
    sectionKey: string,
    applyFn: (mediaId: string) => Promise<void>
  ) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const formData = new FormData();
      let finalFile: File | Blob = file;
      let width = 0;
      let height = 0;
      if (file.type !== 'image/svg+xml') {
        const opt = await convertFileToOptimizedWebP(file, { x: 50, y: 50, zoom: 1 }, 1400);
        finalFile = new File([opt.blob], `${file.name.split('.')[0]}.webp`, {
          type: opt.blob.type || 'image/webp',
        });
        width = opt.width;
        height = opt.height;
      }
      formData.append('file', finalFile);
      formData.append('title', file.name.replace(/\.[^.]+$/, ''));
      formData.append('category', category);
      formData.append('sectionKey', sectionKey);
      formData.append('width', String(width));
      formData.append('height', String(height));

      const res = await fetch('/api/admin/media/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      const data = await res.json();
      if (!res.ok || !data.asset) {
        setError(data.error || 'Image upload failed.');
        return;
      }
      await applyFn(data.asset.id);
    } catch {
      setError('Failed to upload and apply image.');
    } finally {
      setBusy(false);
    }
  };

  const handleRequestDelete = async (asset: MediaAsset) => {
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/media/${asset.id}/usage`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setDeleteTarget({ asset, usages: data.usages || [] });
    } catch {
      setDeleteTarget({ asset, usages: [] });
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/media/${deleteTarget.asset.id}?force=true`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || 'Delete failed.');
      } else {
        setNotice(`Deleted "${deleteTarget.asset.title}". Website fallbacks remain intact.`);
        setDeleteTarget(null);
        await onRefresh();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSaveAssignment = async (assignment: ImageAssignment) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/image-assignments', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(assignment),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || 'Failed to update section image assignment.');
      } else {
        setNotice(`Updated website slot "${assignment.label}".`);
        setSelectedSlot(null);
        await onRefresh();
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl text-[#111629]">
            {mode === 'image-manager' ? 'Complete Website Image Manager' : 'Central Media Library'}
          </h2>
          <p className="text-sm text-[#5C4735]">
            {mode === 'image-manager'
              ? 'Assign, crop, reposition, hide, or replace every image slot across the entire public website.'
              : 'Upload WebP-optimized images, manage alt text, check usage, and replace assets safely.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowUploadModal(true);
            setError(null);
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-[#79131E] hover:bg-[#5E0D16] px-4 py-2.5 text-xs font-semibold text-[#FCF7EE] shrink-0"
        >
          <Upload className="w-4 h-4" />
          <span>Upload New Image</span>
        </button>
      </div>

      {notice && (
        <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-medium text-emerald-800">
          {notice}
        </div>
      )}
      {error && (
        <div className="rounded-lg bg-[#79131E]/10 border border-[#79131E]/30 px-4 py-2.5 text-xs font-medium text-[#79131E]">
          {error}
        </div>
      )}

      {/* Website Slot Assignments (Image Manager Mode) */}
      {mode === 'image-manager' && (
        <>
          <div className="rounded-xl border border-[#E5D6BC] bg-[#FFFDF9] p-5 space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-[0.14em] text-[#7A614B]">
              Website Section Image Slots (Instant Live Update)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {assignments.map((slot) => {
                const assigned = mediaMap[slot.mediaId];
                return (
                  <div
                    key={slot.slotKey}
                    className="rounded-xl border border-[#E5D6BC] bg-[#FCF7EE] overflow-hidden flex flex-col"
                  >
                    <div className="relative h-36 bg-[#F4EAD6]">
                      {assigned ? (
                        <img
                          src={assigned.url}
                          alt={assigned.altEn}
                          style={{
                            objectPosition: `${assigned.crop.x}% ${assigned.crop.y}%`,
                          }}
                          className={
                            assigned.mimeType === 'image/svg+xml'
                              ? 'w-full h-full object-contain p-3'
                              : 'w-full h-full object-cover'
                          }
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-xs text-[#7A614B]">
                          No Image Assigned
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          handleSaveAssignment({ ...slot, isVisible: !slot.isVisible })
                        }
                        aria-label={`Toggle visibility for ${slot.label}`}
                        className={`absolute top-2 right-2 px-2 py-1 rounded text-[10px] font-semibold ${
                          slot.isVisible
                            ? 'bg-emerald-700 text-white'
                            : 'bg-slate-700 text-white'
                        }`}
                      >
                        {slot.isVisible ? 'Visible' : 'Hidden'}
                      </button>
                    </div>
                    <div className="p-3 space-y-2 flex-1 flex flex-col justify-between">
                      <div>
                        <p className="text-xs font-semibold text-[#2A1400]">{slot.label}</p>
                        <p className="text-[11px] text-[#6D5540]">
                          {slot.dimensionHint || slot.category}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedSlot(slot)}
                        className="w-full rounded-md border border-[#D4B46A] bg-[#FFFDF9] hover:bg-[#F4EAD6] py-1.5 text-xs font-semibold text-[#79131E]"
                      >
                        Replace / Configure Slot
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {draft && onUpdateDraftAndPublish && (
            <>
              {/* Service Cards ("What's Been On Your Mind Lately?") */}
              <div className="rounded-xl border border-[#E5D6BC] bg-[#FFFDF9] p-5 space-y-4">
                <div>
                  <h3 className="text-sm font-semibold uppercase tracking-[0.14em] text-[#7A614B]">
                    What’s Been On Your Mind Lately? — Service Card Images (Instant Live Update)
                  </h3>
                  <p className="text-xs text-[#5C4735] mt-1">
                    Upload or choose an image for any consultation service card below to update the live site right away.
                  </p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {draft.services.map((srv, idx) => {
                    const assigned = mediaMap[srv.imageMediaId];
                    const applyServiceMedia = async (nextMediaId: string) => {
                      const nextServices = [...draft.services];
                      nextServices[idx] = { ...srv, imageMediaId: nextMediaId };
                      await onUpdateDraftAndPublish({ ...draft, services: nextServices });
                      setNotice(`Updated live image for service "${srv.title.en}".`);
                    };
                    return (
                      <div
                        key={srv.id}
                        className="rounded-xl border border-[#E5D6BC] bg-[#FCF7EE] overflow-hidden flex flex-col"
                      >
                        <div className="h-36 bg-[#F4EAD6]">
                          {assigned ? (
                            <img
                              src={assigned.url}
                              alt={assigned.altEn}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-xs text-[#7A614B]">
                              No Image Assigned
                            </div>
                          )}
                        </div>
                        <div className="p-3 space-y-2 flex-1 flex flex-col justify-between">
                          <p className="text-xs font-semibold text-[#2A1400]">
                            #{srv.numberLabel} {srv.title.en}
                          </p>
                          <select
                            aria-label={`Select image for ${srv.title.en}`}
                            value={srv.imageMediaId}
                            disabled={busy}
                            onChange={(e) => applyServiceMedia(e.target.value)}
                            className="w-full rounded-md border border-[#DECBAE] bg-[#FFFDF9] px-2 py-1.5 text-xs text-[#2A1400]"
                          >
                            <option value="">-- Select Image --</option>
                            {mediaLibrary.map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.title}
                              </option>
                            ))}
                          </select>
                          <label className="w-full inline-flex items-center justify-center gap-1.5 rounded-md border border-[#D4B46A] bg-[#FFFDF9] hover:bg-[#F4EAD6] py-1.5 text-xs font-semibold text-[#79131E] cursor-pointer">
                            <Upload className="w-3.5 h-3.5" />
                            <span>{busy ? 'Uploading...' : 'Upload & Replace Image'}</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              disabled={busy}
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                e.target.value = '';
                                if (f) {
                                  handleQuickUploadAndApply(
                                    f,
                                    'services',
                                    `service_${srv.id}`,
                                    applyServiceMedia
                                  );
                                }
                              }}
                            />
                          </label>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Consultation Packages & Process Steps Images */}
              <div className="rounded-xl border border-[#E5D6BC] bg-[#FFFDF9] p-5 space-y-4">
                <h3 className="text-sm font-semibold uppercase tracking-[0.14em] text-[#7A614B]">
                  Consultation Packages & Process Images (Instant Live Update)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {draft.packages.map((pkg, idx) => {
                    const assigned = mediaMap[pkg.imageMediaId];
                    const applyPkgMedia = async (nextMediaId: string) => {
                      const nextPackages = [...draft.packages];
                      nextPackages[idx] = { ...pkg, imageMediaId: nextMediaId };
                      await onUpdateDraftAndPublish({ ...draft, packages: nextPackages });
                      setNotice(`Updated live image for package "${pkg.title.en}".`);
                    };
                    return (
                      <div
                        key={pkg.id}
                        className="rounded-xl border border-[#E5D6BC] bg-[#FCF7EE] overflow-hidden flex flex-col"
                      >
                        <div className="h-32 bg-[#F4EAD6]">
                          {assigned ? (
                            <img
                              src={assigned.url}
                              alt={assigned.altEn}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-xs text-[#7A614B]">
                              No Image
                            </div>
                          )}
                        </div>
                        <div className="p-3 space-y-2 flex-1 flex flex-col justify-between">
                          <p className="text-xs font-semibold text-[#2A1400]">
                            Package: {pkg.title.en}
                          </p>
                          <select
                            aria-label={`Select image for ${pkg.title.en}`}
                            value={pkg.imageMediaId}
                            disabled={busy}
                            onChange={(e) => applyPkgMedia(e.target.value)}
                            className="w-full rounded-md border border-[#DECBAE] bg-[#FFFDF9] px-2 py-1.5 text-xs text-[#2A1400]"
                          >
                            <option value="">-- Select Image --</option>
                            {mediaLibrary.map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.title}
                              </option>
                            ))}
                          </select>
                          <label className="w-full inline-flex items-center justify-center gap-1.5 rounded-md border border-[#D4B46A] bg-[#FFFDF9] hover:bg-[#F4EAD6] py-1.5 text-xs font-semibold text-[#79131E] cursor-pointer">
                            <Upload className="w-3.5 h-3.5" />
                            <span>{busy ? 'Uploading...' : 'Upload & Replace Image'}</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              disabled={busy}
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                e.target.value = '';
                                if (f) {
                                  handleQuickUploadAndApply(
                                    f,
                                    'packages',
                                    `package_${pkg.id}`,
                                    applyPkgMedia
                                  );
                                }
                              }}
                            />
                          </label>
                        </div>
                      </div>
                    );
                  })}

                  {draft.processSteps.map((step, idx) => {
                    const assigned = mediaMap[step.imageMediaId];
                    const applyStepMedia = async (nextMediaId: string) => {
                      const nextSteps = [...draft.processSteps];
                      nextSteps[idx] = { ...step, imageMediaId: nextMediaId };
                      await onUpdateDraftAndPublish({ ...draft, processSteps: nextSteps });
                      setNotice(`Updated live image for step "${step.title.en}".`);
                    };
                    return (
                      <div
                        key={step.id}
                        className="rounded-xl border border-[#E5D6BC] bg-[#FCF7EE] overflow-hidden flex flex-col"
                      >
                        <div className="h-32 bg-[#F4EAD6]">
                          {assigned ? (
                            <img
                              src={assigned.url}
                              alt={assigned.altEn}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-xs text-[#7A614B]">
                              No Image
                            </div>
                          )}
                        </div>
                        <div className="p-3 space-y-2 flex-1 flex flex-col justify-between">
                          <p className="text-xs font-semibold text-[#2A1400]">
                            Step {step.stepNumber}: {step.title.en}
                          </p>
                          <select
                            aria-label={`Select image for Step ${step.stepNumber}`}
                            value={step.imageMediaId}
                            disabled={busy}
                            onChange={(e) => applyStepMedia(e.target.value)}
                            className="w-full rounded-md border border-[#DECBAE] bg-[#FFFDF9] px-2 py-1.5 text-xs text-[#2A1400]"
                          >
                            <option value="">-- Select Image --</option>
                            {mediaLibrary.map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.title}
                              </option>
                            ))}
                          </select>
                          <label className="w-full inline-flex items-center justify-center gap-1.5 rounded-md border border-[#D4B46A] bg-[#FFFDF9] hover:bg-[#F4EAD6] py-1.5 text-xs font-semibold text-[#79131E] cursor-pointer">
                            <Upload className="w-3.5 h-3.5" />
                            <span>{busy ? 'Uploading...' : 'Upload & Replace Image'}</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              disabled={busy}
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                e.target.value = '';
                                if (f) {
                                  handleQuickUploadAndApply(
                                    f,
                                    'process',
                                    `process_${step.id}`,
                                    applyStepMedia
                                  );
                                }
                              }}
                            />
                          </label>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </>
      )}

      {/* Search & Category Filter Bar */}
      <div className="rounded-xl border border-[#E5D6BC] bg-[#FFFDF9] p-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#7A614B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search images by title, alt text, or section..."
              className="w-full rounded-lg border border-[#DECBAE] bg-[#FCF7EE] pl-9 pr-3 py-2 text-sm text-[#2A1400] focus:border-[#79131E] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {CATEGORY_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategoryFilter(tab.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                categoryFilter === tab.id
                  ? 'bg-[#79131E] text-[#FCF7EE]'
                  : 'bg-[#F4EAD6] text-[#4A321F] hover:bg-[#EADBC1]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Media Library Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filteredMedia.map((asset) => (
          <article
            key={asset.id}
            className="rounded-xl border border-[#E5D6BC] bg-[#FFFDF9] overflow-hidden flex flex-col"
          >
            <div className="relative h-44 bg-[#F4EAD6] overflow-hidden">
              <img
                src={asset.url}
                alt={asset.altEn}
                style={{
                  objectPosition: `${asset.crop.x}% ${asset.crop.y}%`,
                  transform: asset.crop.zoom > 1 ? `scale(${asset.crop.zoom})` : undefined,
                }}
                className="w-full h-full object-cover"
              />
              {!asset.isActive && (
                <div className="absolute inset-0 bg-black/50 flex items-center justify-center text-white text-xs font-semibold">
                  Disabled
                </div>
              )}
              {asset.mobileUrl && asset.mobileUrl !== asset.url && (
                <span className="absolute bottom-2 left-2 rounded bg-black/70 px-2 py-0.5 text-[10px] text-white">
                  + Mobile Variant
                </span>
              )}
            </div>

            <div className="p-3.5 space-y-2.5 flex-1 flex flex-col justify-between">
              <div>
                <h4 className="text-xs font-semibold text-[#2A1400] truncate">{asset.title}</h4>
                <p className="text-[11px] text-[#6D5540] truncate">
                  {asset.category} · {asset.width ? `${asset.width}×${asset.height}` : asset.mimeType}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {onSelectForSlot && (
                  <button
                    type="button"
                    onClick={() => onSelectForSlot(asset.id)}
                    className="flex-1 inline-flex items-center justify-center gap-1 rounded bg-[#79131E] px-2.5 py-1.5 text-[11px] font-semibold text-white"
                  >
                    <Check className="w-3 h-3" />
                    <span>Select</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setEditingAsset(asset);
                    setReplaceFile(null);
                    setReplaceMobileFile(null);
                    setReplacePreviewUrl(null);
                  }}
                  className="inline-flex items-center gap-1 rounded border border-[#DECBAE] bg-[#FCF7EE] px-2.5 py-1.5 text-[11px] font-medium text-[#2A1400] hover:border-[#79131E]"
                >
                  <Crop className="w-3 h-3" />
                  <span>Edit / Replace</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await fetch(`/api/admin/media/${asset.id}`, {
                      method: 'PUT',
                      headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${token}`,
                      },
                      body: JSON.stringify({ isActive: !asset.isActive }),
                    });
                    await onRefresh();
                  }}
                  aria-label={`Toggle active status for ${asset.title}`}
                  className="p-1.5 rounded border border-[#DECBAE] text-[#5C4735] hover:text-[#79131E]"
                >
                  {asset.isActive ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => handleRequestDelete(asset)}
                  aria-label={`Delete ${asset.title}`}
                  className="p-1.5 rounded border border-[#DECBAE] text-[#79131E] hover:bg-[#79131E]/10"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* UPLOAD MODAL */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-xl rounded-2xl bg-[#FCF7EE] border border-[#D4B46A] shadow-2xl overflow-hidden my-6">
            <div className="bg-[#79131E] px-6 py-4 flex items-center justify-between text-[#FCF7EE]">
              <h3 className="font-display text-2xl">Upload Image to Media Library</h3>
              <button type="button" onClick={() => setShowUploadModal(false)} aria-label="Close">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleUploadSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">Desktop Image *</label>
                  <input
                    type="file"
                    accept="image/*"
                    required
                    onChange={(e) => {
                      const f = e.target.files?.[0] || null;
                      setUploadFile(f);
                      if (f) {
                        setUploadPreviewUrl(URL.createObjectURL(f));
                        if (!uploadTitle) setUploadTitle(f.name.replace(/\.[^.]+$/, ''));
                      }
                    }}
                    className="w-full text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Mobile-Specific Override (Optional)
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setUploadMobileFile(e.target.files?.[0] || null)}
                    className="w-full text-xs"
                  />
                </div>
              </div>

              {uploadPreviewUrl && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center rounded-xl border border-[#E5D6BC] bg-[#FFFDF9] p-3">
                  <div className="h-40 rounded-lg overflow-hidden bg-[#F4EAD6]">
                    <img
                      src={uploadPreviewUrl}
                      alt="Preview"
                      style={{
                        objectPosition: `${uploadCrop.x}% ${uploadCrop.y}%`,
                        transform: `scale(${uploadCrop.zoom})`,
                      }}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="space-y-2 text-xs">
                    <label className="block">
                      Focal X ({uploadCrop.x}%)
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={uploadCrop.x}
                        onChange={(e) =>
                          setUploadCrop({ ...uploadCrop, x: Number(e.target.value) })
                        }
                        className="w-full"
                      />
                    </label>
                    <label className="block">
                      Focal Y ({uploadCrop.y}%)
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={uploadCrop.y}
                        onChange={(e) =>
                          setUploadCrop({ ...uploadCrop, y: Number(e.target.value) })
                        }
                        className="w-full"
                      />
                    </label>
                    <label className="block">
                      Crop Zoom ({uploadCrop.zoom.toFixed(1)}x)
                      <input
                        type="range"
                        min={1}
                        max={2.2}
                        step={0.1}
                        value={uploadCrop.zoom}
                        onChange={(e) =>
                          setUploadCrop({ ...uploadCrop, zoom: Number(e.target.value) })
                        }
                        className="w-full"
                      />
                    </label>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Image Title</label>
                  <input
                    type="text"
                    required
                    value={uploadTitle}
                    onChange={(e) => setUploadTitle(e.target.value)}
                    className="w-full rounded-lg border border-[#DECBAE] bg-[#FFFDF9] px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Website Section Category</label>
                  <select
                    value={uploadCategory}
                    onChange={(e) => setUploadCategory(e.target.value as ImageCategory)}
                    className="w-full rounded-lg border border-[#DECBAE] bg-[#FFFDF9] px-3 py-2 text-xs"
                  >
                    {CATEGORY_TABS.filter((c) => c.id !== 'all').map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Alt Text (Hindi)</label>
                  <input
                    type="text"
                    value={uploadAltHi}
                    onChange={(e) => setUploadAltHi(e.target.value)}
                    placeholder="हिंदी विवरण"
                    className="w-full rounded-lg border border-[#DECBAE] bg-[#FFFDF9] px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Alt Text (English)</label>
                  <input
                    type="text"
                    value={uploadAltEn}
                    onChange={(e) => setUploadAltEn(e.target.value)}
                    placeholder="English alt text"
                    className="w-full rounded-lg border border-[#DECBAE] bg-[#FFFDF9] px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={convertWebP}
                  onChange={(e) => setConvertWebP(e.target.checked)}
                />
                <span>Optimize & convert to modern WebP format (applies crop automatically)</span>
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  className="rounded-lg border border-[#DECBAE] px-4 py-2 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-lg bg-[#79131E] px-5 py-2 text-xs font-semibold text-white"
                >
                  {busy ? 'Uploading...' : 'Save & Upload'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT / CROP / REPLACE MODAL */}
      {editingAsset && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-xl rounded-2xl bg-[#FCF7EE] border border-[#D4B46A] shadow-2xl overflow-hidden my-6">
            <div className="bg-[#79131E] px-6 py-4 flex items-center justify-between text-[#FCF7EE]">
              <h3 className="font-display text-2xl">Edit, Crop & Replace Image</h3>
              <button type="button" onClick={() => setEditingAsset(null)} aria-label="Close">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveEditAsset} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center rounded-xl border border-[#E5D6BC] bg-[#FFFDF9] p-3">
                <div className="h-44 rounded-lg overflow-hidden bg-[#F4EAD6]">
                  <img
                    src={replacePreviewUrl || editingAsset.url}
                    alt={editingAsset.altEn}
                    style={{
                      objectPosition: `${editingAsset.crop.x}% ${editingAsset.crop.y}%`,
                      transform: `scale(${editingAsset.crop.zoom})`,
                    }}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="space-y-2 text-xs">
                  <label className="block">
                    Focal X ({editingAsset.crop.x}%)
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={editingAsset.crop.x}
                      onChange={(e) =>
                        setEditingAsset({
                          ...editingAsset,
                          crop: { ...editingAsset.crop, x: Number(e.target.value) },
                        })
                      }
                      className="w-full"
                    />
                  </label>
                  <label className="block">
                    Focal Y ({editingAsset.crop.y}%)
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={editingAsset.crop.y}
                      onChange={(e) =>
                        setEditingAsset({
                          ...editingAsset,
                          crop: { ...editingAsset.crop, y: Number(e.target.value) },
                        })
                      }
                      className="w-full"
                    />
                  </label>
                  <label className="block">
                    Zoom ({editingAsset.crop.zoom.toFixed(1)}x)
                    <input
                      type="range"
                      min={1}
                      max={2.4}
                      step={0.1}
                      value={editingAsset.crop.zoom}
                      onChange={(e) =>
                        setEditingAsset({
                          ...editingAsset,
                          crop: { ...editingAsset.crop, zoom: Number(e.target.value) },
                        })
                      }
                      className="w-full"
                    />
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    <RefreshCw className="w-3 h-3 inline mr-1" />
                    Replace Desktop File
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const f = e.target.files?.[0] || null;
                      setReplaceFile(f);
                      if (f) setReplacePreviewUrl(URL.createObjectURL(f));
                    }}
                    className="w-full text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Replace Mobile Variant
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setReplaceMobileFile(e.target.files?.[0] || null)}
                    className="w-full text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Title</label>
                  <input
                    type="text"
                    value={editingAsset.title}
                    onChange={(e) => setEditingAsset({ ...editingAsset, title: e.target.value })}
                    className="w-full rounded-lg border border-[#DECBAE] bg-[#FFFDF9] px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Category</label>
                  <select
                    value={editingAsset.category}
                    onChange={(e) =>
                      setEditingAsset({
                        ...editingAsset,
                        category: e.target.value as ImageCategory,
                      })
                    }
                    className="w-full rounded-lg border border-[#DECBAE] bg-[#FFFDF9] px-3 py-2 text-xs"
                  >
                    {CATEGORY_TABS.filter((c) => c.id !== 'all').map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Alt Text (Hindi)</label>
                  <input
                    type="text"
                    value={editingAsset.altHi}
                    onChange={(e) => setEditingAsset({ ...editingAsset, altHi: e.target.value })}
                    className="w-full rounded-lg border border-[#DECBAE] bg-[#FFFDF9] px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Alt Text (English)</label>
                  <input
                    type="text"
                    value={editingAsset.altEn}
                    onChange={(e) => setEditingAsset({ ...editingAsset, altEn: e.target.value })}
                    className="w-full rounded-lg border border-[#DECBAE] bg-[#FFFDF9] px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Description (Hindi)</label>
                  <input
                    type="text"
                    value={editingAsset.descriptionHi}
                    onChange={(e) =>
                      setEditingAsset({ ...editingAsset, descriptionHi: e.target.value })
                    }
                    className="w-full rounded-lg border border-[#DECBAE] bg-[#FFFDF9] px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Description (English)</label>
                  <input
                    type="text"
                    value={editingAsset.descriptionEn}
                    onChange={(e) =>
                      setEditingAsset({ ...editingAsset, descriptionEn: e.target.value })
                    }
                    className="w-full rounded-lg border border-[#DECBAE] bg-[#FFFDF9] px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingAsset(null)}
                  className="rounded-lg border border-[#DECBAE] px-4 py-2 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-lg bg-[#79131E] px-5 py-2 text-xs font-semibold text-white"
                >
                  {busy ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SLOT ASSIGNMENT PICKER MODAL */}
      {selectedSlot && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-2xl rounded-2xl bg-[#FCF7EE] border border-[#D4B46A] shadow-2xl overflow-hidden my-6">
            <div className="bg-[#79131E] px-6 py-4 flex items-center justify-between text-[#FCF7EE]">
              <h3 className="font-display text-2xl">Assign Image: {selectedSlot.label}</h3>
              <button type="button" onClick={() => setSelectedSlot(null)} aria-label="Close">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">Desktop Image</label>
                  <select
                    value={selectedSlot.mediaId}
                    onChange={(e) => {
                      const nextMediaId = e.target.value;
                      setSelectedSlot({
                        ...selectedSlot,
                        mediaId: nextMediaId,
                        mobileMediaId:
                          selectedSlot.mobileMediaId === selectedSlot.mediaId
                            ? undefined
                            : selectedSlot.mobileMediaId,
                      });
                    }}
                    className="w-full rounded-lg border border-[#DECBAE] bg-[#FFFDF9] px-3 py-2 text-xs"
                  >
                    {mediaLibrary.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.title} ({m.category})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Mobile Image Override</label>
                  <select
                    value={selectedSlot.mobileMediaId || ''}
                    onChange={(e) =>
                      setSelectedSlot({
                        ...selectedSlot,
                        mobileMediaId: e.target.value || undefined,
                      })
                    }
                    className="w-full rounded-lg border border-[#DECBAE] bg-[#FFFDF9] px-3 py-2 text-xs"
                  >
                    <option value="">Same as Desktop</option>
                    {mediaLibrary.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.title} ({m.category})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-60 overflow-y-auto p-1">
                {mediaLibrary.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() =>
                      setSelectedSlot({
                        ...selectedSlot,
                        mediaId: m.id,
                        mobileMediaId:
                          selectedSlot.mobileMediaId === selectedSlot.mediaId
                            ? undefined
                            : selectedSlot.mobileMediaId,
                      })
                    }
                    className={`rounded-lg overflow-hidden border-2 text-left ${
                      selectedSlot.mediaId === m.id
                        ? 'border-[#79131E]'
                        : 'border-transparent hover:border-[#D4B46A]'
                    }`}
                  >
                    <img src={m.url} alt={m.altEn} className="w-full h-20 object-cover" />
                    <span className="block px-1.5 py-1 text-[10px] truncate bg-[#FFFDF9]">
                      {m.title}
                    </span>
                  </button>
                ))}
              </div>

              <div className="rounded-xl border border-[#E5D6BC] bg-[#FFFDF9] p-3 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-medium text-[#5C4735]">
                  Want to upload a brand-new file directly into this slot?
                </span>
                <label className="inline-flex items-center gap-1.5 rounded-lg bg-[#79131E] hover:bg-[#5E0D16] px-3.5 py-2 text-xs font-semibold text-white cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{busy ? 'Uploading...' : 'Upload New Image & Assign Now'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={busy}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = '';
                      if (f) {
                        handleQuickUploadAndApply(
                          f,
                          selectedSlot.category,
                          selectedSlot.slotKey,
                          async (mediaId) => {
                            await handleSaveAssignment({
                              ...selectedSlot,
                              mediaId,
                              mobileMediaId: undefined,
                            });
                          }
                        );
                      }
                    }}
                  />
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedSlot(null)}
                  className="rounded-lg border border-[#DECBAE] px-4 py-2 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleSaveAssignment(selectedSlot)}
                  className="rounded-lg bg-[#79131E] px-5 py-2 text-xs font-semibold text-white"
                >
                  {busy ? 'Saving...' : 'Save Slot Assignment'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#FCF7EE] border border-[#D4B46A] p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 text-[#79131E]">
              <ImageIcon className="w-6 h-6" />
              <h3 className="font-display text-2xl">Confirm Image Deletion</h3>
            </div>
            <p className="text-xs text-[#3C2816]">
              Are you sure you want to delete <strong>{deleteTarget.asset.title}</strong>?
            </p>
            {deleteTarget.usages.length > 0 && (
              <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900 space-y-1">
                <p className="font-semibold">This image is currently assigned to:</p>
                <ul className="list-disc pl-4">
                  {deleteTarget.usages.map((u) => (
                    <li key={u}>{u}</li>
                  ))}
                </ul>
                <p className="pt-1">
                  Deleting it will trigger safe fallback visuals until you assign a replacement.
                </p>
              </div>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-lg border border-[#DECBAE] px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="rounded-lg bg-[#79131E] px-4 py-2 text-xs font-semibold text-white"
              >
                Delete Image
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
