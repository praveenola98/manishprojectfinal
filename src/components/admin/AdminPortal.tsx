import { useCallback, useEffect, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  Globe,
  HelpCircle,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  Layers,
  ListOrdered,
  LogOut,
  Menu,
  MessageSquareQuote,
  Newspaper,
  Package,
  Save,
  Search,
  Settings,
  Shield,
  Sparkles,
  User,
  UserCheck,
  X,
} from 'lucide-react';
import type { AdminSiteResponse, SiteContentBundle } from '../../types/cms';
import { AdminAuthView } from './AdminAuthView';
import {
  AppearancesEditor,
  FaqEditor,
  MediaCoverageEditor,
  PackagesEditor,
  ProcessStepsEditor,
  ServicesEditor,
  TestimonialsEditor,
} from './AdminCollectionsEditors';
import {
  AstrologerProfileEditor,
  FooterSeoSettingsProfileEditors,
  HeroEditor,
  InquiryManager,
  UrgentConsultationEditor,
  WhyChooseUsEditor,
} from './AdminSettingsEditors';
import { ImageManagerModule } from './ImageManagerModule';

type AdminTab =
  | 'dashboard'
  | 'hero'
  | 'services'
  | 'packages'
  | 'urgent'
  | 'process'
  | 'appearances'
  | 'media'
  | 'why'
  | 'testimonials'
  | 'astrologer'
  | 'faq'
  | 'inquiries'
  | 'footer'
  | 'image-manager'
  | 'media-library'
  | 'seo'
  | 'language'
  | 'settings'
  | 'profile';

const SIDEBAR_ITEMS: Array<{
  id: AdminTab | 'logout';
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'hero', label: 'Hero Section Manager', icon: Sparkles },
  { id: 'services', label: 'Services Manager', icon: Layers },
  { id: 'packages', label: 'Consultation Packages', icon: Package },
  { id: 'urgent', label: 'Urgent Consultation', icon: Clock },
  { id: 'process', label: 'Consultation Process', icon: ListOrdered },
  { id: 'appearances', label: 'Public Appearances', icon: Camera },
  { id: 'media', label: 'Media Coverage Manager', icon: Newspaper },
  { id: 'why', label: 'Why Choose Us', icon: Shield },
  { id: 'testimonials', label: 'Testimonials Manager', icon: MessageSquareQuote },
  { id: 'astrologer', label: 'Astrologer Profile', icon: UserCheck },
  { id: 'faq', label: 'FAQ Manager', icon: HelpCircle },
  { id: 'inquiries', label: 'Inquiry Manager', icon: Inbox },
  { id: 'footer', label: 'Footer Manager', icon: FileText },
  { id: 'image-manager', label: 'Complete Image Manager', icon: ImageIcon },
  { id: 'media-library', label: 'Media Library', icon: ImageIcon },
  { id: 'seo', label: 'SEO Manager', icon: Search },
  { id: 'language', label: 'Language Manager', icon: Globe },
  { id: 'settings', label: 'Website Settings', icon: Settings },
  { id: 'profile', label: 'Admin Profile', icon: User },
  { id: 'logout', label: 'Logout', icon: LogOut },
];

interface AdminPortalProps {
  onBackToSite: () => void;
  onPublicSiteChanged: () => Promise<void>;
}

