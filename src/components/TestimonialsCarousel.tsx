import { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { Language, MediaAsset, TestimonialItem } from '../types/cms';
import { pickLocalized, sortAndFilterActive } from '../utils/cmsValidation';
import { CmsImage } from './CmsImage';

interface TestimonialsCarouselProps {
  language: Language;
  eyebrow: string;
  headline: string;
  description: string;
  testimonials: TestimonialItem[];
  mediaById: Record<string, MediaAsset>;
}

export function TestimonialsCarousel({
  language,
  eyebrow,
  headline,
  description,
  testimonials,
  mediaById,
}: TestimonialsCarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [lightboxItem, setLightboxItem] = useState<TestimonialItem | null>(null);
  const activeItems = sortAndFilterActive(testimonials);

  const scrollTrack = (dir: -1 | 1) => {
    if (!trackRef.current) return;
    trackRef.current.scrollBy({ left: dir * 320, behavior: 'smooth' });
  };

  if (activeItems.length === 0) return null;

  return (
    <section className="bg-[#FCF7EE] py-20 px-6 border-t border-[#EADBC1]">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-10">
          <div className="max-w-xl">
            <p className="text-[11px] font-semibold tracking-[0.22em] uppercase text-[#7A614B] mb-2">
              {eyebrow}
            </p>
            <h2 className="font-display text-3xl sm:text-5xl font-medium text-[#2A1400] mb-3">
              {headline}
            </h2>
            <p className="text-sm sm:text-base text-[#5C4735]">{description}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => scrollTrack(-1)}
              aria-label={language === 'hi' ? 'पिछला अनुभव' : 'Previous message'}
              className="w-10 h-10 rounded-full border border-[#DECBAE] bg-[#FFFDF9] flex items-center justify-center text-[#2A1400] hover:border-[#79131E] hover:text-[#79131E] transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollTrack(1)}
              aria-label={language === 'hi' ? 'अगला अनुभव' : 'Next message'}
              className="w-10 h-10 rounded-full border border-[#DECBAE] bg-[#FFFDF9] flex items-center justify-center text-[#2A1400] hover:border-[#79131E] hover:text-[#79131E] transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div
          ref={trackRef}
          className="flex gap-5 overflow-x-auto pb-4 snap-x snap-mandatory scroll-smooth"
        >
          {activeItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setLightboxItem(item)}
              className="snap-start shrink-0 w-[265px] sm:w-[290px] text-left rounded-2xl overflow-hidden border border-[#E5D6BC] bg-[#FFFDF9] shadow-sm hover:shadow-md hover:border-[#D4B46A] transition-all group"
            >
              <CmsImage
                mediaId={item.imageMediaId}
                mediaById={mediaById}
                language={language}
                fallbackTitle={item.clientName}
                className="w-full aspect-[19/28]"
                imgClassName="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
              />
              <div className="p-4 border-t border-[#F0E3CC]">
                <p className="text-xs text-[#5C4735] line-clamp-2 mb-2">
                  “{pickLocalized(item.quote, language)}”
                </p>
                <div className="flex items-center justify-between text-[11px] text-[#7A614B]">
                  <span className="font-semibold text-[#2A1400]">{item.clientName}</span>
                  <span>{item.location}</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {lightboxItem && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative max-w-md w-full bg-[#FCF7EE] rounded-2xl overflow-hidden border border-[#D4B46A] shadow-2xl">
            <button
              type="button"
              onClick={() => setLightboxItem(null)}
              aria-label={language === 'hi' ? 'बंद करें' : 'Close preview'}
              className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/80"
            >
              <X className="w-4 h-4" />
            </button>
            <CmsImage
              mediaId={lightboxItem.imageMediaId}
              mediaById={mediaById}
              language={language}
              fallbackTitle={lightboxItem.clientName}
              className="w-full max-h-[65vh]"
              imgClassName="w-full h-full object-contain bg-[#F4EAD6]"
            />
            <div className="p-5 space-y-1.5">
              <p className="text-sm text-[#2A1400] italic">
                “{pickLocalized(lightboxItem.quote, language)}”
              </p>
              <p className="text-xs font-semibold text-[#79131E]">
                {lightboxItem.clientName} · {lightboxItem.location} —{' '}
                {pickLocalized(lightboxItem.outcome, language)}
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
