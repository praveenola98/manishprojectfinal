import { useCallback, useEffect, useState } from 'react';
import type { Language, PublicSiteResponse } from './types/cms';
import { PublicWebsite } from './components/PublicWebsite';
import { AdminPortal } from './components/admin/AdminPortal';

const LANG_STORAGE_KEY = 'manish_astrology_lang';

export default function App() {
  const [siteData, setSiteData] = useState<PublicSiteResponse | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [currentPath, setCurrentPath] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/'
  );
  const [language, setLanguage] = useState<Language>(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === 'hi' || saved === 'en') return saved;
    }
    return 'en';
  });

  const fetchSite = useCallback(async () => {
    try {
      const res = await fetch('/api/site', { cache: 'no-store' });
      if (!res.ok) throw new Error('Failed to load site data');
      const data = (await res.json()) as PublicSiteResponse;
      setSiteData(data);
      // Respect configured default language only if visitor hasn't explicitly chosen one yet
      if (
        typeof window !== 'undefined' &&
        !window.localStorage.getItem(LANG_STORAGE_KEY) &&
        data.content.settings.defaultLanguage
      ) {
        setLanguage(data.content.settings.defaultLanguage);
      }
      setLoadError(null);
    } catch {
      setLoadError('Unable to load Manish Astrology content.');
    }
  }, []);

  useEffect(() => {
    fetchSite();
  }, [fetchSite]);

  useEffect(() => {
    const onPopState = () => {
      setCurrentPath(window.location.pathname);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = (nextPath: string) => {
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
      setCurrentPath(nextPath);
      window.scrollTo(0, 0);
    }
  };

  const handleLanguageChange = (nextLang: Language) => {
    setLanguage(nextLang);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(LANG_STORAGE_KEY, nextLang);
    }
  };

  if (currentPath.startsWith('/admin')) {
    return (
      <AdminPortal
        onBackToSite={() => navigate('/')}
        onPublicSiteChanged={fetchSite}
      />
    );
  }

  if (loadError) {
    return (
      <div className="min-h-screen bg-[#FCF7EE] flex flex-col items-center justify-center p-6 text-center space-y-4">
        <p className="font-display text-2xl text-[#79131E]">{loadError}</p>
        <button
          type="button"
          onClick={fetchSite}
          className="rounded-full bg-[#79131E] px-5 py-2.5 text-sm font-semibold text-[#FCF7EE]"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!siteData) {
    return (
      <div className="min-h-screen bg-[#FCF7EE] flex items-center justify-center text-sm text-[#5C4735]">
        Loading Manish Astrology...
      </div>
    );
  }

  return (
    <PublicWebsite
      content={siteData.content}
      mediaById={siteData.mediaById}
      assignments={siteData.assignments}
      language={language}
      onChangeLanguage={handleLanguageChange}
      currentPath={currentPath}
      onNavigate={navigate}
    />
  );
}