export function AdminPortal({ onBackToSite, onPublicSiteChanged }: AdminPortalProps) {
  // Session token kept strictly in React memory (never localStorage)
  const [token, setToken] = useState<string | null>(null);
  const [authStatus, setAuthStatus] = useState<{
    loading: boolean;
    needsSetup: boolean;
    envPasscodeActive: boolean;
  }>({ loading: true, needsSetup: false, envPasscodeActive: false });

  const [data, setData] = useState<AdminSiteResponse | null>(null);
  const [draft, setDraft] = useState<SiteContentBundle | null>(null);
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [saving, setSaving] = useState(false);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    fetch('/api/admin/auth/status')
      .then((r) => r.json())
      .then((res) => {
        setAuthStatus({
          loading: false,
          needsSetup: Boolean(res.needsSetup),
          envPasscodeActive: Boolean(res.envPasscodeActive),
        });
      })
      .catch(() => {
        setAuthStatus({ loading: false, needsSetup: false, envPasscodeActive: false });
      });
  }, []);

  const loadAdminData = useCallback(async (authToken: string) => {
    const res = await fetch('/api/admin/site', {
      cache: 'no-store',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (res.status === 401) {
      setToken(null);
      return;
    }
    const json = (await res.json()) as AdminSiteResponse;
    setData(json);
    setDraft(json.draft);
  }, []);

  const refreshMediaOnly = useCallback(async (authToken: string) => {
    const res = await fetch('/api/admin/site', {
      cache: 'no-store',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (res.status === 401) {
      setToken(null);
      return;
    }
    const json = (await res.json()) as AdminSiteResponse;
    setData(json);
  }, []);

  useEffect(() => {
    if (token) {
      loadAdminData(token);
    }
  }, [token, loadAdminData]);

  const handleSaveBundle = async (bundleToSave: SiteContentBundle, publishImmediately: boolean) => {
    if (!token) return;
    setSaving(true);
    setStatusBanner(null);
    setErrorBanner(null);
    try {
      const res = await fetch('/api/admin/draft', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ content: bundleToSave, publish: publishImmediately }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorBanner(json.error || 'Could not save changes.');
      } else {
        await loadAdminData(token);
        if (publishImmediately) {
          await onPublicSiteChanged();
          setStatusBanner('Changes saved and published to the live website.');
        } else {
          setStatusBanner('Draft saved. Click "Publish Live" when ready to go live.');
        }
      }
    } catch {
      setErrorBanner('Network error while saving.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveDraft = async (publishImmediately: boolean) => {
    if (!draft) return;
    await handleSaveBundle(draft, publishImmediately);
  };

  const handleUnpublish = async () => {
    if (!token) return;
    setSaving(true);
    try {
      await fetch('/api/admin/unpublish', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      await loadAdminData(token);
      setStatusBanner('Website marked unpublished. Save & Publish to restore live status.');
    } finally {
      setSaving(false);
    }
  };

  if (authStatus.loading) {
    return (
      <div className="min-h-screen bg-[#FCF7EE] flex items-center justify-center text-sm text-[#5C4735]">
        Loading Admin Portal...
      </div>
    );
  }

  if (!token) {
    return (
      <AdminAuthView
        needsSetup={authStatus.needsSetup}
        envPasscodeActive={authStatus.envPasscodeActive}
        onAuthenticated={(newToken) => setToken(newToken)}
        onBackToSite={onBackToSite}
      />
    );
  }

  if (!data || !draft) {
    return (
      <div className="min-h-screen bg-[#FCF7EE] flex items-center justify-center text-sm text-[#5C4735]">
        Loading CMS workspace...
      </div>
    );
  }

  const refreshMediaAndAll = async () => {
    await loadAdminData(token);
    await onPublicSiteChanged();
  };

  const handleEditorRefreshMedia = async () => {
    await refreshMediaOnly(token);
    await onPublicSiteChanged();
  };

  const hasLocalChangesToPublish =
    data.hasUnpublishedChanges || JSON.stringify(draft) !== JSON.stringify(data.published);

  const isContentEditorTab = [
    'hero',
    'services',
    'packages',
    'urgent',
    'process',
    'appearances',
    'media',
    'why',
    'testimonials',
    'astrologer',
    'faq',
    'footer',
    'seo',
    'language',
    'settings',
  ].includes(activeTab);

  const renderSidebarList = () => (
    <nav aria-label="Admin navigation" className="p-3 space-y-0.5">
      {SIDEBAR_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = item.id === activeTab;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              if (item.id === 'logout') {
                setToken(null);
                setData(null);
                setDraft(null);
                return;
              }
              setActiveTab(item.id);
              setMobileNavOpen(false);
            }}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors text-left ${
              item.id === 'logout'
                ? 'text-[#79131E] hover:bg-[#79131E]/10 mt-2'
                : active
                  ? 'bg-[#79131E] text-[#FCF7EE]'
                  : 'text-[#3C2816] hover:bg-[#EADBC1]/70'
            }`}
          >
            <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#F7EDDD] text-[#2A1400] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col border-r border-[#DFC9A6] bg-[#FCF7EE] shrink-0">
        <div className="px-5 py-4 border-b border-[#EADBC1]">
          <p className="text-[10px] font-semibold tracking-[0.2em] uppercase text-[#79131E]">
            No-Code CMS
          </p>
          <h1 className="font-display text-2xl font-semibold text-[#111629]">Manish Astrology</h1>
        </div>
        <div className="flex-1 overflow-y-auto">{renderSidebarList()}</div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 bg-[#FCF7EE] border-r border-[#DFC9A6] h-full overflow-y-auto">
            <div className="px-4 py-3 border-b border-[#EADBC1] flex items-center justify-between">
              <strong className="font-display text-xl text-[#111629]">Admin Menu</strong>
              <button type="button" onClick={() => setMobileNavOpen(false)} aria-label="Close menu">
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderSidebarList()}
          </div>
          <div className="flex-1 bg-black/50" onClick={() => setMobileNavOpen(false)} />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Action Bar */}
        <header className="sticky top-0 z-30 bg-[#FCF7EE] border-b border-[#DFC9A6] px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open admin sidebar"
              className="lg:hidden p-2 rounded-lg border border-[#DECBAE]"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div>
              <span className="text-xs font-semibold text-[#7A614B] block">
                Admin Portal / {SIDEBAR_ITEMS.find((s) => s.id === activeTab)?.label}
              </span>
              <span
                className={`text-[11px] font-medium ${
                  hasLocalChangesToPublish ? 'text-[#79131E]' : 'text-[#5C4735]'
                }`}
              >
                {hasLocalChangesToPublish
                  ? 'Unpublished edits ready — click Publish Live to show on website'
                  : `Published (${new Date(data.publishedAt).toLocaleTimeString()})`}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onBackToSite}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#DECBAE] bg-[#FFFDF9] px-3 py-2 text-xs font-semibold text-[#2A1400] hover:border-[#79131E] whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Preview Live Site</span>
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSaveDraft(false)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4B46A] bg-[#F4EAD6] px-3.5 py-2 text-xs font-semibold text-[#2A1400] hover:bg-[#EADBC1] whitespace-nowrap"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save Draft</span>
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSaveDraft(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#79131E] hover:bg-[#5E0D16] px-4 py-2 text-xs font-semibold text-[#FCF7EE] whitespace-nowrap"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving...' : 'Publish Live'}</span>
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleUnpublish}
              className="rounded-lg border border-[#DECBAE] px-3 py-2 text-xs font-medium text-[#6D5540] hover:text-[#79131E] whitespace-nowrap"
            >
              Unpublish
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-6xl w-full mx-auto space-y-6">
          {statusBanner && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs font-semibold text-emerald-800">
              {statusBanner}
            </div>
          )}
          {errorBanner && (
            <div className="rounded-xl bg-[#79131E]/10 border border-[#79131E]/30 px-4 py-3 text-xs font-semibold text-[#79131E]">
              {errorBanner}
            </div>
          )}

          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-3xl text-[#111629]">
                  Manish Astrology CMS Dashboard
                </h2>
                <p className="text-sm text-[#5C4735]">
                  Complete no-code control over services, packages, bilingual content, inquiries, and every website image.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  {
                    label: 'Total Inquiries',
                    val: data.inquiries.length,
                    sub: `${data.inquiries.filter((i) => i.status === 'new').length} awaiting review`,
                    tab: 'inquiries' as AdminTab,
                  },
                  {
                    label: 'Media Library Assets',
                    val: data.mediaLibrary.length,
                    sub: `${data.assignments.length} website slots mapped`,
                    tab: 'image-manager' as AdminTab,
                  },
                  {
                    label: 'Active Services & Packages',
                    val: `${draft.services.filter((s) => s.isActive).length} / ${draft.packages.filter((p) => p.isActive).length}`,
                    sub: 'Services / Consultation formats',
                    tab: 'services' as AdminTab,
                  },
                  {
                    label: 'Press & Testimonials',
                    val: `${draft.mediaCoverage.filter((m) => m.isActive).length} / ${draft.testimonials.filter((t) => t.isActive).length}`,
                    sub: 'Media cards / Client stories',
                    tab: 'media' as AdminTab,
                  },
                ].map((card) => (
                  <button
                    key={card.label}
                    type="button"
                    onClick={() => setActiveTab(card.tab)}
                    className="rounded-xl border border-[#E5D6BC] bg-[#FFFDF9] p-5 text-left hover:border-[#D4B46A] transition-colors"
                  >
                    <span className="block text-xs font-semibold text-[#7A614B]">
                      {card.label}
                    </span>
                    <strong className="block font-display text-4xl text-[#79131E] my-1 tabular-nums">
                      {card.val}
                    </strong>
                    <span className="block text-xs text-[#5C4735]">{card.sub}</span>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-xl border border-[#E5D6BC] bg-[#FFFDF9] p-5 space-y-3">
                  <h3 className="font-display text-2xl text-[#111629]">Quick Image Management</h3>
                  <p className="text-xs text-[#5C4735]">
                    Replace the hero photo, service cards, media coverage banners, or upload mobile-specific variants without touching code.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('image-manager')}
                    className="rounded-lg bg-[#79131E] px-4 py-2 text-xs font-semibold text-white"
                  >
                    Open Complete Image Manager
                  </button>
                </div>

                <div className="rounded-xl border border-[#E5D6BC] bg-[#FFFDF9] p-5 space-y-3">
                  <h3 className="font-display text-2xl text-[#111629]">Recent Inquiries</h3>
                  {data.inquiries.length === 0 ? (
                    <p className="text-xs text-[#5C4735]">No inquiries submitted yet.</p>
                  ) : (
                    <ul className="space-y-2 text-xs">
                      {data.inquiries.slice(0, 3).map((inq) => (
                        <li key={inq.id} className="flex justify-between border-b border-[#F0E3CC] pb-1.5">
                          <span className="font-semibold">{inq.fullName}</span>
                          <span className="text-[#79131E]">{inq.consultationTopic}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'hero' && (
            <HeroEditor
              draft={draft}
              mediaLibrary={data.mediaLibrary}
              token={token}
              onChange={setDraft}
              onRefreshMedia={handleEditorRefreshMedia}
            />
          )}

          {activeTab === 'services' && (
            <ServicesEditor
              draft={draft}
              mediaLibrary={data.mediaLibrary}
              token={token}
              onChange={setDraft}
              onRefreshMedia={handleEditorRefreshMedia}
            />
          )}

          {activeTab === 'packages' && (
            <PackagesEditor
              draft={draft}
              mediaLibrary={data.mediaLibrary}
              token={token}
              onChange={setDraft}
              onRefreshMedia={handleEditorRefreshMedia}
            />
          )}

          {activeTab === 'urgent' && (
            <UrgentConsultationEditor
              draft={draft}
              mediaLibrary={data.mediaLibrary}
              token={token}
              onChange={setDraft}
              onRefreshMedia={handleEditorRefreshMedia}
            />
          )}

          {activeTab === 'process' && (
            <ProcessStepsEditor
              draft={draft}
              mediaLibrary={data.mediaLibrary}
              token={token}
              onChange={setDraft}
              onRefreshMedia={handleEditorRefreshMedia}
            />
          )}

          {activeTab === 'appearances' && (
            <AppearancesEditor
              draft={draft}
              mediaLibrary={data.mediaLibrary}
              token={token}
              onChange={setDraft}
              onRefreshMedia={handleEditorRefreshMedia}
            />
          )}

          {activeTab === 'media' && (
            <MediaCoverageEditor
              draft={draft}
              mediaLibrary={data.mediaLibrary}
              token={token}
              onChange={setDraft}
              onRefreshMedia={handleEditorRefreshMedia}
            />
          )}

          {activeTab === 'why' && (
            <WhyChooseUsEditor
              draft={draft}
              mediaLibrary={data.mediaLibrary}
              token={token}
              onChange={setDraft}
              onRefreshMedia={handleEditorRefreshMedia}
            />
          )}

          {activeTab === 'testimonials' && (
            <TestimonialsEditor
              draft={draft}
              mediaLibrary={data.mediaLibrary}
              token={token}
              onChange={setDraft}
              onRefreshMedia={handleEditorRefreshMedia}
            />
          )}

          {activeTab === 'astrologer' && (
            <AstrologerProfileEditor
              draft={draft}
              mediaLibrary={data.mediaLibrary}
              token={token}
              onChange={setDraft}
              onRefreshMedia={handleEditorRefreshMedia}
            />
          )}

          {activeTab === 'faq' && <FaqEditor draft={draft} onChange={setDraft} />}

          {activeTab === 'inquiries' && (
            <InquiryManager
              inquiries={data.inquiries}
              emailLogs={data.emailLogs}
              token={token}
              onRefresh={() => loadAdminData(token)}
            />
          )}

          {(activeTab === 'image-manager' || activeTab === 'media-library') && (
            <ImageManagerModule
              mode={activeTab}
              token={token}
              mediaLibrary={data.mediaLibrary}
              assignments={data.assignments}
              draft={draft}
              onRefresh={refreshMediaAndAll}
              onUpdateDraftAndPublish={async (nextDraft) => {
                setDraft(nextDraft);
                await handleSaveBundle(nextDraft, true);
              }}
            />
          )}

          {(activeTab === 'footer' ||
            activeTab === 'seo' ||
            activeTab === 'language' ||
            activeTab === 'settings' ||
            activeTab === 'profile') && (
            <FooterSeoSettingsProfileEditors
              section={activeTab}
              draft={draft}
              mediaLibrary={data.mediaLibrary}
              token={token}
              adminProfile={data.adminProfile}
              onChange={setDraft}
              onRefreshMedia={handleEditorRefreshMedia}
              onRefreshAll={() => loadAdminData(token)}
            />
          )}

          {isContentEditorTab && (
            <div className="sticky bottom-3 z-20 rounded-xl border border-[#D4B46A] bg-[#FCF7EE]/95 backdrop-blur-sm px-4 py-3 shadow-lg flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-medium text-[#5C4735]">
                {hasLocalChangesToPublish
                  ? 'You have edits ready to publish on the live website.'
                  : 'All changes in this section are live.'}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSaveDraft(false)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4B46A] bg-[#F4EAD6] px-3.5 py-2 text-xs font-semibold text-[#2A1400] hover:bg-[#EADBC1]"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Draft</span>
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSaveDraft(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#79131E] hover:bg-[#5E0D16] px-4 py-2 text-xs font-semibold text-[#FCF7EE]"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{saving ? 'Publishing...' : 'Save & Publish Live'}</span>
                </button>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
