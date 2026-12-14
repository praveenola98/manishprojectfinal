import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import type { ImageAssignment, Language, MediaAsset } from '../types/cms';
import { resolveMediaAsset } from '../utils/cmsValidation';

interface CmsImageProps {
  mediaId?: string;
  mediaById: Record<string, MediaAsset>;
  assignment?: ImageAssignment;
  language: Language;
  fallbackTitle?: string;
  className?: string;
  imgClassName?: string;
  priority?: boolean;
}

function useIsMobileViewport(): boolean {
  const [isMobile, setIsMobile] = useState(
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  return isMobile;
}

export function CmsImage({
  mediaId,
  mediaById,
  assignment,
  language,
  fallbackTitle,
  className = '',
  imgClassName = 'w-full h-full object-cover',
  priority = false,
}: CmsImageProps) {
  const isMobile = useIsMobileViewport();
  const [hasError, setHasError] = useState(false);

  const resolved = resolveMediaAsset(mediaById, assignment?.mediaId || mediaId, {
    isMobile,
    assignment,
  });

  useEffect(() => {
    setHasError(false);
  }, [resolved.url]);

  if (!resolved.isVisible) {
    return null;
  }

  if (!resolved.url || hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#F4EAD6] via-[#EFE1C6] to-[#E5D1AC] text-[#79131E] p-4 text-center ${className}`}
        role="img"
        aria-label={fallbackTitle || 'Manish Astrology'}
      >
        <Sparkles className="w-6 h-6 mb-1.5 opacity-75" aria-hidden="true" />
        <span className="font-display text-sm font-semibold text-[#2A1400] line-clamp-2">
          {fallbackTitle || (language === 'hi' ? 'मनीष ज्योतिष' : 'Manish Astrology')}
        </span>
      </div>
    );
  }

  return (
    <div className={`overflow-hidden ${className}`}>
      <img
        src={resolved.url}
        alt={resolved.alt(language)}
        loading={priority || resolved.url.endsWith('.svg') ? 'eager' : 'lazy'}
        referrerPolicy="no-referrer"
        onError={() => setHasError(true)}
        style={{
          objectPosition: resolved.objectPosition,
          transform: resolved.scale !== 1 ? `scale(${resolved.scale})` : undefined,
        }}
        className={`transition-transform duration-300 ${imgClassName}`}
      />
    </div>
  );
}
