import { AppProps } from "next/app";
import { useRouter } from "next/router";
import { createContext, useEffect, useState } from "react";
require("../styles/globals.css");
import dynamic from "next/dynamic";
import ClinicAssistant from "../components/ClinicAssistant";
import PrivacyConsent, { ConsentPreferences } from "../components/PrivacyConsent";

const NotificationPopup = dynamic(() => import("../components/NotificationPopup"), { ssr: false });

declare global {
  interface Window {
    dataLayer: unknown[];
    gtag: (...args: unknown[]) => void;
    [key: `ga-disable-${string}`]: boolean;
  }
}

export const I18nContext = createContext({} as any);
export type SupportedLocale = 'de-AT' | 'en-US' | 'fr-FR' | 'it-IT' | 'ar_001';
export const PrivacyConsentContext = createContext<{
  preferences: ConsentPreferences | null;
  externalServicesAllowed: boolean;
  savePreferences: (preferences: ConsentPreferences) => boolean;
  openSettings: () => void;
}>({
  preferences: null,
  externalServicesAllowed: false,
  savePreferences: () => false,
  openSettings: () => undefined,
});
export const LanguageContext = createContext<{
  locale: SupportedLocale;
  setLocale: (locale: SupportedLocale) => void;
}>({
  locale: 'de-AT',
  setLocale: () => undefined,
});

const supportedLocales: SupportedLocale[] = ['de-AT', 'en-US', 'fr-FR', 'it-IT', 'ar_001'];
const CONSENT_STORAGE_KEY = 'privacyConsent';
const GA_MEASUREMENT_ID = 'G-15HZMM1001';

function getSupportedLocale(locale?: string): SupportedLocale {
  return supportedLocales.includes(locale as SupportedLocale)
    ? (locale as SupportedLocale)
    : 'de-AT';
}

