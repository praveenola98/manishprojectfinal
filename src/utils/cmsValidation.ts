import type {
  CropSettings,
  ImageAssignment,
  ImageCategory,
  InquiryPayload,
  Language,
  LocalizedText,
  MediaAsset,
} from '../types/cms';

export function pickLocalized(
  text: LocalizedText | undefined,
  lang: Language,
  fallback = ''
): string {
  if (!text) return fallback;
  const primary = lang === 'hi' ? text.hi : text.en;
  if (primary && primary.trim().length > 0) return primary;
  const secondary = lang === 'hi' ? text.en : text.hi;
  return secondary && secondary.trim().length > 0 ? secondary : fallback;
}

export function isSafeHttpOrRelativeUrl(rawUrl: string | undefined | null): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function sanitizeExternalUrl(rawUrl: string | undefined | null, fallback = '#'): string {
  return isSafeHttpOrRelativeUrl(rawUrl) ? rawUrl!.trim() : fallback;
}

export function sortAndFilterActive<T extends { displayOrder: number; isActive: boolean }>(
  items: T[]
): T[] {
  return [...items]
    .filter((item) => item.isActive)
    .sort((a, b) => a.displayOrder - b.displayOrder);
}

export function validateInquiryPayload(payload: Partial<InquiryPayload>): {
  valid: boolean;
  errors: Record<string, string>;
} {
  const errors: Record<string, string> = {};

  if (!payload.fullName || payload.fullName.trim().length < 2) {
    errors.fullName = 'Please enter your full name.';
  }
  const email = payload.email?.trim() ?? '';
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'Please enter a valid email address.';
  }
  const phoneDigits = (payload.phone ?? '').replace(/\D/g, '');
  if (phoneDigits.length < 8 || phoneDigits.length > 15) {
    errors.phone = 'Please enter a valid phone number.';
  }
  const waDigits = (payload.whatsapp ?? '').replace(/\D/g, '');
  if (waDigits.length < 8 || waDigits.length > 15) {
    errors.whatsapp = 'Please enter a valid WhatsApp number.';
  }
  if (!payload.dateOfBirth || payload.dateOfBirth.trim().length < 4) {
    errors.dateOfBirth = 'Please provide your date of birth.';
  }
  if (!payload.approximateBirthTime && (!payload.timeOfBirth || payload.timeOfBirth.trim().length < 2)) {
    errors.timeOfBirth = 'Please provide birth time or check approximate birth time.';
  }
  if (!payload.placeOfBirth || payload.placeOfBirth.trim().length < 2) {
    errors.placeOfBirth = 'Please enter your place of birth.';
  }
  if (!payload.consultationTopic || payload.consultationTopic.trim().length < 2) {
    errors.consultationTopic = 'Please choose a consultation topic.';
  }
  if (!payload.preferredFormat || payload.preferredFormat.trim().length < 2) {
    errors.preferredFormat = 'Please select a preferred consultation format.';
  }
  if (!payload.preferredDate || payload.preferredDate.trim().length < 4) {
    errors.preferredDate = 'Please choose a preferred date.';
  }
  if (!payload.preferredTime || payload.preferredTime.trim().length < 2) {
    errors.preferredTime = 'Please select a preferred time window.';
  }
  if (!payload.detailedQuestion || payload.detailedQuestion.trim().length < 10) {
    errors.detailedQuestion = 'Please share a brief description of your question (at least 10 characters).';
  }
  if (!payload.consentAccepted) {
    errors.consentAccepted = 'Please accept the consultation inquiry consent.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function resolveMediaAsset(
  mediaById: Record<string, MediaAsset>,
  mediaId: string | undefined,
  options?: {
    isMobile?: boolean;
    assignment?: ImageAssignment;
  }
): {
  url: string | null;
  alt: (lang: Language) => string;
  objectPosition: string;
  scale: number;
  isVisible: boolean;
} {
  if (options?.assignment && !options.assignment.isVisible) {
    return {
      url: null,
      alt: () => '',
      objectPosition: '50% 50%',
      scale: 1,
      isVisible: false,
    };
  }

  const primaryAsset = mediaId ? mediaById[mediaId] : undefined;
  const mobileOverrideAsset =
    options?.isMobile && options?.assignment?.mobileMediaId
      ? mediaById[options.assignment.mobileMediaId]
      : undefined;

  const chosen = mobileOverrideAsset?.isActive
    ? mobileOverrideAsset
    : primaryAsset?.isActive
      ? primaryAsset
      : undefined;

  if (!chosen) {
    return {
      url: null,
      alt: () => 'Manish Astrology',
      objectPosition: '50% 50%',
      scale: 1,
      isVisible: true,
    };
  }

  const chosenUrl =
    options?.isMobile && chosen.mobileUrl && isSafeHttpOrRelativeUrl(chosen.mobileUrl)
      ? chosen.mobileUrl
      : chosen.url;

  const crop: CropSettings = options?.assignment?.cropOverride ?? chosen.crop ?? {
    x: 50,
    y: 50,
    zoom: 1,
  };

  return {
    url: isSafeHttpOrRelativeUrl(chosenUrl) ? chosenUrl : null,
    alt: (lang: Language) => (lang === 'hi' ? chosen.altHi : chosen.altEn) || chosen.title,
    objectPosition: `${Math.min(100, Math.max(0, crop.x))}% ${Math.min(100, Math.max(0, crop.y))}%`,
    scale: Math.min(2.5, Math.max(1, crop.zoom || 1)),
    isVisible: true,
  };
}

export function filterMediaLibrary(
  items: MediaAsset[],
  categoryFilter: ImageCategory | 'all',
  searchQuery: string
): MediaAsset[] {
  const q = searchQuery.trim().toLowerCase();
  return [...items]
    .filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.altEn.toLowerCase().includes(q) ||
        item.altHi.toLowerCase().includes(q) ||
        item.sectionKey.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => a.displayOrder - b.displayOrder);
}

export function formatInrPrice(amount: number): string {
  const safe = Number.isFinite(amount) && amount >= 0 ? Math.round(amount) : 0;
  return `₹${safe.toLocaleString('en-IN')}`;
}
