import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import type {
  InquiryRecord,
  MediaAsset,
  SiteContentBundle,
} from '../../types/cms';
import { formatInrPrice } from '../../utils/cmsValidation';
import { BilingualInput, MediaSelectorField } from './AdminImagePickerField';

export function HeroEditor({
  draft,
  mediaLibrary,
  token,
  onChange,
  onRefreshMedia,
}: {
  draft: SiteContentBundle;
  mediaLibrary: MediaAsset[];
  token: string;
  onChange: (next: SiteContentBundle) => void;
  onRefreshMedia: () => Promise<void>;
}) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-3xl text-[#111629]">Hero Section Manager</h2>
        <p className="text-sm text-[#5C4735]">
          Manage hero headings, descriptions, CTAs, visibility toggles, and desktop/mobile hero portraits.
        </p>
      </div>

      <div className="rounded-xl border border-[#E5D6BC] bg-[#FFFDF9] p-5 space-y-4">
        <div className="flex flex-wrap gap-6 text-xs font-semibold">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={draft.hero.showPortrait}
              onChange={(e) =>
                onChange({ ...draft, hero: { ...draft.hero, showPortrait: e.target.checked } })
              }
            />
            <span>Show Hero Portrait</span>
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={draft.hero.showBadges}
              onChange={(e) =>
                onChange({ ...draft, hero: { ...draft.hero, showBadges: e.target.checked } })
              }
            />
            <span>Show Floating Guidance Badges</span>
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={draft.hero.showHighlights}
              onChange={(e) =>
                onChange({ ...draft, hero: { ...draft.hero, showHighlights: e.target.checked } })
              }
            />
            <span>Show Consultation Highlights Row</span>
          </label>
        </div>

        <BilingualInput
          label="Announcement Strip Text"
          value={draft.hero.announcementText}
          onChange={(v) => onChange({ ...draft, hero: { ...draft.hero, announcementText: v } })}
        />
        <BilingualInput
          label="Hero Headline (Main)"
          value={draft.hero.headlineStart}
          onChange={(v) => onChange({ ...draft, hero: { ...draft.hero, headlineStart: v } })}
        />
        <BilingualInput
          label="Hero Headline (Crimson Italic Accent)"
          value={draft.hero.headlineAccent}
          onChange={(v) => onChange({ ...draft, hero: { ...draft.hero, headlineAccent: v } })}
        />
        <BilingualInput
          label="Hero Supporting Description"
          multiline
          value={draft.hero.description}
          onChange={(v) => onChange({ ...draft, hero: { ...draft.hero, description: v } })}
        />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <BilingualInput
            label="Primary CTA Text"
            value={draft.hero.primaryCtaText}
            onChange={(v) => onChange({ ...draft, hero: { ...draft.hero, primaryCtaText: v } })}
          />
          <BilingualInput
            label="Header Button Text"
            value={draft.hero.headerCtaText}
            onChange={(v) => onChange({ ...draft, hero: { ...draft.hero, headerCtaText: v } })}
          />
        </div>

        <MediaSelectorField
          label="Main Hero Portrait (Desktop)"
          mediaId={draft.hero.heroImageMediaId}
          mediaLibrary={mediaLibrary}
          categoryHint="homepage"
          token={token}
          onUploaded={onRefreshMedia}
          onChange={(id) => onChange({ ...draft, hero: { ...draft.hero, heroImageMediaId: id } })}
        />

        <MediaSelectorField
          label="Mobile Hero Portrait Override (Optional)"
          mediaId={draft.hero.heroMobileImageMediaId || ''}
          mediaLibrary={mediaLibrary}
          categoryHint="mobile"
          token={token}
          onUploaded={onRefreshMedia}
          onChange={(id) =>
            onChange({ ...draft, hero: { ...draft.hero, heroMobileImageMediaId: id } })
          }
        />
      </div>
    </div>
  );
}