export default function MyApp({ Component, pageProps }: AppProps) {
  const router = useRouter();
  const [isPreviewBannerVisible, setIsPreviewBannerVisible] = useState(true);
  const [consentPreferences, setConsentPreferences] = useState<ConsentPreferences | null>(null);
  const [consentReady, setConsentReady] = useState(false);
  const [consentSettingsOpen, setConsentSettingsOpen] = useState(false);
  const [selectedLocale, setSelectedLocale] = useState<SupportedLocale>(() =>
    getSupportedLocale(router.locale)
  );
  const gitBranch = process.env.NEXT_PUBLIC_GIT_BRANCH?.replace(/^refs\/heads\//, '');
  const showPreviewBanner = gitBranch !== 'main';

  useEffect(() => {
    try {
      document.cookie = 'cookieBanner=; Max-Age=0; path=/';
      const saved = window.localStorage.getItem(CONSENT_STORAGE_KEY);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (
          typeof parsed === 'object' &&
          parsed !== null &&
          'version' in parsed &&
          parsed.version === 1 &&
          'analytics' in parsed &&
          typeof parsed.analytics === 'boolean' &&
          'externalServices' in parsed &&
          typeof parsed.externalServices === 'boolean' &&
          'expiresAt' in parsed &&
          typeof parsed.expiresAt === 'number' &&
          parsed.expiresAt > Date.now()
        ) {
          setConsentPreferences({
            analytics: parsed.analytics,
            externalServices: parsed.externalServices,
          });
        }
      }
    } catch (error) {
      console.error('Could not load privacy preferences:', error);
    } finally {
      setConsentReady(true);
    }
  }, []);

  const saveConsentPreferences = (preferences: ConsentPreferences): boolean => {
    try {
      window.localStorage.setItem(
        CONSENT_STORAGE_KEY,
        JSON.stringify({
          version: 1,
          ...preferences,
          expiresAt: Date.now() + 180 * 24 * 60 * 60 * 1000,
        })
      );
      setConsentPreferences(preferences);
      return true;
    } catch (error) {
      console.error('Could not save privacy preferences:', error);
      return false;
    }
  };

  useEffect(() => {
    if (!consentPreferences?.analytics) {
      Object.defineProperty(window, `ga-disable-${GA_MEASUREMENT_ID}`, {
        configurable: true,
        value: true,
      });
      document.cookie.split(';').forEach((cookie) => {
        const name = cookie.split('=')[0].trim();
        if (name === '_ga' || name.startsWith('_ga_')) {
          document.cookie = `${name}=; Max-Age=0; path=/`;
          document.cookie = `${name}=; Max-Age=0; path=/; domain=${window.location.hostname}`;
        }
      });
      return;
    }

    Object.defineProperty(window, `ga-disable-${GA_MEASUREMENT_ID}`, {
      configurable: true,
      value: false,
    });
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || ((...args: unknown[]) => window.dataLayer.push(args));
    window.gtag('js', new Date());
    window.gtag('config', GA_MEASUREMENT_ID, { send_page_view: false });

    if (!document.querySelector('script[data-consent-analytics]')) {
      const script = document.createElement('script');
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`;
      script.dataset.consentAnalytics = 'true';
      script.onerror = () => console.error('Could not load Google Analytics.');
      document.head.appendChild(script);
    }

    const trackPageView = (url: string) => {
      window.gtag('event', 'page_view', { page_path: url });
    };
    trackPageView(`${window.location.pathname}${window.location.search}`);
    router.events.on('routeChangeComplete', trackPageView);
    return () => router.events.off('routeChangeComplete', trackPageView);
  }, [consentPreferences?.analytics, router.events]);

  const locale = selectedLocale;
  let i18n;

  if (locale?.startsWith("en")) {
    // Use the English translation for all English-speaking locale variants.
    i18n = require("../i18n/en-US.json");
  } else if (locale?.startsWith("it")) {
    // Use the Italian translation for all Italian-speaking locale variants.
    i18n = require("../i18n/it-IT.json");
  } else if (locale?.startsWith("fr")) {
    // Use the French translation for all French-speaking locale variants.
    i18n = require("../i18n/fr-FR.json");
  } else if (locale?.startsWith("ar")) {
    i18n = require("../i18n/ar_001.json");
  } else if (locale?.startsWith("de")) {
    // Use the German translation for all German-speaking locale variants.
    i18n = require("../i18n/de-DE.json");
  } else {
    i18n = require("../i18n/de-DE.json");
  }

  useEffect(() => {
    if (!router.isReady) {
      return;
    }

    const routeLocale = getSupportedLocale(router.locale);
    if (routeLocale !== 'de-AT') {
      setSelectedLocale(routeLocale);
      return;
    }

    try {
      const savedLocale = window.localStorage.getItem('selectedLanguage');
      if (savedLocale && supportedLocales.includes(savedLocale as SupportedLocale)) {
        setSelectedLocale(savedLocale as SupportedLocale);
        if (savedLocale !== routeLocale) {
          router.replace(router.asPath, router.asPath, { locale: savedLocale }).catch((error) => {
            console.error('Could not open the saved language route:', error);
          });
        }
      }
    } catch (error) {
      console.error('Could not load the saved language preference:', error);
    }
  }, [router, router.isReady, router.locale]);

  const changeLocale = (newLocale: SupportedLocale) => {
    setSelectedLocale(newLocale);
    try {
      window.localStorage.setItem('selectedLanguage', newLocale);
    } catch (error) {
      console.error('Could not save the selected language preference:', error);
    }
    if (router.locale !== newLocale) {
      router.push(router.asPath, router.asPath, { locale: newLocale }).catch((error) => {
        console.error('Could not open the selected language route:', error);
      });
    }
  };

  useEffect(() => {
    if (locale?.startsWith("ar")) {
      document.documentElement.setAttribute("dir", "rtl");
      document.documentElement.setAttribute("lang", locale.replace('_', '-'));
    } else {
      document.documentElement.setAttribute("dir", "ltr");
      document.documentElement.setAttribute("lang", locale.replace('_', '-'));
    }
  }, [locale]);


  return (
    <LanguageContext.Provider value={{ locale: selectedLocale, setLocale: changeLocale }}>
      <PrivacyConsentContext.Provider
        value={{
          preferences: consentPreferences,
          externalServicesAllowed: consentPreferences?.externalServices ?? false,
          savePreferences: saveConsentPreferences,
          openSettings: () => setConsentSettingsOpen(true),
        }}
      >
      <I18nContext.Provider value={i18n}>
        {showPreviewBanner && isPreviewBannerVisible ? (
          <div
            role="status"
            style={{
              backgroundColor: '#c62828',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: 'Inter, sans-serif',
              fontSize: '0.875rem',
              fontWeight: 600,
              padding: '0.625rem 1rem',
              position: 'relative',
            }}
          >
            This is a preview website
            <button
              type="button"
              aria-label="Dismiss preview banner"
              onClick={() => setIsPreviewBannerVisible(false)}
              style={{
                position: 'absolute',
                right: '0.75rem',
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'transparent',
                border: 0,
                color: 'inherit',
                cursor: 'pointer',
                fontSize: '1.25rem',
                lineHeight: 1,
                padding: '0.25rem',
              }}
            >
              ×
            </button>
          </div>
        ) : null}
        {!router.pathname.startsWith('/team-chat') ? <NotificationPopup /> : null}
        <Component {...pageProps} />
        {!router.pathname.startsWith('/team-chat') ? <ClinicAssistant /> : null}
        <PrivacyConsent
          preferences={consentPreferences}
          ready={consentReady}
          settingsOpen={consentSettingsOpen}
          i18n={i18n}
          onSave={saveConsentPreferences}
          onCloseSettings={() => setConsentSettingsOpen(false)}
        />
      </I18nContext.Provider>
      </PrivacyConsentContext.Provider>
    </LanguageContext.Provider>
  );
}
