import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';
import type {
  FaqItem,
  MediaAsset,
  MediaCoverageItem,
  PackageItem,
  ProcessStepItem,
  PublicAppearanceItem,
  ServiceItem,
  SiteContentBundle,
  TestimonialItem,
} from '../../types/cms';
import { formatInrPrice, sanitizeExternalUrl } from '../../utils/cmsValidation';
import { BilingualInput, MediaSelectorField } from './AdminImagePickerField';

interface CollectionEditorProps {
  draft: SiteContentBundle;
  mediaLibrary: MediaAsset[];
  token: string;
  onChange: (next: SiteContentBundle) => void;
  onRefreshMedia: () => Promise<void>;
}

function moveItem<T>(list: T[], index: number, dir: -1 | 1): T[] {
  const target = index + dir;
  if (target < 0 || target >= list.length) return list;
  const copy = [...list];
  const [item] = copy.splice(index, 1);
  copy.splice(target, 0, item);
  return copy.map((el, i) =>
    typeof el === 'object' && el !== null && 'displayOrder' in el
      ? { ...el, displayOrder: i + 1 }
      : el
  );
}

function pickDefaultPhoto(mediaLibrary: MediaAsset[], preferredCategory: string): string {
  return (
    mediaLibrary.find(
      (m) => m.category === preferredCategory && m.isActive && !m.url.endsWith('.svg')
    )?.id ||
    mediaLibrary.find(
      (m) => m.isActive && !m.id.includes('logo') && !m.url.endsWith('.svg')
    )?.id ||
    mediaLibrary[0]?.id ||
    ''
  );
}