export function UrgentConsultationEditor({
  draft,
  mediaLibrary,
  token,
  onChange,
  onRefreshMedia,
}: {
  draft: SiteContentBundle;
  mediaLibrary: MediaAsset[];
  token: string;
  onChange: (next: SiteContentBundle) => void;
  onRefreshMedia: () => Promise<void>;
}) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-3xl text-[#111629]">Urgent Consultation Manager</h2>
        <p className="text-sm text-[#5C4735]">
          Control priority urgent consultation pricing, availability message, and CTA.
        </p>
      </div>
      <div className="rounded-xl border border-[#E5D6BC] bg-[#FFFDF9] p-5 space-y-4">
        <label className="flex items-center gap-2 text-xs font-semibold">
          <input
            type="checkbox"
            checked={draft.urgentPackage.isActive}
            onChange={(e) =>
              onChange({
                ...draft,
                urgentPackage: { ...draft.urgentPackage, isActive: e.target.checked },
              })
            }
          />
          <span>Enable Urgent Consultation Banner</span>
        </label>

        <BilingualInput
          label="Eyebrow"
          value={draft.urgentPackage.eyebrow}
          onChange={(v) =>
            onChange({ ...draft, urgentPackage: { ...draft.urgentPackage, eyebrow: v } })
          }
        />
        <BilingualInput
          label="Title"
          value={draft.urgentPackage.title}
          onChange={(v) =>
            onChange({ ...draft, urgentPackage: { ...draft.urgentPackage, title: v } })
          }
        />
        <BilingualInput
          label="Description"
          multiline
          value={draft.urgentPackage.description}
          onChange={(v) =>
            onChange({ ...draft, urgentPackage: { ...draft.urgentPackage, description: v } })
          }
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold mb-1">Price (INR)</label>
            <input
              type="number"
              value={draft.urgentPackage.priceInr}
              onChange={(e) => {
                const n = Number(e.target.value || 0);
                onChange({
                  ...draft,
                  urgentPackage: {
                    ...draft.urgentPackage,
                    priceInr: n,
                    priceDisplay: formatInrPrice(n),
                  },
                });
              }}
              className="w-full rounded-lg border border-[#DECBAE] px-3 py-2 text-xs tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Displayed Price</label>
            <input
              type="text"
              value={draft.urgentPackage.priceDisplay}
              onChange={(e) =>
                onChange({
                  ...draft,
                  urgentPackage: { ...draft.urgentPackage, priceDisplay: e.target.value },
                })
              }
              className="w-full rounded-lg border border-[#DECBAE] px-3 py-2 text-xs tabular-nums"
            />
          </div>
        </div>

        <BilingualInput
          label="CTA Button Text"
          value={draft.urgentPackage.ctaText}
          onChange={(v) =>
            onChange({ ...draft, urgentPackage: { ...draft.urgentPackage, ctaText: v } })
          }
        />
        <BilingualInput
          label="City & Scheduling Footnote"
          multiline
          value={draft.urgentPackage.footnote}
          onChange={(v) =>
            onChange({ ...draft, urgentPackage: { ...draft.urgentPackage, footnote: v } })
          }
        />
        <MediaSelectorField
          label="Urgent Package Visual"
          mediaId={draft.urgentPackage.imageMediaId}
          mediaLibrary={mediaLibrary}
          categoryHint="packages"
          token={token}
          onUploaded={onRefreshMedia}
          onChange={(id) =>
            onChange({ ...draft, urgentPackage: { ...draft.urgentPackage, imageMediaId: id } })
          }
        />
      </div>
    </div>
  );
}

