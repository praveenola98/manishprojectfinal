import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Calendar,
  ChevronDown,
  Menu,
  MessageCircle,
  Phone,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  ImageAssignment,
  Language,
  MediaAsset,
  SiteContentBundle,
} from '../types/cms';
import {
  formatInrPrice,
  pickLocalized,
  sanitizeExternalUrl,
  sortAndFilterActive,
} from '../utils/cmsValidation';
import { CmsImage } from './CmsImage';
import { InquiryModal } from './InquiryModal';
import { MediaAndAppearancesSection } from './MediaAndAppearancesSection';
import { TestimonialsCarousel } from './TestimonialsCarousel';

interface PublicWebsiteProps {
  content: SiteContentBundle;
  mediaById: Record<string, MediaAsset>;
  assignments: Record<string, ImageAssignment>;
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  currentPath: string;
  onNavigate: (path: string) => void;
}

export function PublicWebsite({
  content,
  mediaById,
  assignments,
  language,
  onChangeLanguage,
  currentPath,
  onNavigate,
}: PublicWebsiteProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTopic, setModalTopic] = useState('');
  const [modalFormat, setModalFormat] = useState('');
  const [openFaqId, setOpenFaqId] = useState<string | null>(content.faqs[0]?.id ?? null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isHi = language === 'hi';
  const activeServices = sortAndFilterActive(content.services);
  const activePackages = sortAndFilterActive(content.packages);
  const activeProcessSteps = sortAndFilterActive(content.processSteps);
  const activeReasons = sortAndFilterActive(content.whySection.reasons);
  const activeOfferCards = sortAndFilterActive(content.whySection.offerCards);
  const activeFaqs = sortAndFilterActive(content.faqs);

  const compactPackages = activePackages.filter((p) => p.layoutVariant !== 'featured');
  const featuredPackages = activePackages.filter((p) => p.layoutVariant === 'featured');

  // Keep page SEO title and meta description synchronized with selected language
  useEffect(() => {
    document.documentElement.lang = language;
    const title = isHi ? content.seo.siteTitleHi : content.seo.siteTitleEn;
    const desc = isHi ? content.seo.metaDescriptionHi : content.seo.metaDescriptionEn;
    if (title) document.title = title;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && desc) metaDesc.setAttribute('content', desc);
  }, [language, isHi, content.seo]);

  const openInquiryModal = (topic = '', format = '') => {
    setModalTopic(topic);
    setModalFormat(format);
    setModalOpen(true);
  };

  // Legal Sub-Pages (/privacy-policy and /terms-and-conditions)
  if (currentPath === '/privacy-policy' || currentPath === '/terms-and-conditions') {
    const isPrivacy = currentPath === '/privacy-policy';
    return (
      <div className="min-h-screen bg-[#FCF7EE] text-[#2A1400] flex flex-col">
        <header className="border-b border-[#EADBC1] bg-[#FCF7EE]">
          <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="flex items-center gap-3 text-left"
            >
              <CmsImage
                mediaId={content.settings.logoMediaId}
                assignment={assignments.brand_logo}
                mediaById={mediaById}
                language={language}
                fallbackTitle={pickLocalized(content.settings.brandName, language)}
                className="h-10 w-44"
                imgClassName="h-full w-full object-contain object-left"
              />
            </button>
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center rounded-lg border border-[#DECBAE] bg-[#F4EAD6] p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => onChangeLanguage('hi')}
                  className={`px-2.5 py-1 rounded-md font-medium ${
                    isHi ? 'bg-[#79131E] text-[#FCF7EE]' : 'text-[#2A1400]'
                  }`}
                >
                  हिन्दी
                </button>
                <button
                  type="button"
                  onClick={() => onChangeLanguage('en')}
                  className={`px-2.5 py-1 rounded-md font-medium ${
                    !isHi ? 'bg-[#79131E] text-[#FCF7EE]' : 'text-[#2A1400]'
                  }`}
                >
                  English
                </button>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('/')}
                className="rounded-full bg-[#79131E] px-4 py-2 text-xs font-semibold text-[#FCF7EE]"
              >
                {isHi ? 'मुख्य पृष्ठ' : 'Back to Home'}
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 max-w-3xl mx-auto px-6 py-16 space-y-6">
          <p className="text-xs font-semibold tracking-[0.2em] uppercase text-[#79131E]">
            {pickLocalized(content.settings.brandName, language)}
          </p>
          <h1 className="font-display text-4xl sm:text-5xl text-[#111629]">
            {isPrivacy
              ? isHi
                ? 'गोपनीयता नीति'
                : 'Privacy Policy'
              : isHi
                ? 'नियम और शर्तें'
                : 'Terms & Conditions'}
          </h1>
          <div className="rounded-2xl border border-[#E5D6BC] bg-[#FFFDF9] p-8 text-base leading-relaxed text-[#3E2A17] whitespace-pre-line">
            {isPrivacy
              ? pickLocalized(content.footer.privacyPolicy, language)
              : pickLocalized(content.footer.termsConditions, language)}
          </div>
        </main>
      </div>
    );
  }

  const urgentLabel = `${pickLocalized(content.urgentPackage.title, language)} (${
    content.urgentPackage.priceDisplay || formatInrPrice(content.urgentPackage.priceInr)
  })`;

  return (
    <div className="min-h-screen bg-[#FCF7EE] text-[#2A1400] flex flex-col overflow-x-clip">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-[#79131E] focus:px-4 focus:py-2 focus:text-white"
      >
        {isHi ? 'मुख्य सामग्री पर जाएं' : 'Skip to content'}
      </a>

      {/* Top Crimson Announcement Strip + Language Switcher */}
      <div className="bg-[#79131E] text-[#FCF7EE] text-xs px-4 py-2">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 mx-auto sm:mx-0">
            <span className="opacity-95">
              {pickLocalized(content.hero.announcementText, language)}
            </span>
            <button
              type="button"
              onClick={() => openInquiryModal()}
              className="underline decoration-[#D4B46A] underline-offset-4 font-semibold text-[#F4DDA5] hover:text-white whitespace-nowrap shrink-0"
            >
              {pickLocalized(content.hero.announcementCta, language)}
            </button>
          </div>

          <div
            className="flex items-center gap-1 rounded-md bg-black/20 p-0.5 mx-auto sm:mx-0 shrink-0"
            role="group"
            aria-label="Language switcher"
          >
            {content.settings.enableHindi && (
              <button
                type="button"
                onClick={() => onChangeLanguage('hi')}
                className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  language === 'hi'
                    ? 'bg-[#DFBE73] text-[#2A1400]'
                    : 'text-[#FCF7EE]/85 hover:text-white'
                }`}
              >
                हिन्दी
              </button>
            )}
            {content.settings.enableEnglish && (
              <button
                type="button"
                onClick={() => onChangeLanguage('en')}
                className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  language === 'en'
                    ? 'bg-[#DFBE73] text-[#2A1400]'
                    : 'text-[#FCF7EE]/85 hover:text-white'
                }`}
              >
                English
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Optional Promotional Banner managed via Admin */}
      {content.settings.showPromoBanner && (
        <div className="bg-[#F4EAD6] border-b border-[#E5D6BC] px-6 py-2.5">
          <div className="max-w-6xl mx-auto flex items-center justify-center gap-3 text-xs font-medium text-[#79131E]">
            <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{pickLocalized(content.settings.promoBannerText, language)}</span>
          </div>
        </div>
      )}

      {/* Main Header (3-zone Top Bar Contract) */}
      <header className="relative z-40 bg-[#FCF7EE]/95 backdrop-blur-sm border-b border-[#EADBC1]">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-[68px] sm:h-[72px] flex items-center justify-between gap-2 sm:gap-4 lg:gap-8">
          {/* Zone 1: Brand Wordmark / Logo */}
          <a
            href="#main-content"
            aria-label={pickLocalized(content.settings.brandName, language)}
            className="flex items-center min-w-0 flex-1 lg:flex-none"
          >
            <CmsImage
              mediaId={content.settings.logoMediaId}
              assignment={assignments.brand_logo}
              mediaById={mediaById}
              language={language}
              fallbackTitle={pickLocalized(content.settings.brandName, language)}
              className="h-9 sm:h-11 w-full max-w-[195px] sm:max-w-[260px]"
              imgClassName="h-full w-full object-contain object-left"
              priority
            />
          </a>

          {/* Zone 2: Clean Single-Line Nav Links */}
          <nav
            aria-label={isHi ? 'मुख्य नेविगेशन' : 'Primary navigation'}
            className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#4A321F]"
          >
            <a
              href="#consultations"
              className="hover:text-[#79131E] transition-colors whitespace-nowrap shrink-0"
            >
              {isHi ? 'परामर्श विषय' : 'Consultations'}
            </a>
            <a
              href="#pricing"
              className="hover:text-[#79131E] transition-colors whitespace-nowrap shrink-0"
            >
              {isHi ? 'शुल्क एवं पैकेज' : 'Packages'}
            </a>
            <a
              href="#how-it-works"
              className="hover:text-[#79131E] transition-colors whitespace-nowrap shrink-0"
            >
              {isHi ? 'प्रक्रिया' : 'How it works'}
            </a>
            <a
              href="#about"
              className="hover:text-[#79131E] transition-colors whitespace-nowrap shrink-0"
            >
              {isHi ? 'मनीष जी के बारे में' : 'About Manish'}
            </a>
            <a
              href="#questions"
              className="hover:text-[#79131E] transition-colors whitespace-nowrap shrink-0"
            >
              {isHi ? 'प्रश्नोत्तर' : 'FAQs'}
            </a>
          </nav>

          {/* Zone 3: Primary Header CTA + Mobile Menu Button */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => openInquiryModal()}
              className="inline-flex items-center gap-1.5 sm:gap-2 rounded-full bg-[#DFBE73] hover:bg-[#D4B46A] px-3 sm:px-5 py-2 sm:py-2.5 text-[11px] sm:text-sm font-semibold text-[#2A1400] transition-colors whitespace-nowrap shrink-0 shadow-sm"
            >
              <span>{pickLocalized(content.hero.headerCtaText, language)}</span>
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={isHi ? 'मेनू खोलें' : 'Toggle menu'}
              aria-expanded={mobileMenuOpen}
              className="lg:hidden p-2 rounded-lg border border-[#DECBAE] text-[#2A1400] shrink-0"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <nav className="lg:hidden border-t border-[#EADBC1] bg-[#FCF7EE] px-6 py-4 flex flex-col gap-3 text-sm font-medium text-[#2A1400]">
            <a href="#consultations" onClick={() => setMobileMenuOpen(false)}>
              {isHi ? 'परामर्श विषय' : 'Consultations'}
            </a>
            <a href="#pricing" onClick={() => setMobileMenuOpen(false)}>
              {isHi ? 'शुल्क एवं पैकेज' : 'Packages'}
            </a>
            <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)}>
              {isHi ? 'प्रक्रिया' : 'How it works'}
            </a>
            <a href="#about" onClick={() => setMobileMenuOpen(false)}>
              {isHi ? 'मनीष जी के बारे में' : 'About Manish'}
            </a>
            <a href="#questions" onClick={() => setMobileMenuOpen(false)}>
              {isHi ? 'प्रश्नोत्तर' : 'FAQs'}
            </a>
          </nav>
        )}
      </header>

      <main id="main-content">
        {/* SECTION 1: HERO */}
        <section className="relative bg-[#FCF7EE] pt-10 pb-16 sm:pt-14 sm:pb-20 px-4 sm:px-6 overflow-hidden">
          {assignments.section_bg?.isVisible && (
            <div className="pointer-events-none absolute inset-0 opacity-30">
              <CmsImage
                mediaId={assignments.section_bg.mediaId}
                assignment={assignments.section_bg}
                mediaById={mediaById}
                language={language}
                className="w-full h-full"
                imgClassName="w-full h-full object-cover"
              />
            </div>
          )}

          <div className="relative max-w-7xl mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              {/* Left Column */}
              <div className="lg:col-span-7 space-y-6">
                <h1 className="font-display text-[2.5rem] sm:text-[3.5rem] lg:text-[4.35rem] leading-[1.06] font-normal text-[#111629] text-balance">
                  {pickLocalized(content.hero.headlineStart, language)}{' '}
                  <em className="italic text-[#79131E] font-medium">
                    {pickLocalized(content.hero.headlineAccent, language)}
                  </em>
                </h1>

                <p className="text-base sm:text-lg text-[#4D3724] max-w-xl leading-relaxed">
                  {pickLocalized(content.hero.description, language)}
                </p>

                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => openInquiryModal()}
                    className="inline-flex items-center gap-4 rounded-full bg-[#79131E] hover:bg-[#5E0D16] pl-7 pr-2 py-2.5 text-lg font-display font-medium text-[#FCF7EE] transition-colors shadow-lg"
                  >
                    <span>{pickLocalized(content.hero.primaryCtaText, language)}</span>
                    <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-[#D4B46A] text-[#2A1400]">
                      <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                    </span>
                  </button>
                </div>

                {/* 3-Column Consultation Highlights Strip */}
                {content.hero.showHighlights && (
                  <div
                    aria-label={isHi ? 'परामर्श की मुख्य विशेषताएं' : 'What to expect from your consultation'}
                    className="pt-4 grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-2xl"
                  >
                    {content.hero.highlights.map((hl) => (
                      <div
                        key={hl.id}
                        className="rounded-xl border border-[#E5D6BC] bg-[#FFFDF9]/90 px-4 py-3 flex items-center gap-3"
                      >
                        <span className="w-8 h-8 rounded-full bg-[#F4EAD6] border border-[#D4B46A]/60 flex items-center justify-center text-[#79131E] shrink-0">
                          {hl.icon === 'sparkles' ? (
                            <Sparkles className="w-4 h-4" aria-hidden="true" />
                          ) : hl.icon === 'calendar' ? (
                            <Calendar className="w-4 h-4" aria-hidden="true" />
                          ) : (
                            <MessageCircle className="w-4 h-4" aria-hidden="true" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <strong className="block text-xs font-semibold text-[#2A1400] truncate">
                            {pickLocalized(hl.title, language)}
                          </strong>
                          <span className="block text-[11px] text-[#6D5540] truncate">
                            {pickLocalized(hl.subtitle, language)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Right Column: Arched Gold-Framed Astrologer Portrait */}
              {content.hero.showPortrait && (
                <div className="lg:col-span-5 relative flex justify-center">
                  <div className="relative w-full max-w-[390px] sm:max-w-[420px]">
                    {/* Decorative Celestial Arch Rings */}
                    <svg
                      viewBox="0 0 420 500"
                      className="pointer-events-none absolute -inset-4 w-[calc(100%+2rem)] h-[calc(100%+2rem)] text-[#D4B46A]/45"
                      fill="none"
                      aria-hidden="true"
                    >
                      <circle cx="210" cy="210" r="195" stroke="currentColor" strokeWidth="1" />
                      <circle
                        cx="210"
                        cy="210"
                        r="170"
                        stroke="currentColor"
                        strokeWidth="0.8"
                        strokeDasharray="4 5"
                      />
                    </svg>

                    <div className="relative rounded-t-[210px] rounded-b-2xl border-2 border-[#D4B46A] p-2 bg-[#F4EAD6] shadow-xl">
                      <CmsImage
                        mediaId={content.hero.heroImageMediaId}
                        assignment={assignments.hero_portrait}
                        mediaById={mediaById}
                        language={language}
                        fallbackTitle={pickLocalized(content.astrologer.astrologerName, language)}
                        className="w-full h-[430px] sm:h-[490px] rounded-t-[200px] rounded-b-xl"
                        imgClassName="w-full h-full object-cover"
                        priority
                      />
                    </div>

                    {content.hero.showBadges && (
                      <>
                        <div className="absolute top-12 -left-3 sm:-left-8 rounded-xl border border-[#DFC9A6] bg-[#FCF7EE]/95 backdrop-blur-sm px-4 py-3 shadow-md flex items-center gap-2.5 max-w-[165px]">
                          <Sparkles className="w-4 h-4 text-[#79131E] shrink-0" aria-hidden="true" />
                          <p className="text-xs leading-snug text-[#2A1400]">
                            {pickLocalized(content.hero.badgeTopTitle, language)}{' '}
                            <strong className="block font-semibold text-[#79131E]">
                              {pickLocalized(content.hero.badgeTopStrong, language)}
                            </strong>
                          </p>
                        </div>

                        <div className="absolute bottom-14 -right-2 sm:-right-6 rounded-xl border border-[#DFC9A6] bg-[#FCF7EE]/95 backdrop-blur-sm px-4 py-3 shadow-md flex items-center gap-2 max-w-[175px]">
                          <MessageCircle
                            className="w-4 h-4 text-[#79131E] shrink-0"
                            aria-hidden="true"
                          />
                          <span className="text-xs font-medium text-[#2A1400] leading-snug">
                            {pickLocalized(content.hero.badgeSideText, language)}
                          </span>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* SECTION 2: CONSULTATION SERVICES */}
        <section
          id="consultations"
          className="bg-[#FCF7EE] py-16 sm:py-20 px-4 sm:px-6 border-t border-[#EADBC1]"
        >
          <div className="max-w-6xl mx-auto">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <p className="text-[11px] font-semibold tracking-[0.22em] uppercase text-[#7A614B] mb-3">
                ✧ {pickLocalized(content.settings.servicesHeader.eyebrow, language)} ✧
              </p>
              <h2 className="font-display text-3xl sm:text-5xl font-normal text-[#2A1400] text-balance leading-tight mb-4">
                {pickLocalized(content.settings.servicesHeader.headlineStart, language)}{' '}
                <em className="italic text-[#79131E] font-medium">
                  {pickLocalized(content.settings.servicesHeader.headlineAccent, language)}
                </em>
              </h2>
              <p className="text-sm sm:text-base text-[#5C4735]">
                {pickLocalized(content.settings.servicesHeader.description, language)}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {activeServices.map((service) => {
                const title = pickLocalized(service.title, language);
                return (
                  <article
                    key={service.id}
                    className="group rounded-2xl border border-[#E5D6BC] bg-[#FFFDF9] overflow-hidden shadow-sm hover:shadow-md hover:border-[#D4B46A] transition-all flex flex-col"
                  >
                    <CmsImage
                      mediaId={service.imageMediaId}
                      mediaById={mediaById}
                      language={language}
                      fallbackTitle={title}
                      className="w-full aspect-[4/3]"
                      imgClassName="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="p-5 flex-1 flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <span className="font-display text-lg font-semibold text-[#B58938] tabular-nums leading-7">
                          {service.numberLabel}
                        </span>
                        <div>
                          <h3 className="font-display text-2xl font-medium text-[#2A1400] leading-snug mb-1">
                            {title}
                          </h3>
                          <p className="text-xs sm:text-sm text-[#5C4735] leading-relaxed">
                            {pickLocalized(service.description, language)}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => openInquiryModal(title)}
                        aria-label={`${pickLocalized(service.ctaText, language)} — ${title}`}
                        className="mt-1 p-2 rounded-full border border-[#E5D6BC] text-[#79131E] hover:bg-[#79131E] hover:text-[#FCF7EE] transition-colors shrink-0"
                      >
                        <ArrowUpRight className="w-4 h-4" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>

            <div className="mt-10 text-center space-y-2">
              <button
                type="button"
                onClick={() => openInquiryModal()}
                className="inline-flex items-center gap-3 rounded-full bg-[#79131E] hover:bg-[#5E0D16] pl-6 pr-2 py-2.5 text-base font-display font-medium text-[#FCF7EE] transition-colors shadow-md"
              >
                <span>{pickLocalized(content.settings.servicesHeader.ctaText, language)}</span>
                <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#D4B46A] text-[#2A1400]">
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                </span>
              </button>
              <p className="text-xs text-[#6D5540]">
                {pickLocalized(content.settings.servicesHeader.helperText, language)}
              </p>
            </div>
          </div>
        </section>

        {/* SECTION 3: CONSULTATION PACKAGES */}
        <section
          id="pricing"
          className="bg-[#FCF7EE] py-16 sm:py-20 px-4 sm:px-6 border-t border-[#EADBC1]"
        >
          <div className="max-w-6xl mx-auto">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <p className="text-[11px] font-semibold tracking-[0.22em] uppercase text-[#7A614B] mb-3">
                ✧ {pickLocalized(content.settings.packagesHeader.eyebrow, language)} ✧
              </p>
              <h2 className="font-display text-3xl sm:text-5xl font-normal text-[#2A1400] text-balance leading-tight mb-4">
                {pickLocalized(content.settings.packagesHeader.headlineStart, language)}{' '}
                <em className="italic text-[#79131E] font-medium">
                  {pickLocalized(content.settings.packagesHeader.headlineAccent, language)}
                </em>
              </h2>
              <p className="text-sm sm:text-base text-[#5C4735]">
                {pickLocalized(content.settings.packagesHeader.description, language)}
              </p>
            </div>

            {/* Asymmetric Bento Grid matching Reference */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              {/* Left Column: Stacked Compact Cards (Audio & Video) */}
              <div className="lg:col-span-6 flex flex-col gap-6">
                {compactPackages.map((pkg) => {
                  const title = pickLocalized(pkg.title, language);
                  const features = isHi ? pkg.featuresHi : pkg.featuresEn;
                  return (
                    <article
                      key={pkg.id}
                      className="rounded-2xl border border-[#E5D6BC] bg-[#FFFDF9] overflow-hidden shadow-sm grid grid-cols-1 sm:grid-cols-12 flex-1"
                    >
                      <CmsImage
                        mediaId={pkg.imageMediaId}
                        mediaById={mediaById}
                        language={language}
                        fallbackTitle={title}
                        className="sm:col-span-5 h-52 sm:h-full"
                        imgClassName="w-full h-full object-cover"
                      />
                      <div className="sm:col-span-7 p-5 flex flex-col justify-between gap-4">
                        <div className="space-y-3">
                          <div>
                            <h3 className="font-display text-2xl sm:text-3xl font-medium text-[#58131A]">
                              {title}
                            </h3>
                            <p className="text-xs text-[#5C4735] mt-1">
                              {pickLocalized(pkg.subtitle, language)}
                            </p>
                          </div>

                          <div>
                            <h4 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7A614B] mb-1.5">
                              {pickLocalized(pkg.coverageHeading, language)}
                            </h4>
                            <ul className="space-y-1 text-xs text-[#3C2816]">
                              {features.map((feat, i) => (
                                <li key={i} className="flex items-start gap-1.5">
                                  <span className="text-[#B58938] mt-0.5">✦</span>
                                  <span>{feat}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>

                        <div className="space-y-3 pt-2 border-t border-[#F0E3CC]">
                          <div className="flex items-center gap-2 text-xs text-[#6D5540]">
                            <span>{pickLocalized(pkg.durationLabel, language)}</span>
                            <span aria-hidden="true">·</span>
                            <span>{pickLocalized(pkg.modeLabel, language)}</span>
                          </div>
                          <div className="flex items-center justify-between gap-3">
                            <strong className="font-display text-2xl font-bold text-[#2A1400] tabular-nums">
                              {pkg.priceDisplay || formatInrPrice(pkg.priceInr)}
                            </strong>
                            <button
                              type="button"
                              onClick={() =>
                                openInquiryModal(
                                  '',
                                  `${title} (${pkg.priceDisplay || formatInrPrice(pkg.priceInr)})`
                                )
                              }
                              className="rounded-full bg-[#79131E] hover:bg-[#5E0D16] px-4 py-2 text-xs font-semibold text-[#FCF7EE] transition-colors whitespace-nowrap shrink-0"
                            >
                              {pickLocalized(pkg.ctaText, language)}
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>

              {/* Right Column: Featured Tall Card (One-to-One Consultation) */}
              <div className="lg:col-span-6 flex flex-col gap-6">
                {featuredPackages.map((pkg) => {
                  const title = pickLocalized(pkg.title, language);
                  const features = isHi ? pkg.featuresHi : pkg.featuresEn;
                  return (
                    <article
                      key={pkg.id}
                      className="rounded-2xl border border-[#E5D6BC] bg-[#FFFDF9] overflow-hidden shadow-sm flex flex-col flex-1"
                    >
                      <CmsImage
                        mediaId={pkg.imageMediaId}
                        mediaById={mediaById}
                        language={language}
                        fallbackTitle={title}
                        className="w-full h-60 sm:h-72"
                        imgClassName="w-full h-full object-cover"
                      />
                      <div className="p-6 sm:p-8 flex-1 flex flex-col justify-between gap-6">
                        <div className="space-y-4">
                          <div>
                            <h3 className="font-display text-3xl sm:text-4xl font-medium text-[#58131A]">
                              {title}
                            </h3>
                            <p className="text-sm text-[#5C4735] mt-1.5">
                              {pickLocalized(pkg.subtitle, language)}
                            </p>
                          </div>

                          <div>
                            <h4 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7A614B] mb-2">
                              {pickLocalized(pkg.coverageHeading, language)}
                            </h4>
                            <ul className="space-y-2 text-sm text-[#3C2816]">
                              {features.map((feat, i) => (
                                <li key={i} className="flex items-start gap-2">
                                  <span className="text-[#B58938] mt-0.5">✦</span>
                                  <span>{feat}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>

                        <div className="space-y-3 pt-4 border-t border-[#F0E3CC]">
                          <div className="flex items-center gap-2 text-xs text-[#6D5540]">
                            <span>{pickLocalized(pkg.durationLabel, language)}</span>
                            <span aria-hidden="true">·</span>
                            <span>{pickLocalized(pkg.modeLabel, language)}</span>
                          </div>
                          <div className="flex items-center justify-between gap-4">
                            <strong className="font-display text-3xl font-bold text-[#2A1400] tabular-nums">
                              {pkg.priceDisplay || formatInrPrice(pkg.priceInr)}
                            </strong>
                            <button
                              type="button"
                              onClick={() =>
                                openInquiryModal(
                                  '',
                                  `${title} (${pkg.priceDisplay || formatInrPrice(pkg.priceInr)})`
                                )
                              }
                              className="rounded-full bg-[#79131E] hover:bg-[#5E0D16] px-6 py-2.5 text-xs font-semibold text-[#FCF7EE] transition-colors whitespace-nowrap shrink-0"
                            >
                              {pickLocalized(pkg.ctaText, language)}
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>

            {/* Urgent Consultation Deep Crimson Banner */}
            {content.urgentPackage.isActive && (
              <div className="mt-6 rounded-2xl bg-[#79131E] text-[#FCF7EE] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-md">
                <div className="space-y-1.5 max-w-xl">
                  <p className="text-[11px] font-semibold tracking-[0.2em] uppercase text-[#DFBE73]">
                    {pickLocalized(content.urgentPackage.eyebrow, language)}
                  </p>
                  <h3 className="font-display text-3xl font-medium">
                    {pickLocalized(content.urgentPackage.title, language)}
                  </h3>
                  <p className="text-sm text-[#FCF7EE]/85">
                    {pickLocalized(content.urgentPackage.description, language)}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-4 shrink-0">
                  <strong className="font-display text-3xl sm:text-4xl font-bold tabular-nums">
                    {content.urgentPackage.priceDisplay ||
                      formatInrPrice(content.urgentPackage.priceInr)}
                  </strong>
                  <button
                    type="button"
                    onClick={() => openInquiryModal('', urgentLabel)}
                    className="inline-flex items-center gap-2 rounded-full bg-[#DFBE73] hover:bg-[#D4B46A] px-5 py-2.5 text-xs sm:text-sm font-semibold text-[#2A1400] transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>{pickLocalized(content.urgentPackage.ctaText, language)}</span>
                    <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}

            <p className="mt-6 text-center text-xs text-[#6D5540] max-w-2xl mx-auto">
              {pickLocalized(content.urgentPackage.footnote, language)}
            </p>
          </div>
        </section>

        {/* SECTION 4: CHART BRIDGE ("Your chart is the starting point...") */}
        {content.chartBridge.isVisible && (
          <section className="bg-[#FCF7EE] py-16 sm:py-20 px-4 sm:px-6 border-t border-[#EADBC1]">
            <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-6">
                <div className="rounded-2xl border border-[#DFC9A6] p-2 bg-[#F4EAD6] shadow-sm">
                  <CmsImage
                    mediaId={content.chartBridge.imageMediaId}
                    assignment={assignments.chart_bridge}
                    mediaById={mediaById}
                    language={language}
                    fallbackTitle={pickLocalized(content.astrologer.astrologerName, language)}
                    className="w-full aspect-[4/3] rounded-xl"
                    imgClassName="w-full h-full object-cover"
                  />
                </div>
              </div>

              <div className="lg:col-span-6 space-y-5">
                <h2 className="font-display text-3xl sm:text-5xl font-normal text-[#2A1400] leading-tight text-balance">
                  {pickLocalized(content.chartBridge.headlineStart, language)}{' '}
                  <em className="italic text-[#79131E] font-medium">
                    {pickLocalized(content.chartBridge.headlineAccent, language)}
                  </em>
                </h2>
                <p className="text-sm sm:text-base text-[#5C4735] leading-relaxed">
                  {pickLocalized(content.chartBridge.description, language)}
                </p>
                <div className="rounded-xl border border-[#E5D6BC] bg-[#F7EDDD] p-4 flex items-start gap-3">
                  <span className="text-[#79131E] text-base leading-6" aria-hidden="true">
                    ✦
                  </span>
                  <p className="text-sm font-medium text-[#2A1400]">
                    {pickLocalized(content.chartBridge.highlightNote, language)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openInquiryModal()}
                  className="inline-flex items-center gap-3 rounded-full bg-[#79131E] hover:bg-[#5E0D16] pl-6 pr-2 py-2.5 text-base font-display font-medium text-[#FCF7EE] transition-colors shadow-md"
                >
                  <span>{pickLocalized(content.chartBridge.ctaText, language)}</span>
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#D4B46A] text-[#2A1400]">
                    <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                  </span>
                </button>
              </div>
            </div>
          </section>
        )}

        {/* SECTION 5: CONSULTATION PROCESS */}
        <section
          id="how-it-works"
          className="bg-[#F4EAD6] py-16 sm:py-20 px-4 sm:px-6 border-t border-[#E5D6BC]"
        >
          <div className="max-w-6xl mx-auto">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <p className="text-[11px] font-semibold tracking-[0.22em] uppercase text-[#7A614B] mb-3">
                ✧ {pickLocalized(content.settings.processHeader.eyebrow, language)} ✧
              </p>
              <h2 className="font-display text-3xl sm:text-5xl font-normal text-[#2A1400] text-balance leading-tight mb-4">
                {pickLocalized(content.settings.processHeader.headlineStart, language)}{' '}
                <em className="italic text-[#79131E] font-medium">
                  {pickLocalized(content.settings.processHeader.headlineAccent, language)}
                </em>
              </h2>
              <p className="text-sm sm:text-base text-[#5C4735]">
                {pickLocalized(content.settings.processHeader.description, language)}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {activeProcessSteps.map((step) => (
                <article key={step.id} className="text-center space-y-4">
                  <div className="relative pt-4">
                    <span className="relative z-10 inline-flex items-center justify-center w-9 h-9 rounded-full bg-[#79131E] text-[#FCF7EE] text-xs font-semibold tabular-nums shadow-sm -mb-4">
                      {step.stepNumber}
                    </span>
                    <div className="rounded-t-[130px] rounded-b-2xl border border-[#D4B46A] bg-[#DFBE73]/40 p-2 overflow-hidden shadow-sm">
                      <CmsImage
                        mediaId={step.imageMediaId}
                        mediaById={mediaById}
                        language={language}
                        fallbackTitle={pickLocalized(step.title, language)}
                        className="w-full aspect-[4/3] rounded-t-[120px] rounded-b-xl"
                        imgClassName="w-full h-full object-cover"
                      />
                    </div>
                  </div>
                  <h3 className="font-display text-2xl sm:text-3xl font-medium text-[#2A1400]">
                    {pickLocalized(step.title, language)}
                  </h3>
                  <p className="text-sm text-[#5C4735] max-w-xs mx-auto leading-relaxed">
                    {pickLocalized(step.description, language)}
                  </p>
                </article>
              ))}
            </div>

            <p className="mt-10 text-center text-xs text-[#6D5540]">
              {pickLocalized(content.settings.processHeader.disclaimer, language)}
            </p>
          </div>
        </section>

        {/* SECTION 6 & 7: PUBLIC APPEARANCES + MANISH ASTROLOGY IN THE MEDIA */}
        <MediaAndAppearancesSection
          language={language}
          appearances={content.appearances}
          mediaCoverage={content.mediaCoverage}
          carousel={content.mediaCarousel}
          mediaById={mediaById}
        />

        {/* SECTION 8: WHY SPEAK ONE-ON-ONE */}
        <section className="bg-[#F4EAD6] py-16 sm:py-20 px-4 sm:px-6 border-t border-[#E5D6BC]">
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {/* Left Crimson Block */}
            <div className="lg:col-span-5 rounded-3xl bg-[#79131E] text-[#FCF7EE] p-8 sm:p-10 flex flex-col justify-between gap-6 shadow-md">
              <div className="space-y-4">
                <p className="text-[11px] font-semibold tracking-[0.2em] uppercase text-[#DFBE73]">
                  ✧ {pickLocalized(content.whySection.eyebrow, language)} ✧
                </p>
                <h2 className="font-display text-3xl sm:text-4xl leading-tight font-normal">
                  {pickLocalized(content.whySection.headlineStart, language)}{' '}
                  <em className="italic text-[#F4DDA5]">
                    {pickLocalized(content.whySection.headlineAccent, language)}
                  </em>
                </h2>
                <p className="text-sm text-[#FCF7EE]/85 leading-relaxed">
                  {pickLocalized(content.whySection.description, language)}
                </p>
              </div>
              <div>
                <button
                  type="button"
                  onClick={() => openInquiryModal()}
                  className="inline-flex items-center gap-3 rounded-full bg-[#DFBE73] hover:bg-[#D4B46A] pl-5 pr-2 py-2 text-sm font-semibold text-[#2A1400] transition-colors"
                >
                  <span>{pickLocalized(content.whySection.ctaText, language)}</span>
                  <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-[#79131E] text-[#FCF7EE]">
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </button>
              </div>
            </div>

            {/* Right 4 Numbered Quote Rows */}
            <div className="lg:col-span-7 flex flex-col justify-between divide-y divide-[#DFC9A6]">
              {activeReasons.map((reason) => (
                <article key={reason.id} className="py-5 first:pt-2 last:pb-2 flex items-start gap-5">
                  <span className="font-display text-2xl font-semibold text-[#B58938] tabular-nums shrink-0 pt-0.5">
                    {reason.numberLabel}
                  </span>
                  <div className="space-y-1">
                    <h3 className="font-display text-2xl font-medium text-[#2A1400]">
                      {pickLocalized(reason.quote, language)}
                    </h3>
                    <p className="text-sm text-[#5C4735]">
                      {pickLocalized(reason.description, language)}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 8B: WHAT THE CONVERSATION CAN OFFER (3 Jewel-Toned Cards) */}
        <section className="bg-[#F7EDDD] py-16 sm:py-20 px-4 sm:px-6 border-t border-[#E5D6BC]">
          <div className="max-w-6xl mx-auto">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <p className="text-[11px] font-semibold tracking-[0.22em] uppercase text-[#7A614B] mb-3">
                ✧ {pickLocalized(content.whySection.offerEyebrow, language)} ✧
              </p>
              <h2 className="font-display text-3xl sm:text-5xl font-normal text-[#2A1400] text-balance leading-tight mb-4">
                {pickLocalized(content.whySection.offerHeadlineStart, language)}{' '}
                <em className="italic text-[#79131E] font-medium">
                  {pickLocalized(content.whySection.offerHeadlineAccent, language)}
                </em>
              </h2>
              <p className="text-sm sm:text-base text-[#5C4735]">
                {pickLocalized(content.whySection.offerDescription, language)}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {activeOfferCards.map((card) => {
                const bgClass =
                  card.theme === 'crimson'
                    ? 'bg-[#79131E]'
                    : card.theme === 'navy'
                      ? 'bg-[#173254]'
                      : 'bg-[#3D523A]';
                return (
                  <article
                    key={card.id}
                    className={`${bgClass} text-[#FCF7EE] rounded-2xl p-7 min-h-[260px] flex flex-col justify-between relative overflow-hidden shadow-md`}
                  >
                    <span
                      className="text-[11px] font-semibold tracking-[0.18em] uppercase text-[#DFBE73]"
                    >
                      {pickLocalized(card.kicker, language)}
                    </span>
                    <div className="space-y-2 relative z-10">
                      <h3 className="font-display text-2xl sm:text-3xl font-medium leading-snug">
                        {pickLocalized(card.title, language)}
                      </h3>
                      <p className="text-sm text-[#FCF7EE]/85 leading-relaxed">
                        {pickLocalized(card.description, language)}
                      </p>
                    </div>
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -bottom-3 right-4 text-7xl text-white/10 font-serif select-none"
                    >
                      {card.symbol}
                    </span>
                  </article>
                );
              })}
            </div>

            <p className="mt-8 text-center text-xs text-[#6D5540]">
              {pickLocalized(content.whySection.offerFootnote, language)}
            </p>
          </div>
        </section>

        {/* SECTION 9: CUSTOMER EXPERIENCES / TESTIMONIALS */}
        <TestimonialsCarousel
          language={language}
          eyebrow={pickLocalized(content.settings.testimonialsHeader.eyebrow, language)}
          headline={pickLocalized(content.settings.testimonialsHeader.headline, language)}
          description={pickLocalized(content.settings.testimonialsHeader.description, language)}
          testimonials={content.testimonials}
          mediaById={mediaById}
        />

        {/* SECTION 10: MEET YOUR ASTROLOGER */}
        <section
          id="about"
          className="bg-[#FCF7EE] py-16 sm:py-20 px-4 sm:px-6 border-t border-[#EADBC1]"
        >
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-5">
              <p className="text-[11px] font-semibold tracking-[0.22em] uppercase text-[#7A614B]">
                ✧ {pickLocalized(content.astrologer.eyebrow, language)} ✧
              </p>
              <h2 className="font-display text-3xl sm:text-5xl font-normal text-[#2A1400] leading-tight text-balance">
                {pickLocalized(content.astrologer.headlineStart, language)}{' '}
                <em className="italic text-[#79131E] font-medium">
                  {pickLocalized(content.astrologer.headlineAccent, language)}
                </em>
              </h2>
              <p className="text-sm font-semibold text-[#79131E]">
                {pickLocalized(content.astrologer.astrologerName, language)}
              </p>
              <p className="text-sm sm:text-base text-[#5C4735] leading-relaxed">
                {pickLocalized(content.astrologer.introParagraph, language)}
              </p>
              <p className="text-sm text-[#5C4735] leading-relaxed">
                {pickLocalized(content.astrologer.experienceSummary, language)}
              </p>

              {/* Consultation Areas as clean unboxed typographic list */}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-[#7A614B]">
                {content.astrologer.consultationAreas.map((area, idx) => (
                  <span key={idx} className="inline-flex items-center gap-3">
                    {idx > 0 && <span aria-hidden="true">·</span>}
                    <span>{pickLocalized(area, language)}</span>
                  </span>
                ))}
              </div>

              <div className="flex flex-wrap gap-3 pt-1">
                {content.astrologer.badges.map((badge, i) => (
                  <div
                    key={i}
                    className="rounded-xl border border-[#E5D6BC] bg-[#FFFDF9] px-4 py-2.5 text-xs font-medium text-[#2A1400] inline-flex items-center gap-2"
                  >
                    <ShieldCheck className="w-4 h-4 text-[#79131E]" aria-hidden="true" />
                    <span>{pickLocalized(badge, language)}</span>
                  </div>
                ))}
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => openInquiryModal()}
                  className="inline-flex items-center gap-3 rounded-full bg-[#DFBE73] hover:bg-[#D4B46A] pl-6 pr-2 py-2.5 text-sm font-semibold text-[#2A1400] transition-colors shadow-sm"
                >
                  <span>{pickLocalized(content.astrologer.ctaText, language)}</span>
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#79131E] text-[#FCF7EE]">
                    <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                  </span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-6 space-y-4">
              <div className="rounded-2xl border border-[#DFC9A6] p-2 bg-[#F4EAD6] shadow-md">
                <CmsImage
                  mediaId={content.astrologer.mainImageMediaId}
                  assignment={assignments.astrologer_main}
                  mediaById={mediaById}
                  language={language}
                  fallbackTitle={pickLocalized(content.astrologer.astrologerName, language)}
                  className="w-full h-[380px] sm:h-[440px] rounded-xl"
                  imgClassName="w-full h-full object-cover"
                />
              </div>
              {content.astrologer.galleryMediaIds.length > 0 && (
                <div className="grid grid-cols-2 gap-4">
                  {content.astrologer.galleryMediaIds.slice(0, 2).map((gId) => (
                    <div
                      key={gId}
                      className="rounded-xl border border-[#E5D6BC] overflow-hidden bg-[#FFFDF9]"
                    >
                      <CmsImage
                        mediaId={gId}
                        mediaById={mediaById}
                        language={language}
                        className="w-full h-32"
                        imgClassName="w-full h-full object-cover"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* SECTION 11: FAQ ACCORDION */}
        <section
          id="questions"
          className="bg-[#FCF7EE] py-16 sm:py-20 px-4 sm:px-6 border-t border-[#EADBC1]"
        >
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-[#DFC9A6] p-2 bg-[#F4EAD6] shadow-sm">
                <CmsImage
                  mediaId={content.astrologer.faqSideImageMediaId}
                  assignment={assignments.faq_side}
                  mediaById={mediaById}
                  language={language}
                  fallbackTitle={pickLocalized(content.astrologer.astrologerName, language)}
                  className="w-full aspect-[4/3] lg:aspect-[3/4] rounded-xl"
                  imgClassName="w-full h-full object-cover"
                />
              </div>
            </div>

            <div className="lg:col-span-7 space-y-6">
              <div>
                <p className="text-[11px] font-semibold tracking-[0.22em] uppercase text-[#7A614B] mb-2">
                  ✧ {pickLocalized(content.settings.faqHeader.eyebrow, language)} ✧
                </p>
                <h2 className="font-display text-3xl sm:text-5xl font-normal text-[#2A1400] leading-tight mb-2">
                  {pickLocalized(content.settings.faqHeader.headlineStart, language)}{' '}
                  <em className="italic text-[#79131E] font-medium">
                    {pickLocalized(content.settings.faqHeader.headlineAccent, language)}
                  </em>
                </h2>
                <p className="text-sm text-[#5C4735]">
                  {pickLocalized(content.settings.faqHeader.description, language)}
                </p>
              </div>

              <div className="divide-y divide-[#E5D6BC] border-y border-[#E5D6BC]">
                {activeFaqs.map((faq) => {
                  const isOpen = openFaqId === faq.id;
                  return (
                    <div key={faq.id} className="py-4">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                        className="w-full flex items-center justify-between gap-4 text-left font-display text-xl sm:text-2xl font-medium text-[#2A1400] hover:text-[#79131E] transition-colors"
                      >
                        <span className="flex items-start gap-2.5">
                          <span className="text-[#B58938] text-base mt-1" aria-hidden="true">
                            ✧
                          </span>
                          <span>{pickLocalized(faq.question, language)}</span>
                        </span>
                        <ChevronDown
                          className={`w-5 h-5 text-[#7A614B] shrink-0 transition-transform ${
                            isOpen ? 'rotate-180 text-[#79131E]' : ''
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <p className="mt-3 pl-6 text-sm text-[#5C4735] leading-relaxed">
                          {pickLocalized(faq.answer, language)}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 12: FINAL CONVERSION BANNER */}
        <section
          id="inquiry"
          className="bg-[#FCF7EE] py-16 sm:py-20 px-4 sm:px-6 border-t border-[#EADBC1]"
        >
          <div className="max-w-4xl mx-auto rounded-3xl border border-[#E5D6BC] bg-[#F7EDDD] p-8 sm:p-14 text-center space-y-5 shadow-sm">
            <p className="text-[11px] font-semibold tracking-[0.22em] uppercase text-[#7A614B]">
              ✧ {pickLocalized(content.settings.finalCta.eyebrow, language)} ✧
            </p>
            <h2 className="font-display text-3xl sm:text-5xl font-normal text-[#2A1400] text-balance leading-tight">
              {pickLocalized(content.settings.finalCta.headline, language)}
            </h2>
            <p className="text-sm sm:text-base text-[#5C4735] max-w-xl mx-auto leading-relaxed">
              {pickLocalized(content.settings.finalCta.description, language)}
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => openInquiryModal()}
                className="inline-flex items-center gap-3 rounded-full bg-[#79131E] hover:bg-[#5E0D16] pl-7 pr-2 py-2.5 text-lg font-display font-medium text-[#FCF7EE] transition-colors shadow-md"
              >
                <span>{pickLocalized(content.settings.finalCta.ctaText, language)}</span>
                <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#D4B46A] text-[#2A1400]">
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                </span>
              </button>
            </div>
            <p className="text-xs text-[#6D5540]">
              {pickLocalized(content.settings.finalCta.footnote, language)}
            </p>
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="bg-[#F4EAD6] text-[#2A1400] border-t border-[#E5D6BC] px-4 sm:px-6 pt-14 pb-10">
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-[#DFC9A6]">
          <div className="md:col-span-5 space-y-4">
            <CmsImage
              mediaId={content.settings.logoMediaId}
              assignment={assignments.footer_emblem}
              mediaById={mediaById}
              language={language}
              fallbackTitle={pickLocalized(content.settings.brandName, language)}
              className="h-11 w-full max-w-[260px]"
              imgClassName="h-full w-full object-contain object-left"
            />
            <p className="text-sm text-[#5C4735] max-w-xs">
              {pickLocalized(content.footer.tagline, language)}
            </p>
            <div className="flex items-center gap-3 text-xs font-medium text-[#79131E]">
              <a
                href={`tel:${content.footer.phoneNumber.replace(/\s+/g, '')}`}
                className="inline-flex items-center gap-1.5 hover:underline"
              >
                <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{content.footer.phoneNumber}</span>
              </a>
              <span aria-hidden="true">·</span>
              <a
                href={sanitizeExternalUrl(content.footer.instagramUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:underline"
              >
                Instagram
              </a>
            </div>
          </div>

          <nav aria-label={pickLocalized(content.footer.exploreHeading, language)} className="md:col-span-3 space-y-2.5 text-sm">
            <h3 className="text-xs font-semibold tracking-[0.16em] uppercase text-[#7A614B] mb-3">
              {pickLocalized(content.footer.exploreHeading, language)}
            </h3>
            <a href="#consultations" className="block hover:text-[#79131E]">
              {isHi ? 'परामर्श विषय' : 'Consultations'}
            </a>
            <a href="#pricing" className="block hover:text-[#79131E]">
              {isHi ? 'शुल्क एवं पैकेज' : 'Pricing'}
            </a>
            <a href="#how-it-works" className="block hover:text-[#79131E]">
              {isHi ? 'प्रक्रिया' : 'How it works'}
            </a>
            <a href="#about" className="block hover:text-[#79131E]">
              {isHi ? 'मनीष जी के बारे में' : 'About Manish'}
            </a>
            <button
              type="button"
              onClick={() => openInquiryModal()}
              className="block text-left hover:text-[#79131E]"
            >
              {isHi ? 'अपना प्रश्न साझा करें' : 'Share your question'}
            </button>
          </nav>

          <nav aria-label={pickLocalized(content.footer.infoHeading, language)} className="md:col-span-4 space-y-2.5 text-sm">
            <h3 className="text-xs font-semibold tracking-[0.16em] uppercase text-[#7A614B] mb-3">
              {pickLocalized(content.footer.infoHeading, language)}
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('/privacy-policy')}
              className="block text-left hover:text-[#79131E]"
            >
              {isHi ? 'गोपनीयता नीति' : 'Privacy policy'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/terms-and-conditions')}
              className="block text-left hover:text-[#79131E]"
            >
              {isHi ? 'नियम और शर्तें' : 'Terms & conditions'}
            </button>
          </nav>
        </div>

        <div className="max-w-6xl mx-auto pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#6D5540]">
          <span>{pickLocalized(content.footer.copyrightText, language)}</span>
          <span>{pickLocalized(content.footer.creditText, language)}</span>
        </div>
      </footer>

      {/* Consultation Inquiry Modal (3-step wizard) */}
      <InquiryModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        language={language}
        services={activeServices}
        packages={activePackages}
        urgentPackageTitle={urgentLabel}
        initialTopic={modalTopic}
        initialFormat={modalFormat}
      />
    </div>
  );
}