export function ServicesEditor({
  draft,
  mediaLibrary,
  token,
  onChange,
  onRefreshMedia,
}: CollectionEditorProps) {
  const addService = () => {
    const nextNum = String(draft.services.length + 1).padStart(2, '0');
    const item: ServiceItem = {
      id: `srv-${Date.now()}`,
      numberLabel: nextNum,
      title: { hi: 'नया परामर्श विषय', en: 'New Consultation Topic' },
      description: {
        hi: 'इस विषय से संबंधित प्रश्न पूछें।',
        en: 'Ask questions related to this area of your life.',
      },
      ctaText: { hi: 'इस पर पूछें', en: 'Ask about this' },
      imageMediaId: pickDefaultPhoto(mediaLibrary, 'services'),
      displayOrder: draft.services.length + 1,
      isActive: true,
    };
    onChange({ ...draft, services: [...draft.services, item] });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl text-[#111629]">Services Manager</h2>
          <p className="text-sm text-[#5C4735]">
            Add unlimited consultation services, edit bilingual copy, assign images, reorder, or toggle visibility.
          </p>
        </div>
        <button
          type="button"
          onClick={addService}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#79131E] px-4 py-2 text-xs font-semibold text-white shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add Service</span>
        </button>
      </div>

      <div className="rounded-xl border border-[#E5D6BC] bg-[#FFFDF9] p-5 space-y-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#7A614B]">
          Section Header Copy
        </h3>
        <BilingualInput
          label="Eyebrow"
          value={draft.settings.servicesHeader.eyebrow}
          onChange={(v) =>
            onChange({
              ...draft,
              settings: {
                ...draft.settings,
                servicesHeader: { ...draft.settings.servicesHeader, eyebrow: v },
              },
            })
          }
        />
        <BilingualInput
          label="Headline Start"
          value={draft.settings.servicesHeader.headlineStart}
          onChange={(v) =>
            onChange({
              ...draft,
              settings: {
                ...draft.settings,
                servicesHeader: { ...draft.settings.servicesHeader, headlineStart: v },
              },
            })
          }
        />
        <BilingualInput
          label="Headline Accent"
          value={draft.settings.servicesHeader.headlineAccent}
          onChange={(v) =>
            onChange({
              ...draft,
              settings: {
                ...draft.settings,
                servicesHeader: { ...draft.settings.servicesHeader, headlineAccent: v },
              },
            })
          }
        />
        <BilingualInput
          label="Description"
          multiline
          value={draft.settings.servicesHeader.description}
          onChange={(v) =>
            onChange({
              ...draft,
              settings: {
                ...draft.settings,
                servicesHeader: { ...draft.settings.servicesHeader, description: v },
              },
            })
          }
        />
      </div>

      <div className="space-y-4">
        {draft.services.map((srv, idx) => (
          <div
            key={srv.id}
            className="rounded-xl border border-[#E5D6BC] bg-[#FFFDF9] p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="font-display text-xl font-bold text-[#79131E]">
                  #{srv.numberLabel}
                </span>
                <strong className="text-sm text-[#2A1400]">{srv.title.en}</strong>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    onChange({ ...draft, services: moveItem(draft.services, idx, -1) })
                  }
                  aria-label="Move up"
                  className="p-1.5 rounded border border-[#DECBAE]"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChange({ ...draft, services: moveItem(draft.services, idx, 1) })
                  }
                  aria-label="Move down"
                  className="p-1.5 rounded border border-[#DECBAE]"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = [...draft.services];
                    next[idx] = { ...srv, isActive: !srv.isActive };
                    onChange({ ...draft, services: next });
                  }}
                  className={`px-2.5 py-1 rounded text-xs font-semibold inline-flex items-center gap-1 ${
                    srv.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {srv.isActive ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                  <span>{srv.isActive ? 'Active' : 'Hidden'}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...draft,
                      services: draft.services.filter((s) => s.id !== srv.id),
                    })
                  }
                  aria-label={`Delete ${srv.title.en}`}
                  className="p-1.5 rounded border border-[#DECBAE] text-[#79131E] hover:bg-[#79131E]/10"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Number Label</label>
                <input
                  type="text"
                  value={srv.numberLabel}
                  onChange={(e) => {
                    const next = [...draft.services];
                    next[idx] = { ...srv, numberLabel: e.target.value };
                    onChange({ ...draft, services: next });
                  }}
                  className="w-full rounded-lg border border-[#DECBAE] px-3 py-2 text-xs"
                />
              </div>
              <div className="md:col-span-3">
                <BilingualInput
                  label="Service Title"
                  value={srv.title}
                  onChange={(v) => {
                    const next = [...draft.services];
                    next[idx] = { ...srv, title: v };
                    onChange({ ...draft, services: next });
                  }}
                />
              </div>
            </div>

            <BilingualInput
              label="Service Description"
              multiline
              value={srv.description}
              onChange={(v) => {
                const next = [...draft.services];
                next[idx] = { ...srv, description: v };
                onChange({ ...draft, services: next });
              }}
            />

            <BilingualInput
              label="CTA Button Label"
              value={srv.ctaText}
              onChange={(v) => {
                const next = [...draft.services];
                next[idx] = { ...srv, ctaText: v };
                onChange({ ...draft, services: next });
              }}
            />

            <MediaSelectorField
              label="Service Card Image"
              mediaId={srv.imageMediaId}
              mediaLibrary={mediaLibrary}
              categoryHint="services"
              token={token}
              onUploaded={onRefreshMedia}
              onChange={(mediaId) => {
                const next = [...draft.services];
                next[idx] = { ...srv, imageMediaId: mediaId };
                onChange({ ...draft, services: next });
              }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

export function PackagesEditor({
  draft,
  mediaLibrary,
  token,
  onChange,
  onRefreshMedia,
}: CollectionEditorProps) {
  const addPackage = () => {
    const pkg: PackageItem = {
      id: `pkg-${Date.now()}`,
      slug: `custom-${Date.now()}`,
      title: { hi: 'विशेष परामर्श', en: 'Custom consultation' },
      subtitle: { hi: 'व्यक्तिगत सत्र विवरण', en: 'Personal consultation session' },
      coverageHeading: { hi: 'हम क्या चर्चा करेंगे', en: 'What we’ll cover' },
      featuresHi: ['आपकी कुंडली के संदर्भ में चर्चा'],
      featuresEn: ['Personal reading around your chart'],
      durationLabel: { hi: '30 मिनट', en: '30 minutes' },
      modeLabel: { hi: 'ऑनलाइन', en: 'Online' },
      priceInr: 18000,
      priceDisplay: '₹18,000',
      ctaText: { hi: 'इसके बारे में पूछें', en: 'Ask about this' },
      imageMediaId: pickDefaultPhoto(mediaLibrary, 'astrologer'),
      layoutVariant: 'compact',
      displayOrder: draft.packages.length + 1,
      isActive: true,
    };
    onChange({ ...draft, packages: [...draft.packages, pkg] });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl text-[#111629]">Consultation Packages</h2>
          <p className="text-sm text-[#5C4735]">
            Edit Audio, Video, One-to-One, or add new packages with live database pricing and features.
          </p>
        </div>
        <button
          type="button"
          onClick={addPackage}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#79131E] px-4 py-2 text-xs font-semibold text-white shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add Package</span>
        </button>
      </div>

      <div className="space-y-5">
        {draft.packages.map((pkg, idx) => (
          <div
            key={pkg.id}
            className="rounded-xl border border-[#E5D6BC] bg-[#FFFDF9] p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <strong className="font-display text-2xl text-[#58131A]">{pkg.title.en}</strong>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const next = [...draft.packages];
                    next[idx] = { ...pkg, isActive: !pkg.isActive };
                    onChange({ ...draft, packages: next });
                  }}
                  className={`px-2.5 py-1 rounded text-xs font-semibold ${
                    pkg.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {pkg.isActive ? 'Enabled' : 'Disabled'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...draft,
                      packages: draft.packages.filter((p) => p.id !== pkg.id),
                    })
                  }
                  aria-label={`Delete ${pkg.title.en}`}
                  className="p-1.5 rounded border border-[#DECBAE] text-[#79131E]"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <BilingualInput
              label="Package Title"
              value={pkg.title}
              onChange={(v) => {
                const next = [...draft.packages];
                next[idx] = { ...pkg, title: v };
                onChange({ ...draft, packages: next });
              }}
            />

            <BilingualInput
              label="Subtitle"
              value={pkg.subtitle}
              onChange={(v) => {
                const next = [...draft.packages];
                next[idx] = { ...pkg, subtitle: v };
                onChange({ ...draft, packages: next });
              }}
            />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Price (INR Number)</label>
                <input
                  type="number"
                  value={pkg.priceInr}
                  onChange={(e) => {
                    const num = Number(e.target.value || 0);
                    const next = [...draft.packages];
                    next[idx] = {
                      ...pkg,
                      priceInr: num,
                      priceDisplay: formatInrPrice(num),
                    };
                    onChange({ ...draft, packages: next });
                  }}
                  className="w-full rounded-lg border border-[#DECBAE] px-3 py-2 text-xs tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Card Layout Variant</label>
                <select
                  value={pkg.layoutVariant}
                  onChange={(e) => {
                    const next = [...draft.packages];
                    next[idx] = {
                      ...pkg,
                      layoutVariant: e.target.value as 'compact' | 'featured',
                    };
                    onChange({ ...draft, packages: next });
                  }}
                  className="w-full rounded-lg border border-[#DECBAE] px-3 py-2 text-xs"
                >
                  <option value="compact">Compact (Left Column)</option>
                  <option value="featured">Featured (Right Tall Card)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Displayed Price</label>
                <input
                  type="text"
                  value={pkg.priceDisplay}
                  onChange={(e) => {
                    const next = [...draft.packages];
                    next[idx] = { ...pkg, priceDisplay: e.target.value };
                    onChange({ ...draft, packages: next });
                  }}
                  className="w-full rounded-lg border border-[#DECBAE] px-3 py-2 text-xs tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <BilingualInput
                label="Duration Label"
                value={pkg.durationLabel}
                onChange={(v) => {
                  const next = [...draft.packages];
                  next[idx] = { ...pkg, durationLabel: v };
                  onChange({ ...draft, packages: next });
                }}
              />
              <BilingualInput
                label="Mode Label"
                value={pkg.modeLabel}
                onChange={(v) => {
                  const next = [...draft.packages];
                  next[idx] = { ...pkg, modeLabel: v };
                  onChange({ ...draft, packages: next });
                }}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Features (Hindi — one per line)
                </label>
                <textarea
                  rows={3}
                  value={pkg.featuresHi.join('\n')}
                  onChange={(e) => {
                    const next = [...draft.packages];
                    next[idx] = {
                      ...pkg,
                      featuresHi: e.target.value.split('\n').filter(Boolean),
                    };
                    onChange({ ...draft, packages: next });
                  }}
                  className="w-full rounded-lg border border-[#DECBAE] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Features (English — one per line)
                </label>
                <textarea
                  rows={3}
                  value={pkg.featuresEn.join('\n')}
                  onChange={(e) => {
                    const next = [...draft.packages];
                    next[idx] = {
                      ...pkg,
                      featuresEn: e.target.value.split('\n').filter(Boolean),
                    };
                    onChange({ ...draft, packages: next });
                  }}
                  className="w-full rounded-lg border border-[#DECBAE] px-3 py-2 text-xs"
                />
              </div>
            </div>

            <BilingualInput
              label="CTA Button Text"
              value={pkg.ctaText}
              onChange={(v) => {
                const next = [...draft.packages];
                next[idx] = { ...pkg, ctaText: v };
                onChange({ ...draft, packages: next });
              }}
            />

            <MediaSelectorField
              label="Package Image"
              mediaId={pkg.imageMediaId}
              mediaLibrary={mediaLibrary}
              categoryHint="packages"
              token={token}
              onUploaded={onRefreshMedia}
              onChange={(mediaId) => {
                const next = [...draft.packages];
                next[idx] = { ...pkg, imageMediaId: mediaId };
                onChange({ ...draft, packages: next });
              }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

export function ProcessStepsEditor({
  draft,
  mediaLibrary,
  token,
  onChange,
  onRefreshMedia,
}: CollectionEditorProps) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-3xl text-[#111629]">Consultation Process Steps</h2>
        <p className="text-sm text-[#5C4735]">
          Edit step numbers, headings, descriptions, images, and display order.
        </p>
      </div>

      <div className="space-y-4">
        {draft.processSteps.map((step, idx) => (
          <div
            key={step.id}
            className="rounded-xl border border-[#E5D6BC] bg-[#FFFDF9] p-5 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <strong className="font-display text-xl text-[#79131E]">
                Step {step.stepNumber}: {step.title.en}
              </strong>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    onChange({ ...draft, processSteps: moveItem(draft.processSteps, idx, -1) })
                  }
                  className="p-1.5 rounded border border-[#DECBAE]"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChange({ ...draft, processSteps: moveItem(draft.processSteps, idx, 1) })
                  }
                  className="p-1.5 rounded border border-[#DECBAE]"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Step Number</label>
                <input
                  type="text"
                  value={step.stepNumber}
                  onChange={(e) => {
                    const next = [...draft.processSteps];
                    next[idx] = { ...step, stepNumber: e.target.value };
                    onChange({ ...draft, processSteps: next });
                  }}
                  className="w-full rounded-lg border border-[#DECBAE] px-3 py-2 text-xs"
                />
              </div>
              <div className="md:col-span-3">
                <BilingualInput
                  label="Step Heading"
                  value={step.title}
                  onChange={(v) => {
                    const next = [...draft.processSteps];
                    next[idx] = { ...step, title: v };
                    onChange({ ...draft, processSteps: next });
                  }}
                />
              </div>
            </div>

            <BilingualInput
              label="Step Description"
              multiline
              value={step.description}
              onChange={(v) => {
                const next = [...draft.processSteps];
                next[idx] = { ...step, description: v };
                onChange({ ...draft, processSteps: next });
              }}
            />

            <MediaSelectorField
              label="Step Illustration / Photo"
              mediaId={step.imageMediaId}
              mediaLibrary={mediaLibrary}
              categoryHint="process"
              token={token}
              onUploaded={onRefreshMedia}
              onChange={(mediaId) => {
                const next = [...draft.processSteps];
                next[idx] = { ...step, imageMediaId: mediaId };
                onChange({ ...draft, processSteps: next });
              }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

export function AppearancesEditor({
  draft,
  mediaLibrary,
  token,
  onChange,
  onRefreshMedia,
}: CollectionEditorProps) {
  const addItem = () => {
    const item: PublicAppearanceItem = {
      id: `app-${Date.now()}`,
      caption: { hi: 'सार्वजनिक कार्यक्रम', en: 'Public Appearance Event' },
      eventLocation: { hi: 'जयपुर', en: 'Jaipur' },
      imageMediaId: pickDefaultPhoto(mediaLibrary, 'appearances'),
      displayOrder: draft.appearances.length + 1,
      isActive: true,
    };
    onChange({ ...draft, appearances: [...draft.appearances, item] });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl text-[#111629]">Public Appearances Gallery</h2>
          <p className="text-sm text-[#5C4735]">
            Add, replace, reorder, caption, or hide photographs in the public appearances marquee.
          </p>
        </div>
        <button
          type="button"
          onClick={addItem}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#79131E] px-4 py-2 text-xs font-semibold text-white"
        >
          <Plus className="w-4 h-4" />
          <span>Add Photograph</span>
        </button>
      </div>

      <div className="space-y-4">
        {draft.appearances.map((app, idx) => (
          <div
            key={app.id}
            className="rounded-xl border border-[#E5D6BC] bg-[#FFFDF9] p-5 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <strong className="text-sm font-semibold">{app.caption.en}</strong>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    onChange({ ...draft, appearances: moveItem(draft.appearances, idx, -1) })
                  }
                  className="p-1.5 rounded border border-[#DECBAE]"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChange({ ...draft, appearances: moveItem(draft.appearances, idx, 1) })
                  }
                  className="p-1.5 rounded border border-[#DECBAE]"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = [...draft.appearances];
                    next[idx] = { ...app, isActive: !app.isActive };
                    onChange({ ...draft, appearances: next });
                  }}
                  className={`px-2.5 py-1 rounded text-xs font-semibold ${
                    app.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {app.isActive ? 'Visible' : 'Hidden'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...draft,
                      appearances: draft.appearances.filter((x) => x.id !== app.id),
                    })
                  }
                  className="p-1.5 rounded border border-[#DECBAE] text-[#79131E]"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <BilingualInput
              label="Caption"
              value={app.caption}
              onChange={(v) => {
                const next = [...draft.appearances];
                next[idx] = { ...app, caption: v };
                onChange({ ...draft, appearances: next });
              }}
            />
            <BilingualInput
              label="Location / Event Tag"
              value={app.eventLocation}
              onChange={(v) => {
                const next = [...draft.appearances];
                next[idx] = { ...app, eventLocation: v };
                onChange({ ...draft, appearances: next });
              }}
            />
            <MediaSelectorField
              label="Appearance Photograph"
              mediaId={app.imageMediaId}
              mediaLibrary={mediaLibrary}
              categoryHint="appearances"
              token={token}
              onUploaded={onRefreshMedia}
              onChange={(mediaId) => {
                const next = [...draft.appearances];
                next[idx] = { ...app, imageMediaId: mediaId };
                onChange({ ...draft, appearances: next });
              }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

export function MediaCoverageEditor({
  draft,
  mediaLibrary,
  token,
  onChange,
  onRefreshMedia,
}: CollectionEditorProps) {
  const [showPreview, setShowPreview] = useState(false);

  const addMediaItem = () => {
    const item: MediaCoverageItem = {
      id: `med-${Date.now()}`,
      publicationName: 'New Publication',
      headline: {
        hi: 'मनीष ज्योतिष विशेष कवरेज',
        en: 'Featured interview with Manish Astrology',
      },
      articleUrl: 'https://manishastrology.com',
      imageMediaId: pickDefaultPhoto(mediaLibrary, 'media'),
      displayOrder: draft.mediaCoverage.length + 1,
      isActive: true,
    };
    onChange({ ...draft, mediaCoverage: [...draft.mediaCoverage, item] });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl text-[#111629]">
            Media Coverage Manager ("Manish Astrology in the Media")
          </h2>
          <p className="text-sm text-[#5C4735]">
            Control unlimited media cards, autoplay speed, sliding direction, spacing, sizing, and preview live animation.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowPreview((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4B46A] bg-[#FFFDF9] px-3.5 py-2 text-xs font-semibold text-[#79131E]"
          >
            <Play className="w-3.5 h-3.5" />
            <span>{showPreview ? 'Hide Live Slider Preview' : 'Preview Slider'}</span>
          </button>
          <button
            type="button"
            onClick={addMediaItem}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#79131E] px-4 py-2 text-xs font-semibold text-white"
          >
            <Plus className="w-4 h-4" />
            <span>Add Media Item</span>
          </button>
        </div>
      </div>

      {/* Live Carousel Controls */}
      <div className="rounded-xl border border-[#E5D6BC] bg-[#FFFDF9] p-5 space-y-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#7A614B]">
          Carousel Animation & Layout Controls
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 text-xs">
          <label className="flex items-center gap-2 font-semibold">
            <input
              type="checkbox"
              checked={draft.mediaCarousel.autoplay}
              onChange={(e) =>
                onChange({
                  ...draft,
                  mediaCarousel: { ...draft.mediaCarousel, autoplay: e.target.checked },
                })
              }
            />
            <span>Autoplay Slider</span>
          </label>

          <label className="flex items-center gap-2 font-semibold">
            <input
              type="checkbox"
              checked={draft.mediaCarousel.pauseOnHover}
              onChange={(e) =>
                onChange({
                  ...draft,
                  mediaCarousel: { ...draft.mediaCarousel, pauseOnHover: e.target.checked },
                })
              }
            />
            <span>Pause on Hover</span>
          </label>

          <div>
            <label className="block font-semibold mb-1">Slide Direction</label>
            <select
              value={draft.mediaCarousel.direction}
              onChange={(e) =>
                onChange({
                  ...draft,
                  mediaCarousel: {
                    ...draft.mediaCarousel,
                    direction: e.target.value as 'left' | 'right',
                  },
                })
              }
              className="w-full rounded-lg border border-[#DECBAE] px-2.5 py-1.5"
            >
              <option value="left">Right to Left</option>
              <option value="right">Left to Right</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold mb-1">
              Loop Speed ({draft.mediaCarousel.speedSeconds}s)
            </label>
            <input
              type="range"
              min={10}
              max={75}
              value={draft.mediaCarousel.speedSeconds}
              onChange={(e) =>
                onChange({
                  ...draft,
                  mediaCarousel: {
                    ...draft.mediaCarousel,
                    speedSeconds: Number(e.target.value),
                  },
                })
              }
              className="w-full"
            />
          </div>

          <div>
            <label className="block font-semibold mb-1">
              Card Width ({draft.mediaCarousel.cardWidthPx}px) / Gap ({draft.mediaCarousel.cardGapPx}px)
            </label>
            <div className="flex gap-2">
              <input
                type="number"
                min={220}
                max={420}
                value={draft.mediaCarousel.cardWidthPx}
                onChange={(e) =>
                  onChange({
                    ...draft,
                    mediaCarousel: {
                      ...draft.mediaCarousel,
                      cardWidthPx: Number(e.target.value || 300),
                    },
                  })
                }
                className="w-1/2 rounded border border-[#DECBAE] px-2 py-1"
              />
              <input
                type="number"
                min={10}
                max={40}
                value={draft.mediaCarousel.cardGapPx}
                onChange={(e) =>
                  onChange({
                    ...draft,
                    mediaCarousel: {
                      ...draft.mediaCarousel,
                      cardGapPx: Number(e.target.value || 20),
                    },
                  })
                }
                className="w-1/2 rounded border border-[#DECBAE] px-2 py-1"
              />
            </div>
          </div>
        </div>
      </div>

      {showPreview && (
        <div className="rounded-xl border border-[#D4B46A] bg-[#FCF7EE] p-4 overflow-hidden">
          <p className="text-xs font-semibold text-[#79131E] mb-3">
            Live Slider Preview ({draft.mediaCoverage.filter((m) => m.isActive).length} active items)
          </p>
          <div className="overflow-hidden">
            <div
              className={`marquee-track ${
                draft.mediaCarousel.autoplay
                  ? draft.mediaCarousel.direction === 'right'
                    ? 'marquee-right'
                    : 'marquee-left'
                  : ''
              }`}
              style={{
                animationDuration: `${draft.mediaCarousel.speedSeconds}s`,
                gap: `${draft.mediaCarousel.cardGapPx}px`,
              }}
            >
              {[
                ...draft.mediaCoverage.filter((m) => m.isActive),
                ...draft.mediaCoverage.filter((m) => m.isActive),
              ].map((item, i) => {
                const asset = mediaLibrary.find((m) => m.id === item.imageMediaId);
                return (
                  <div
                    key={`${item.id}-${i}`}
                    style={{ width: `${Math.min(260, draft.mediaCarousel.cardWidthPx)}px` }}
                    className="shrink-0 rounded-xl overflow-hidden bg-[#1D0B07] text-white border border-[#D4B46A]/40"
                  >
                    {asset && (
                      <img src={asset.url} alt={item.publicationName} className="w-full h-32 object-cover" />
                    )}
                    <div className="px-3 py-2 text-xs font-semibold truncate">
                      {item.publicationName}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <div className="space-y-4">
        {draft.mediaCoverage.map((item, idx) => (
          <div
            key={item.id}
            className="rounded-xl border border-[#E5D6BC] bg-[#FFFDF9] p-5 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <strong className="font-display text-2xl text-[#2A1400]">{item.publicationName}</strong>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...draft,
                      mediaCoverage: moveItem(draft.mediaCoverage, idx, -1),
                    })
                  }
                  className="p-1.5 rounded border border-[#DECBAE]"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...draft,
                      mediaCoverage: moveItem(draft.mediaCoverage, idx, 1),
                    })
                  }
                  className="p-1.5 rounded border border-[#DECBAE]"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = [...draft.mediaCoverage];
                    next[idx] = { ...item, isActive: !item.isActive };
                    onChange({ ...draft, mediaCoverage: next });
                  }}
                  className={`px-2.5 py-1 rounded text-xs font-semibold ${
                    item.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {item.isActive ? 'Visible' : 'Hidden'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...draft,
                      mediaCoverage: draft.mediaCoverage.filter((m) => m.id !== item.id),
                    })
                  }
                  className="p-1.5 rounded border border-[#DECBAE] text-[#79131E]"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Publication Name</label>
                <input
                  type="text"
                  value={item.publicationName}
                  onChange={(e) => {
                    const next = [...draft.mediaCoverage];
                    next[idx] = { ...item, publicationName: e.target.value };
                    onChange({ ...draft, mediaCoverage: next });
                  }}
                  className="w-full rounded-lg border border-[#DECBAE] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Article / Coverage URL</label>
                <input
                  type="url"
                  value={item.articleUrl}
                  onChange={(e) => {
                    const next = [...draft.mediaCoverage];
                    next[idx] = { ...item, articleUrl: sanitizeExternalUrl(e.target.value, e.target.value) };
                    onChange({ ...draft, mediaCoverage: next });
                  }}
                  className="w-full rounded-lg border border-[#DECBAE] px-3 py-2 text-xs"
                />
              </div>
            </div>

            <BilingualInput
              label="Publication Description / Headline"
              value={item.headline}
              onChange={(v) => {
                const next = [...draft.mediaCoverage];
                next[idx] = { ...item, headline: v };
                onChange({ ...draft, mediaCoverage: next });
              }}
            />

            <MediaSelectorField
              label="Media Card Image"
              mediaId={item.imageMediaId}
              mediaLibrary={mediaLibrary}
              categoryHint="media"
              token={token}
              onUploaded={onRefreshMedia}
              onChange={(mediaId) => {
                const next = [...draft.mediaCoverage];
                next[idx] = { ...item, imageMediaId: mediaId };
                onChange({ ...draft, mediaCoverage: next });
              }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

export function TestimonialsEditor({
  draft,
  mediaLibrary,
  token,
  onChange,
  onRefreshMedia,
}: CollectionEditorProps) {
  const addTestimonial = () => {
    const t: TestimonialItem = {
      id: `test-${Date.now()}`,
      clientName: 'Client Name',
      location: 'Jaipur',
      quote: {
        hi: 'व्यक्तिगत परामर्श से बहुत स्पष्टता मिली।',
        en: 'The personal consultation brought tremendous clarity.',
      },
      outcome: { hi: 'व्यक्तिगत परामर्श', en: 'Personal Consultation' },
      imageMediaId: pickDefaultPhoto(mediaLibrary, 'testimonials'),
      displayOrder: draft.testimonials.length + 1,
      isActive: true,
    };
    onChange({ ...draft, testimonials: [...draft.testimonials, t] });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl text-[#111629]">Testimonials Manager</h2>
          <p className="text-sm text-[#5C4735]">
            Publish genuine customer-approved testimonials and WhatsApp feedback screenshots.
          </p>
        </div>
        <button
          type="button"
          onClick={addTestimonial}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#79131E] px-4 py-2 text-xs font-semibold text-white"
        >
          <Plus className="w-4 h-4" />
          <span>Add Testimonial</span>
        </button>
      </div>

      <div className="space-y-4">
        {draft.testimonials.map((t, idx) => (
          <div
            key={t.id}
            className="rounded-xl border border-[#E5D6BC] bg-[#FFFDF9] p-5 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <strong className="text-sm font-semibold">
                {t.clientName} ({t.location})
              </strong>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const next = [...draft.testimonials];
                    next[idx] = { ...t, isActive: !t.isActive };
                    onChange({ ...draft, testimonials: next });
                  }}
                  className={`px-2.5 py-1 rounded text-xs font-semibold ${
                    t.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {t.isActive ? 'Enabled' : 'Disabled'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...draft,
                      testimonials: draft.testimonials.filter((x) => x.id !== t.id),
                    })
                  }
                  className="p-1.5 rounded border border-[#DECBAE] text-[#79131E]"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Client Name</label>
                <input
                  type="text"
                  value={t.clientName}
                  onChange={(e) => {
                    const next = [...draft.testimonials];
                    next[idx] = { ...t, clientName: e.target.value };
                    onChange({ ...draft, testimonials: next });
                  }}
                  className="w-full rounded-lg border border-[#DECBAE] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">City / Location</label>
                <input
                  type="text"
                  value={t.location}
                  onChange={(e) => {
                    const next = [...draft.testimonials];
                    next[idx] = { ...t, location: e.target.value };
                    onChange({ ...draft, testimonials: next });
                  }}
                  className="w-full rounded-lg border border-[#DECBAE] px-3 py-2 text-xs"
                />
              </div>
            </div>

            <BilingualInput
              label="Client Experience Description"
              multiline
              value={t.quote}
              onChange={(v) => {
                const next = [...draft.testimonials];
                next[idx] = { ...t, quote: v };
                onChange({ ...draft, testimonials: next });
              }}
            />

            <MediaSelectorField
              label="Testimonial Screenshot / Image"
              mediaId={t.imageMediaId}
              mediaLibrary={mediaLibrary}
              categoryHint="testimonials"
              token={token}
              onUploaded={onRefreshMedia}
              onChange={(mediaId) => {
                const next = [...draft.testimonials];
                next[idx] = { ...t, imageMediaId: mediaId };
                onChange({ ...draft, testimonials: next });
              }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

export function FaqEditor({
  draft,
  onChange,
}: {
  draft: SiteContentBundle;
  onChange: (next: SiteContentBundle) => void;
}) {
  const addFaq = () => {
    const item: FaqItem = {
      id: `faq-${Date.now()}`,
      question: { hi: 'नया प्रश्न?', en: 'New Question?' },
      answer: { hi: 'स्पष्ट उत्तर यहाँ लिखें।', en: 'Write the clear answer here.' },
      displayOrder: draft.faqs.length + 1,
      isActive: true,
    };
    onChange({ ...draft, faqs: [...draft.faqs, item] });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl text-[#111629]">FAQ Manager</h2>
          <p className="text-sm text-[#5C4735]">
            Add, edit, delete, reorder, or hide frequently asked questions in Hindi and English.
          </p>
        </div>
        <button
          type="button"
          onClick={addFaq}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#79131E] px-4 py-2 text-xs font-semibold text-white"
        >
          <Plus className="w-4 h-4" />
          <span>Add FAQ</span>
        </button>
      </div>

      <div className="space-y-4">
        {draft.faqs.map((faq, idx) => (
          <div
            key={faq.id}
            className="rounded-xl border border-[#E5D6BC] bg-[#FFFDF9] p-5 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <strong className="text-sm text-[#79131E]">FAQ #{idx + 1}</strong>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onChange({ ...draft, faqs: moveItem(draft.faqs, idx, -1) })}
                  className="p-1.5 rounded border border-[#DECBAE]"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onChange({ ...draft, faqs: moveItem(draft.faqs, idx, 1) })}
                  className="p-1.5 rounded border border-[#DECBAE]"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = [...draft.faqs];
                    next[idx] = { ...faq, isActive: !faq.isActive };
                    onChange({ ...draft, faqs: next });
                  }}
                  className={`px-2.5 py-1 rounded text-xs font-semibold ${
                    faq.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {faq.isActive ? 'Enabled' : 'Disabled'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChange({ ...draft, faqs: draft.faqs.filter((x) => x.id !== faq.id) })
                  }
                  className="p-1.5 rounded border border-[#DECBAE] text-[#79131E]"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <BilingualInput
              label="Question"
              value={faq.question}
              onChange={(v) => {
                const next = [...draft.faqs];
                next[idx] = { ...faq, question: v };
                onChange({ ...draft, faqs: next });
              }}
            />
            <BilingualInput
              label="Answer"
              multiline
              value={faq.answer}
              onChange={(v) => {
                const next = [...draft.faqs];
                next[idx] = { ...faq, answer: v };
                onChange({ ...draft, faqs: next });
              }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
