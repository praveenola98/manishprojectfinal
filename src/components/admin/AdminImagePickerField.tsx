import { useState } from 'react';
import { Image as ImageIcon, Upload } from 'lucide-react';
import type { ImageCategory, LocalizedText, MediaAsset } from '../../types/cms';

interface BilingualInputProps {
  label: string;
  value: LocalizedText;
  onChange: (next: LocalizedText) => void;
  multiline?: boolean;
}

export function BilingualInput({ label, value, onChange, multiline = false }: BilingualInputProps) {
  return (
    <div className="space-y-1.5">
      <span className="block text-xs font-semibold text-[#2A1400]">{label}</span>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
        <div>
          <label className="block text-[10px] uppercase tracking-wider text-[#7A614B] mb-0.5">
            हिन्दी (Hindi)
          </label>
          {multiline ? (
            <textarea
              rows={2}
              value={value.hi}
              onChange={(e) => onChange({ ...value, hi: e.target.value })}
              className="w-full rounded-lg border border-[#DECBAE] bg-[#FFFDF9] px-3 py-2 text-xs text-[#2A1400] focus:border-[#79131E] focus:outline-none"
            />
          ) : (
            <input
              type="text"
              value={value.hi}
              onChange={(e) => onChange({ ...value, hi: e.target.value })}
              className="w-full rounded-lg border border-[#DECBAE] bg-[#FFFDF9] px-3 py-2 text-xs text-[#2A1400] focus:border-[#79131E] focus:outline-none"
            />
          )}
        </div>
        <div>
          <label className="block text-[10px] uppercase tracking-wider text-[#7A614B] mb-0.5">
            English
          </label>
          {multiline ? (
            <textarea
              rows={2}
              value={value.en}
              onChange={(e) => onChange({ ...value, en: e.target.value })}
              className="w-full rounded-lg border border-[#DECBAE] bg-[#FFFDF9] px-3 py-2 text-xs text-[#2A1400] focus:border-[#79131E] focus:outline-none"
            />
          ) : (
            <input
              type="text"
              value={value.en}
              onChange={(e) => onChange({ ...value, en: e.target.value })}
              className="w-full rounded-lg border border-[#DECBAE] bg-[#FFFDF9] px-3 py-2 text-xs text-[#2A1400] focus:border-[#79131E] focus:outline-none"
            />
          )}
        </div>
      </div>
    </div>
  );
}

interface MediaSelectorFieldProps {
  label: string;
  mediaId: string;
  mediaLibrary: MediaAsset[];
  categoryHint: ImageCategory;
  token: string;
  onChange: (nextMediaId: string) => void;
  onUploaded: () => Promise<void>;
}

export function MediaSelectorField({
  label,
  mediaId,
  mediaLibrary,
  categoryHint,
  token,
  onChange,
  onUploaded,
}: MediaSelectorFieldProps) {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const selected = mediaLibrary.find((m) => m.id === mediaId);

  const handleQuickUpload = async (file: File) => {
    setUploading(true);
    setUploadError(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('title', file.name.replace(/\.[^.]+$/, ''));
      fd.append('category', categoryHint);
      fd.append('sectionKey', categoryHint);
      const res = await fetch('/api/admin/media/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      });
      const data = await res.json();
      if (!res.ok || !data.asset) {
        setUploadError(data.error || 'Could not upload image.');
        return;
      }
      onChange(data.asset.id);
      await onUploaded();
    } catch {
      setUploadError('Network error while uploading image.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="rounded-xl border border-[#E5D6BC] bg-[#FCF7EE] p-3 space-y-2">
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="w-20 h-16 rounded-lg overflow-hidden bg-[#F4EAD6] border border-[#DECBAE] shrink-0 flex items-center justify-center">
          {selected ? (
            <img src={selected.url} alt={selected.altEn} className="w-full h-full object-cover" />
          ) : (
            <ImageIcon className="w-5 h-5 text-[#7A614B]" />
          )}
        </div>
        <div className="flex-1 space-y-1.5 min-w-0">
          <span className="block text-xs font-semibold text-[#2A1400]">{label}</span>
          <select
            value={mediaId}
            onChange={(e) => onChange(e.target.value)}
            className="w-full rounded-lg border border-[#DECBAE] bg-[#FFFDF9] px-2.5 py-1.5 text-xs text-[#2A1400]"
          >
            <option value="">-- Select Image from Media Library --</option>
            {mediaLibrary.map((m) => (
              <option key={m.id} value={m.id}>
                {m.title} ({m.category})
              </option>
            ))}
          </select>
        </div>
        <label className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4B46A] bg-[#FFFDF9] hover:bg-[#F4EAD6] px-3 py-2 text-xs font-semibold text-[#79131E] cursor-pointer shrink-0">
          <Upload className="w-3.5 h-3.5" />
          <span>{uploading ? 'Uploading...' : 'Quick Upload'}</span>
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (f) handleQuickUpload(f);
            }}
          />
        </label>
      </div>
      {uploadError && <p className="text-[11px] font-medium text-[#79131E]">{uploadError}</p>}
    </div>
  );
}