export function WhyChooseUsEditor({
  draft,
  mediaLibrary,
  token,
  onChange,
  onRefreshMedia,
}: {
  draft: SiteContentBundle;
  mediaLibrary: MediaAsset[];
  token: string;
  onChange: (next: SiteContentBundle) => void;
  onRefreshMedia: () => Promise<void>;
}) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-3xl text-[#111629]">
          Why Choose Us & Chart Guidance Manager
        </h2>
        <p className="text-sm text-[#5C4735]">
          Edit the Chart Bridge section, "Why speak one-on-one" reasons, and the 3 value cards.
        </p>
      </div>

      <div className="rounded-xl border border-[#E5D6BC] bg-[#FFFDF9] p-5 space-y-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#7A614B]">
          Chart Bridge Section
        </h3>
        <BilingualInput
          label="Headline Start"
          value={draft.chartBridge.headlineStart}
          onChange={(v) =>
            onChange({ ...draft, chartBridge: { ...draft.chartBridge, headlineStart: v } })
          }
        />
        <BilingualInput
          label="Headline Accent"
          value={draft.chartBridge.headlineAccent}
          onChange={(v) =>
            onChange({ ...draft, chartBridge: { ...draft.chartBridge, headlineAccent: v } })
          }
        />
        <BilingualInput
          label="Description"
          multiline
          value={draft.chartBridge.description}
          onChange={(v) =>
            onChange({ ...draft, chartBridge: { ...draft.chartBridge, description: v } })
          }
        />
        <MediaSelectorField
          label="Chart Bridge Photograph"
          mediaId={draft.chartBridge.imageMediaId}
          mediaLibrary={mediaLibrary}
          categoryHint="about"
          token={token}
          onUploaded={onRefreshMedia}
          onChange={(id) =>
            onChange({ ...draft, chartBridge: { ...draft.chartBridge, imageMediaId: id } })
          }
        />
      </div>

      <div className="rounded-xl border border-[#E5D6BC] bg-[#FFFDF9] p-5 space-y-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#7A614B]">
          Why Speak One-on-One Reasons
        </h3>
        <BilingualInput
          label="Main Headline Start"
          value={draft.whySection.headlineStart}
          onChange={(v) =>
            onChange({ ...draft, whySection: { ...draft.whySection, headlineStart: v } })
          }
        />
        <BilingualInput
          label="Main Headline Accent"
          value={draft.whySection.headlineAccent}
          onChange={(v) =>
            onChange({ ...draft, whySection: { ...draft.whySection, headlineAccent: v } })
          }
        />
        {draft.whySection.reasons.map((reason, idx) => (
          <div key={reason.id} className="border-t border-[#EADBC1] pt-3 space-y-2">
            <strong className="text-xs text-[#79131E]">Reason {reason.numberLabel}</strong>
            <BilingualInput
              label="Quote"
              value={reason.quote}
              onChange={(v) => {
                const next = [...draft.whySection.reasons];
                next[idx] = { ...reason, quote: v };
                onChange({ ...draft, whySection: { ...draft.whySection, reasons: next } });
              }}
            />
            <BilingualInput
              label="Supporting Text"
              value={reason.description}
              onChange={(v) => {
                const next = [...draft.whySection.reasons];
                next[idx] = { ...reason, description: v };
                onChange({ ...draft, whySection: { ...draft.whySection, reasons: next } });
              }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

export function AstrologerProfileEditor({
  draft,
  mediaLibrary,
  token,
  onChange,
  onRefreshMedia,
}: {
  draft: SiteContentBundle;
  mediaLibrary: MediaAsset[];
  token: string;
  onChange: (next: SiteContentBundle) => void;
  onRefreshMedia: () => Promise<void>;
}) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-3xl text-[#111629]">Astrologer Profile Manager</h2>
        <p className="text-sm text-[#5C4735]">
          Manage Astrologer Manish’s profile heading, introduction, experience summary, and photographs.
        </p>
      </div>
      <div className="rounded-xl border border-[#E5D6BC] bg-[#FFFDF9] p-5 space-y-4">
        <BilingualInput
          label="Astrologer Name"
          value={draft.astrologer.astrologerName}
          onChange={(v) =>
            onChange({ ...draft, astrologer: { ...draft.astrologer, astrologerName: v } })
          }
        />
        <BilingualInput
          label="Section Heading Start"
          value={draft.astrologer.headlineStart}
          onChange={(v) =>
            onChange({ ...draft, astrologer: { ...draft.astrologer, headlineStart: v } })
          }
        />
        <BilingualInput
          label="Section Heading Accent"
          value={draft.astrologer.headlineAccent}
          onChange={(v) =>
            onChange({ ...draft, astrologer: { ...draft.astrologer, headlineAccent: v } })
          }
        />
        <BilingualInput
          label="Professional Introduction"
          multiline
          value={draft.astrologer.introParagraph}
          onChange={(v) =>
            onChange({ ...draft, astrologer: { ...draft.astrologer, introParagraph: v } })
          }
        />
        <BilingualInput
          label="Experience Information"
          multiline
          value={draft.astrologer.experienceSummary}
          onChange={(v) =>
            onChange({ ...draft, astrologer: { ...draft.astrologer, experienceSummary: v } })
          }
        />
        <BilingualInput
          label="CTA Button Text"
          value={draft.astrologer.ctaText}
          onChange={(v) =>
            onChange({ ...draft, astrologer: { ...draft.astrologer, ctaText: v } })
          }
        />

        <MediaSelectorField
          label="Main Astrologer Profile Photograph"
          mediaId={draft.astrologer.mainImageMediaId}
          mediaLibrary={mediaLibrary}
          categoryHint="astrologer"
          token={token}
          onUploaded={onRefreshMedia}
          onChange={(id) =>
            onChange({ ...draft, astrologer: { ...draft.astrologer, mainImageMediaId: id } })
          }
        />

        <MediaSelectorField
          label="FAQ Section Side Portrait"
          mediaId={draft.astrologer.faqSideImageMediaId}
          mediaLibrary={mediaLibrary}
          categoryHint="astrologer"
          token={token}
          onUploaded={onRefreshMedia}
          onChange={(id) =>
            onChange({ ...draft, astrologer: { ...draft.astrologer, faqSideImageMediaId: id } })
          }
        />
      </div>
    </div>
  );
}

export function InquiryManager({
  inquiries,
  emailLogs,
  token,
  onRefresh,
}: {
  inquiries: InquiryRecord[];
  emailLogs: Array<{
    id: string;
    inquiryId: string;
    recipientEmail: string;
    subject: string;
    status: string;
    createdAt: string;
  }>;
  token: string;
  onRefresh: () => Promise<void>;
}) {
  const [filterStatus, setFilterStatus] = useState<string>('all');

  const filtered = inquiries.filter(
    (inq) => filterStatus === 'all' || inq.status === filterStatus
  );

  const updateInquiry = async (
    id: string,
    patch: { status?: InquiryRecord['status']; adminNotes?: string }
  ) => {
    await fetch(`/api/admin/inquiries/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(patch),
    });
    await onRefresh();
  };

  const deleteInquiry = async (id: string) => {
    await fetch(`/api/admin/inquiries/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl text-[#111629]">Consultation Inquiry Manager</h2>
          <p className="text-sm text-[#5C4735]">
            Review incoming consultation requests, birth chart details, preferred slots, and email dispatch logs.
          </p>
        </div>
        <div className="flex gap-1.5">
          {['all', 'new', 'reviewed', 'scheduled', 'archived'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setFilterStatus(st)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold capitalize ${
                filterStatus === st
                  ? 'bg-[#79131E] text-white'
                  : 'bg-[#F4EAD6] text-[#4A321F]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-[#E5D6BC] bg-[#FFFDF9] p-8 text-center text-sm text-[#5C4735]">
          No consultation inquiries match the selected filter yet.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((inq) => (
            <div
              key={inq.id}
              className="rounded-xl border border-[#E5D6BC] bg-[#FFFDF9] p-5 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-semibold text-[#79131E] tabular-nums mr-2">
                    {inq.id}
                  </span>
                  <strong className="text-base text-[#111629]">{inq.fullName}</strong>
                  <span className="text-xs text-[#6D5540] ml-2">
                    ({inq.language.toUpperCase()}) · {new Date(inq.createdAt).toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={inq.status}
                    onChange={(e) =>
                      updateInquiry(inq.id, {
                        status: e.target.value as InquiryRecord['status'],
                      })
                    }
                    className="rounded-lg border border-[#DECBAE] bg-[#FCF7EE] px-2.5 py-1.5 text-xs font-semibold"
                  >
                    <option value="new">New</option>
                    <option value="reviewed">Reviewed</option>
                    <option value="scheduled">Scheduled</option>
                    <option value="archived">Archived</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => deleteInquiry(inq.id)}
                    aria-label={`Delete inquiry ${inq.id}`}
                    className="p-1.5 rounded border border-[#DECBAE] text-[#79131E]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs bg-[#FCF7EE] rounded-lg p-3 border border-[#EADBC1]">
                <div>
                  <span className="text-[#7A614B] block">Contact</span>
                  <span className="font-medium block">{inq.email}</span>
                  <span>Phone: {inq.phone} · WA: {inq.whatsapp}</span>
                </div>
                <div>
                  <span className="text-[#7A614B] block">Birth Details</span>
                  <span className="font-medium block tabular-nums">
                    DOB: {inq.dateOfBirth} · Time: {inq.approximateBirthTime ? 'Approximate' : inq.timeOfBirth}
                  </span>
                  <span>Place: {inq.placeOfBirth}</span>
                </div>
                <div>
                  <span className="text-[#7A614B] block">Topic & Format</span>
                  <span className="font-medium block">{inq.consultationTopic}</span>
                  <span>{inq.preferredFormat}</span>
                </div>
                <div>
                  <span className="text-[#7A614B] block">Preferred Schedule</span>
                  <span className="font-medium block tabular-nums">{inq.preferredDate}</span>
                  <span>{inq.preferredTime}</span>
                </div>
              </div>

              <p className="text-sm text-[#2A1400] bg-[#FFFDF9] border border-[#F0E3CC] rounded-lg p-3">
                {inq.detailedQuestion}
              </p>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#6D5540]">
                <span>
                  Admin Notification: {inq.notifiedEmail} ({inq.emailDeliveryStatus})
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {emailLogs.length > 0 && (
        <div className="rounded-xl border border-[#E5D6BC] bg-[#FFFDF9] p-5 space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#7A614B]">
            Recent Admin Email Notification Logs
          </h3>
          <div className="divide-y divide-[#EADBC1] text-xs">
            {emailLogs.slice(0, 8).map((log) => (
              <div key={log.id} className="py-2 flex flex-wrap justify-between gap-2">
                <span className="font-medium text-[#2A1400]">{log.subject}</span>
                <span className="text-[#6D5540]">
                  To: {log.recipientEmail} · Status: {log.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function FooterSeoSettingsProfileEditors({
  section,
  draft,
  mediaLibrary,
  token,
  adminProfile,
  onChange,
  onRefreshMedia,
  onRefreshAll,
}: {
  section: 'footer' | 'seo' | 'language' | 'settings' | 'profile';
  draft: SiteContentBundle;
  mediaLibrary: MediaAsset[];
  token: string;
  adminProfile: { id: string; name: string; email: string; updatedAt: string };
  onChange: (next: SiteContentBundle) => void;
  onRefreshMedia: () => Promise<void>;
  onRefreshAll: () => Promise<void>;
}) {
  const [profName, setProfName] = useState(adminProfile.name);
  const [profEmail, setProfEmail] = useState(adminProfile.email);
  const [newPassword, setNewPassword] = useState('');
  const [profMsg, setProfMsg] = useState<string | null>(null);

  if (section === 'footer') {
    return (
      <div className="space-y-6">
        <h2 className="font-display text-3xl text-[#111629]">Footer Manager</h2>
        <div className="rounded-xl border border-[#E5D6BC] bg-[#FFFDF9] p-5 space-y-4">
          <BilingualInput
            label="Footer Tagline"
            value={draft.footer.tagline}
            onChange={(v) => onChange({ ...draft, footer: { ...draft.footer, tagline: v } })}
          />
          <BilingualInput
            label="Copyright Line"
            value={draft.footer.copyrightText}
            onChange={(v) =>
              onChange({ ...draft, footer: { ...draft.footer, copyrightText: v } })
            }
          />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Phone Number</label>
              <input
                type="text"
                value={draft.footer.phoneNumber}
                onChange={(e) =>
                  onChange({ ...draft, footer: { ...draft.footer, phoneNumber: e.target.value } })
                }
                className="w-full rounded-lg border border-[#DECBAE] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">WhatsApp Number</label>
              <input
                type="text"
                value={draft.footer.whatsappNumber}
                onChange={(e) =>
                  onChange({
                    ...draft,
                    footer: { ...draft.footer, whatsappNumber: e.target.value },
                  })
                }
                className="w-full rounded-lg border border-[#DECBAE] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Instagram URL</label>
              <input
                type="url"
                value={draft.footer.instagramUrl}
                onChange={(e) =>
                  onChange({ ...draft, footer: { ...draft.footer, instagramUrl: e.target.value } })
                }
                className="w-full rounded-lg border border-[#DECBAE] px-3 py-2 text-xs"
              />
            </div>
          </div>
          <BilingualInput
            label="Privacy Policy Content"
            multiline
            value={draft.footer.privacyPolicy}
            onChange={(v) =>
              onChange({ ...draft, footer: { ...draft.footer, privacyPolicy: v } })
            }
          />
          <BilingualInput
            label="Terms & Conditions Content"
            multiline
            value={draft.footer.termsConditions}
            onChange={(v) =>
              onChange({ ...draft, footer: { ...draft.footer, termsConditions: v } })
            }
          />
        </div>
      </div>
    );
  }

  if (section === 'seo') {
    return (
      <div className="space-y-6">
        <h2 className="font-display text-3xl text-[#111629]">SEO Manager</h2>
        <div className="rounded-xl border border-[#E5D6BC] bg-[#FFFDF9] p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Page Title (Hindi)</label>
              <input
                type="text"
                value={draft.seo.siteTitleHi}
                onChange={(e) =>
                  onChange({ ...draft, seo: { ...draft.seo, siteTitleHi: e.target.value } })
                }
                className="w-full rounded-lg border border-[#DECBAE] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Page Title (English)</label>
              <input
                type="text"
                value={draft.seo.siteTitleEn}
                onChange={(e) =>
                  onChange({ ...draft, seo: { ...draft.seo, siteTitleEn: e.target.value } })
                }
                className="w-full rounded-lg border border-[#DECBAE] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Meta Description (Hindi)</label>
              <textarea
                rows={2}
                value={draft.seo.metaDescriptionHi}
                onChange={(e) =>
                  onChange({ ...draft, seo: { ...draft.seo, metaDescriptionHi: e.target.value } })
                }
                className="w-full rounded-lg border border-[#DECBAE] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Meta Description (English)</label>
              <textarea
                rows={2}
                value={draft.seo.metaDescriptionEn}
                onChange={(e) =>
                  onChange({ ...draft, seo: { ...draft.seo, metaDescriptionEn: e.target.value } })
                }
                className="w-full rounded-lg border border-[#DECBAE] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Canonical URL</label>
              <input
                type="url"
                value={draft.seo.canonicalUrl}
                onChange={(e) =>
                  onChange({ ...draft, seo: { ...draft.seo, canonicalUrl: e.target.value } })
                }
                className="w-full rounded-lg border border-[#DECBAE] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Keywords</label>
              <input
                type="text"
                value={draft.seo.keywords}
                onChange={(e) =>
                  onChange({ ...draft, seo: { ...draft.seo, keywords: e.target.value } })
                }
                className="w-full rounded-lg border border-[#DECBAE] px-3 py-2 text-xs"
              />
            </div>
          </div>
          <MediaSelectorField
            label="OpenGraph Social Share Image"
            mediaId={draft.seo.ogImageMediaId}
            mediaLibrary={mediaLibrary}
            categoryHint="branding"
            token={token}
            onUploaded={onRefreshMedia}
            onChange={(id) => onChange({ ...draft, seo: { ...draft.seo, ogImageMediaId: id } })}
          />
          <p className="text-xs text-[#6D5540]">
            Dynamic XML Sitemap is served at <code>/sitemap.xml</code> and Robots policy at{' '}
            <code>/robots.txt</code>.
          </p>
        </div>
      </div>
    );
  }

  if (section === 'language') {
    return (
      <div className="space-y-6">
        <h2 className="font-display text-3xl text-[#111629]">Language Manager</h2>
        <div className="rounded-xl border border-[#E5D6BC] bg-[#FFFDF9] p-5 space-y-4 text-xs">
          <div>
            <label className="block font-semibold mb-1">Default Website Language</label>
            <select
              value={draft.settings.defaultLanguage}
              onChange={(e) =>
                onChange({
                  ...draft,
                  settings: {
                    ...draft.settings,
                    defaultLanguage: e.target.value as 'hi' | 'en',
                  },
                })
              }
              className="rounded-lg border border-[#DECBAE] px-3 py-2"
            >
              <option value="en">English (Default)</option>
              <option value="hi">हिन्दी (Hindi)</option>
            </select>
          </div>
          <label className="flex items-center gap-2 font-semibold">
            <input
              type="checkbox"
              checked={draft.settings.enableHindi}
              onChange={(e) =>
                onChange({
                  ...draft,
                  settings: { ...draft.settings, enableHindi: e.target.checked },
                })
              }
            />
            <span>Enable Hindi (हिन्दी)</span>
          </label>
          <label className="flex items-center gap-2 font-semibold">
            <input
              type="checkbox"
              checked={draft.settings.enableEnglish}
              onChange={(e) =>
                onChange({
                  ...draft,
                  settings: { ...draft.settings, enableEnglish: e.target.checked },
                })
              }
            />
            <span>Enable English</span>
          </label>
        </div>
      </div>
    );
  }

  if (section === 'settings') {
    return (
      <div className="space-y-6">
        <h2 className="font-display text-3xl text-[#111629]">Website Settings</h2>
        <div className="rounded-xl border border-[#E5D6BC] bg-[#FFFDF9] p-5 space-y-4">
          <BilingualInput
            label="Brand Name"
            value={draft.settings.brandName}
            onChange={(v) =>
              onChange({ ...draft, settings: { ...draft.settings, brandName: v } })
            }
          />
          <div>
            <label className="block text-xs font-semibold mb-1">
              Inquiry Notification Recipient Email
            </label>
            <input
              type="email"
              value={draft.settings.adminNotifyEmail}
              onChange={(e) =>
                onChange({
                  ...draft,
                  settings: { ...draft.settings, adminNotifyEmail: e.target.value },
                })
              }
              className="w-full rounded-lg border border-[#DECBAE] px-3 py-2 text-xs"
            />
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold">
            <input
              type="checkbox"
              checked={draft.settings.showPromoBanner}
              onChange={(e) =>
                onChange({
                  ...draft,
                  settings: { ...draft.settings, showPromoBanner: e.target.checked },
                })
              }
            />
            <span>Show Promotional Banner under Header</span>
          </label>
          <BilingualInput
            label="Promotional Banner Text"
            value={draft.settings.promoBannerText}
            onChange={(v) =>
              onChange({ ...draft, settings: { ...draft.settings, promoBannerText: v } })
            }
          />
          <MediaSelectorField
            label="Website Logo Image"
            mediaId={draft.settings.logoMediaId}
            mediaLibrary={mediaLibrary}
            categoryHint="branding"
            token={token}
            onUploaded={onRefreshMedia}
            onChange={(id) =>
              onChange({ ...draft, settings: { ...draft.settings, logoMediaId: id } })
            }
          />
        </div>
      </div>
    );
  }

  // Profile
  return (
    <div className="space-y-6">
      <h2 className="font-display text-3xl text-[#111629]">Admin Profile & Security</h2>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setProfMsg(null);
          const res = await fetch('/api/admin/profile', {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              name: profName,
              email: profEmail,
              newPassword: newPassword || undefined,
            }),
          });
          if (res.ok) {
            setProfMsg('Administrator profile updated.');
            setNewPassword('');
            await onRefreshAll();
          } else {
            const d = await res.json();
            setProfMsg(d.error || 'Could not update profile.');
          }
        }}
        className="rounded-xl border border-[#E5D6BC] bg-[#FFFDF9] p-5 space-y-4 max-w-lg"
      >
        <div>
          <label className="block text-xs font-semibold mb-1">Admin Name</label>
          <input
            type="text"
            value={profName}
            onChange={(e) => setProfName(e.target.value)}
            className="w-full rounded-lg border border-[#DECBAE] px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Admin Email</label>
          <input
            type="email"
            value={profEmail}
            onChange={(e) => setProfEmail(e.target.value)}
            className="w-full rounded-lg border border-[#DECBAE] px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">
            Change Password (leave blank to keep current)
          </label>
          <input
            type="password"
            minLength={8}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="New password (min 8 chars)"
            className="w-full rounded-lg border border-[#DECBAE] px-3 py-2 text-xs"
          />
        </div>
        {profMsg && <p className="text-xs font-medium text-[#79131E]">{profMsg}</p>}
        <button
          type="submit"
          className="rounded-lg bg-[#79131E] px-5 py-2 text-xs font-semibold text-white"
        >
          Update Admin Profile
        </button>
      </form>
    </div>
  );
}
