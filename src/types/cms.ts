export type Language = 'hi' | 'en';

export interface LocalizedText {
  hi: string;
  en: string;
}

export type ImageCategory =
  | 'homepage'
  | 'branding'
  | 'services'
  | 'packages'
  | 'process'
  | 'appearances'
  | 'media'
  | 'testimonials'
  | 'astrologer'
  | 'about'
  | 'backgrounds'
  | 'banners'
  | 'footer'
  | 'mobile'
  | 'other';

export interface CropSettings {
  x: number; // 0-100 percentage focal X
  y: number; // 0-100 percentage focal Y
  zoom: number; // 1.0 - 2.5
  width?: number;
  height?: number;
}

export interface MediaAsset {
  id: string;
  title: string;
  altHi: string;
  altEn: string;
  descriptionHi: string;
  descriptionEn: string;
  category: ImageCategory;
  sectionKey: string;
  url: string;
  mobileUrl?: string;
  mimeType: string;
  fileSizeBytes: number;
  width: number;
  height: number;
  crop: CropSettings;
  displayOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ImageAssignment {
  slotKey: string;
  label: string;
  category: ImageCategory;
  mediaId: string;
  mobileMediaId?: string;
  cropOverride?: CropSettings;
  dimensionHint?: string;
  isVisible: boolean;
}

export interface HeroHighlight {
  id: string;
  title: LocalizedText;
  subtitle: LocalizedText;
  icon: string;
}

export interface HeroContent {
  announcementText: LocalizedText;
  announcementCta: LocalizedText;
  eyebrow: LocalizedText;
  headlineStart: LocalizedText;
  headlineAccent: LocalizedText;
  description: LocalizedText;
  primaryCtaText: LocalizedText;
  primaryCtaTarget: string;
  headerCtaText: LocalizedText;
  badgeTopTitle: LocalizedText;
  badgeTopStrong: LocalizedText;
  badgeSideText: LocalizedText;
  highlights: HeroHighlight[];
  showPortrait: boolean;
  showBadges: boolean;
  showHighlights: boolean;
  heroImageMediaId: string;
  heroMobileImageMediaId?: string;
}

export interface ServiceItem {
  id: string;
  numberLabel: string;
  title: LocalizedText;
  description: LocalizedText;
  ctaText: LocalizedText;
  imageMediaId: string;
  displayOrder: number;
  isActive: boolean;
}

export interface PackageItem {
  id: string;
  slug: string;
  title: LocalizedText;
  subtitle: LocalizedText;
  coverageHeading: LocalizedText;
  featuresHi: string[];
  featuresEn: string[];
  durationLabel: LocalizedText;
  modeLabel: LocalizedText;
  priceInr: number;
  priceDisplay: string;
  ctaText: LocalizedText;
  imageMediaId: string;
  layoutVariant: 'compact' | 'featured';
  displayOrder: number;
  isActive: boolean;
}

export interface UrgentPackageConfig {
  eyebrow: LocalizedText;
  title: LocalizedText;
  description: LocalizedText;
  priceInr: number;
  priceDisplay: string;
  ctaText: LocalizedText;
  footnote: LocalizedText;
  imageMediaId: string;
  isActive: boolean;
}

export interface ChartBridgeSection {
  eyebrow: LocalizedText;
  headlineStart: LocalizedText;
  headlineAccent: LocalizedText;
  description: LocalizedText;
  highlightNote: LocalizedText;
  ctaText: LocalizedText;
  imageMediaId: string;
  isVisible: boolean;
}

export interface ProcessStepItem {
  id: string;
  stepNumber: string;
  title: LocalizedText;
  description: LocalizedText;
  imageMediaId: string;
  cardOverlayTitle?: LocalizedText;
  cardOverlaySubtitle?: LocalizedText;
  displayOrder: number;
  isActive: boolean;
}

export interface PublicAppearanceItem {
  id: string;
  caption: LocalizedText;
  eventLocation: LocalizedText;
  imageMediaId: string;
  displayOrder: number;
  isActive: boolean;
}

export interface MediaCoverageItem {
  id: string;
  publicationName: string;
  headline: LocalizedText;
  articleUrl: string;
  imageMediaId: string;
  displayOrder: number;
  isActive: boolean;
}

export interface MediaCarouselSettings {
  appearancesEyebrow: LocalizedText;
  appearancesHeadingStart: LocalizedText;
  appearancesHighlightNumber: string;
  appearancesHeadingEnd: LocalizedText;
  mediaEyebrow: LocalizedText;
  mediaHeading: LocalizedText;
  mediaHeadingAccent: LocalizedText;
  autoplay: boolean;
  speedSeconds: number;
  direction: 'left' | 'right';
  cardWidthPx: number;
  cardGapPx: number;
  pauseOnHover: boolean;
}

export interface WhyReasonItem {
  id: string;
  numberLabel: string;
  quote: LocalizedText;
  description: LocalizedText;
  displayOrder: number;
  isActive: boolean;
}

export interface WhySectionConfig {
  eyebrow: LocalizedText;
  headlineStart: LocalizedText;
  headlineAccent: LocalizedText;
  description: LocalizedText;
  ctaText: LocalizedText;
  backgroundMediaId?: string;
  reasons: WhyReasonItem[];
  offerEyebrow: LocalizedText;
  offerHeadlineStart: LocalizedText;
  offerHeadlineAccent: LocalizedText;
  offerDescription: LocalizedText;
  offerFootnote: LocalizedText;
  offerCards: Array<{
    id: string;
    kicker: LocalizedText;
    title: LocalizedText;
    description: LocalizedText;
    theme: 'crimson' | 'navy' | 'sage';
    symbol: string;
    imageMediaId?: string;
    displayOrder: number;
    isActive: boolean;
  }>;
}

export interface TestimonialItem {
  id: string;
  clientName: string;
  location: string;
  quote: LocalizedText;
  outcome: LocalizedText;
  imageMediaId: string;
  displayOrder: number;
  isActive: boolean;
}

export interface AstrologerProfileConfig {
  eyebrow: LocalizedText;
  headlineStart: LocalizedText;
  headlineAccent: LocalizedText;
  astrologerName: LocalizedText;
  introParagraph: LocalizedText;
  experienceSummary: LocalizedText;
  consultationAreas: LocalizedText[];
  badges: LocalizedText[];
  ctaText: LocalizedText;
  mainImageMediaId: string;
  faqSideImageMediaId: string;
  galleryMediaIds: string[];
}

export interface FaqItem {
  id: string;
  question: LocalizedText;
  answer: LocalizedText;
  displayOrder: number;
  isActive: boolean;
}

export interface FooterConfig {
  tagline: LocalizedText;
  exploreHeading: LocalizedText;
  infoHeading: LocalizedText;
  copyrightText: LocalizedText;
  creditText: LocalizedText;
  instagramUrl: string;
  phoneNumber: string;
  whatsappNumber: string;
  privacyPolicy: LocalizedText;
  termsConditions: LocalizedText;
  footerBannerMediaId?: string;
}

export interface SeoConfig {
  siteTitleHi: string;
  siteTitleEn: string;
  metaDescriptionHi: string;
  metaDescriptionEn: string;
  canonicalUrl: string;
  ogTitle: string;
  ogDescription: string;
  ogImageMediaId: string;
  keywords: string;
  structuredDataOrgName: string;
}

export interface WebsiteSettings {
  brandName: LocalizedText;
  defaultLanguage: Language;
  enableEnglish: boolean;
  enableHindi: boolean;
  adminNotifyEmail: string;
  logoMediaId: string;
  faviconMediaId: string;
  promoBannerMediaId?: string;
  showPromoBanner: boolean;
  promoBannerText: LocalizedText;
  servicesHeader: {
    eyebrow: LocalizedText;
    headlineStart: LocalizedText;
    headlineAccent: LocalizedText;
    description: LocalizedText;
    ctaText: LocalizedText;
    helperText: LocalizedText;
  };
  packagesHeader: {
    eyebrow: LocalizedText;
    headlineStart: LocalizedText;
    headlineAccent: LocalizedText;
    description: LocalizedText;
  };
  processHeader: {
    eyebrow: LocalizedText;
    headlineStart: LocalizedText;
    headlineAccent: LocalizedText;
    description: LocalizedText;
    disclaimer: LocalizedText;
  };
  testimonialsHeader: {
    eyebrow: LocalizedText;
    headline: LocalizedText;
    description: LocalizedText;
  };
  faqHeader: {
    eyebrow: LocalizedText;
    headlineStart: LocalizedText;
    headlineAccent: LocalizedText;
    description: LocalizedText;
  };
  finalCta: {
    eyebrow: LocalizedText;
    headline: LocalizedText;
    description: LocalizedText;
    ctaText: LocalizedText;
    footnote: LocalizedText;
  };
}

export interface SiteContentBundle {
  settings: WebsiteSettings;
  hero: HeroContent;
  services: ServiceItem[];
  packages: PackageItem[];
  urgentPackage: UrgentPackageConfig;
  chartBridge: ChartBridgeSection;
  processSteps: ProcessStepItem[];
  appearances: PublicAppearanceItem[];
  mediaCoverage: MediaCoverageItem[];
  mediaCarousel: MediaCarouselSettings;
  whySection: WhySectionConfig;
  testimonials: TestimonialItem[];
  astrologer: AstrologerProfileConfig;
  faqs: FaqItem[];
  footer: FooterConfig;
  seo: SeoConfig;
}

export interface InquiryPayload {
  fullName: string;
  email: string;
  phone: string;
  whatsapp: string;
  dateOfBirth: string;
  timeOfBirth: string;
  placeOfBirth: string;
  approximateBirthTime: boolean;
  consultationTopic: string;
  preferredFormat: string;
  preferredDate: string;
  preferredTime: string;
  detailedQuestion: string;
  consentAccepted: boolean;
  language: Language;
}

export interface InquiryRecord extends InquiryPayload {
  id: string;
  status: 'new' | 'reviewed' | 'scheduled' | 'archived';
  adminNotes: string;
  notifiedEmail: string;
  emailDeliveryStatus: string;
  createdAt: string;
}

export interface PublicSiteResponse {
  content: SiteContentBundle;
  mediaById: Record<string, MediaAsset>;
  assignments: Record<string, ImageAssignment>;
  publishedAt: string;
}

export interface AdminSiteResponse {
  draft: SiteContentBundle;
  published: SiteContentBundle;
  hasUnpublishedChanges: boolean;
  publishedAt: string;
  mediaLibrary: MediaAsset[];
  assignments: ImageAssignment[];
  inquiries: InquiryRecord[];
  emailLogs: Array<{
    id: string;
    inquiryId: string;
    recipientEmail: string;
    subject: string;
    status: string;
    createdAt: string;
  }>;
  adminProfile: {
    id: string;
    name: string;
    email: string;
    updatedAt: string;
  };
}
