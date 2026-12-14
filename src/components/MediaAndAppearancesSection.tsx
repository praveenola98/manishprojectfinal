import { useRef } from 'react';
import { ExternalLink } from 'lucide-react';
import type {
  Language,
  MediaAsset,
  MediaCarouselSettings,
  MediaCoverageItem,
  PublicAppearanceItem,
} from '../types/cms';
import { pickLocalized, sanitizeExternalUrl, sortAndFilterActive } from '../utils/cmsValidation';
import { CmsImage } from './CmsImage';

interface MediaAndAppearancesSectionProps {
  language: Language;
  appearances: PublicAppearanceItem[];
  mediaCoverage: MediaCoverageItem[];
  carousel: MediaCarouselSettings;
  mediaById: Record<string, MediaAsset>;
}

export function MediaAndAppearancesSection({
  language,
  appearances,
  mediaCoverage,
  carousel,
  mediaById,
}: MediaAndAppearancesSectionProps) {
  const activeAppearances = sortAndFilterActive(appearances);
  const activeMedia = sortAndFilterActive(mediaCoverage);

  // Duplicate list to guarantee seamless infinite horizontal looping without blank gaps
  const appearancesTrack = activeAppearances.length > 0 ? [...activeAppearances, ...activeAppearances] : [];
  const mediaTrack = activeMedia.length > 0 ? [...activeMedia, ...activeMedia] : [];

  const directionClass = carousel.direction === 'right' ? 'marquee-right' : 'marquee-left';
  const durationSec = Math.max(10, Math.min(90, carousel.speedSeconds || 32));
  const cardWidth = Math.max(220, Math.min(440, carousel.cardWidthPx || 300));
  const cardGap = Math.max(12, Math.min(40, carousel.cardGapPx || 20));

  const scrollRef = useRef<HTMLDivElement>(null);

  return (
    <section
      aria-label={language === 'hi' ? 'सार्वजनिक उपस्थिति और मीडिया कवरेज' : 'Public work and press coverage'}
      className="bg-[#FCF7EE] py-20 overflow-hidden border-t border-[#EADBC1]"
    >
      {/* Part 1: Public Appearances */}
      <div className="max-w-5xl mx-auto px-6 text-center mb-10">
        <p className="text-[11px] font-semibold tracking-[0.22em] uppercase text-[#7A614B] mb-3">
          ✧ {pickLocalized(carousel.appearancesEyebrow, language)} ✧
        </p>
        <h2 className="font-display text-3xl sm:text-5xl font-medium text-[#2A1400] text-balance leading-tight">
          {pickLocalized(carousel.appearancesHeadingStart, language)}{' '}
          <em className="italic text-[#79131E] tabular-nums">{carousel.appearancesHighlightNumber}</em>{' '}
          {pickLocalized(carousel.appearancesHeadingEnd, language)}
        </h2>
      </div>

      {appearancesTrack.length > 0 && (
        <div
          className={`relative w-full overflow-hidden mb-20 ${
            carousel.pauseOnHover ? 'marquee-pause-on-hover' : ''
          }`}
        >
          <div className="pointer-events-none absolute inset-y-0 left-0 w-12 sm:w-24 bg-gradient-to-r from-[#FCF7EE] to-transparent z-10" />
          <div className="pointer-events-none absolute inset-y-0 right-0 w-12 sm:w-24 bg-gradient-to-l from-[#FCF7EE] to-transparent z-10" />

          <div
            className={`marquee-track ${carousel.autoplay ? 'marquee-left' : ''}`}
            style={{
              animationDuration: `${Math.max(16, durationSec + 6)}s`,
              gap: `${cardGap}px`,
              paddingLeft: `${cardGap}px`,
            }}
          >
            {appearancesTrack.map((item, idx) => (
              <figure
                key={`${item.id}-${idx}`}
                className="shrink-0 w-[210px] sm:w-[235px] rounded-2xl overflow-hidden bg-[#240B08] border border-[#D4B46A]/30 shadow-sm group"
              >
                <CmsImage
                  mediaId={item.imageMediaId}
                  mediaById={mediaById}
                  language={language}
                  fallbackTitle={pickLocalized(item.caption, language)}
                  className="w-full h-[265px] sm:h-[290px]"
                  imgClassName="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <figcaption className="px-3.5 py-2.5 bg-[#2A1400] text-[#FCF7EE] text-xs flex items-center justify-between gap-2">
                  <span className="truncate font-medium">{pickLocalized(item.caption, language)}</span>
                  <span className="text-[10px] text-[#D4B46A] shrink-0">
                    {pickLocalized(item.eventLocation, language)}
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      )}

      {/* Part 2: Manish Astrology in the Media */}
      <div className="max-w-5xl mx-auto px-6 text-center mb-10">
        <p className="text-[11px] font-semibold tracking-[0.22em] uppercase text-[#7A614B] mb-3">
          ✧ {pickLocalized(carousel.mediaEyebrow, language)} ✧
        </p>
        <h2 className="font-display text-3xl sm:text-5xl font-medium text-[#2A1400] text-balance">
          {pickLocalized(carousel.mediaHeading, language)}{' '}
          <span className="italic text-[#79131E]">
            {pickLocalized(carousel.mediaHeadingAccent, language)}
          </span>
        </h2>
      </div>

      {mediaTrack.length > 0 && (
        <div
          ref={scrollRef}
          data-testid="media-coverage-slider"
          className={`relative w-full overflow-x-auto sm:overflow-hidden ${
            carousel.pauseOnHover ? 'marquee-pause-on-hover' : ''
          }`}
        >
          <div className="pointer-events-none hidden sm:block absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-[#FCF7EE] to-transparent z-10" />
          <div className="pointer-events-none hidden sm:block absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-[#FCF7EE] to-transparent z-10" />

          <div
            className={`marquee-track ${carousel.autoplay ? directionClass : ''}`}
            style={{
              animationDuration: `${durationSec}s`,
              gap: `${cardGap}px`,
              paddingLeft: `${cardGap}px`,
            }}
          >
            {mediaTrack.map((item, idx) => {
              const safeUrl = sanitizeExternalUrl(item.articleUrl, '#');
              return (
                <a
                  key={`${item.id}-${idx}`}
                  href={safeUrl}
                  target={safeUrl.startsWith('http') ? '_blank' : undefined}
                  rel={safeUrl.startsWith('http') ? 'noopener noreferrer' : undefined}
                  aria-hidden={idx >= activeMedia.length}
                  tabIndex={idx >= activeMedia.length ? -1 : 0}
                  style={{ width: `${cardWidth}px` }}
                  className="shrink-0 group rounded-2xl overflow-hidden bg-[#1D0B07] border border-[#D4B46A]/30 shadow-md hover:border-[#D4B46A] transition-colors block"
                >
                  <div className="aspect-[32/21] w-full overflow-hidden">
                    <CmsImage
                      mediaId={item.imageMediaId}
                      mediaById={mediaById}
                      language={language}
                      fallbackTitle={item.publicationName}
                      className="w-full h-full"
                      imgClassName="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                  <div className="px-4 py-3 bg-[#1D0B07] border-t border-[#D4B46A]/20 flex items-center justify-between gap-3 text-[#FCF7EE]">
                    <div className="min-w-0">
                      <strong className="font-display text-lg font-semibold block truncate">
                        {item.publicationName}
                      </strong>
                      <span className="block text-[11px] text-[#E8D8B8]/85 truncate">
                        {pickLocalized(item.headline, language)}
                      </span>
                    </div>
                    <ExternalLink className="w-4 h-4 text-[#D4B46A] shrink-0 opacity-85 group-hover:opacity-100" />
                  </div>
                </a>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
