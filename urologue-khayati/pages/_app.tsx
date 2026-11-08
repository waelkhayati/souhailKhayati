import { AppProps } from "next/app";
import { useRouter } from "next/router";
import { createContext, useEffect, useState } from "react";
require("../styles/globals.css");
import CookieConsent from "react-cookie-consent";
import Script from "next/script";
import dynamic from "next/dynamic";
import ClinicAssistant from "../components/ClinicAssistant";

const NotificationPopup = dynamic(() => import("../components/NotificationPopup"), { ssr: false });

export const I18nContext = createContext({} as any);
export type SupportedLocale = 'de-AT' | 'en-US' | 'fr-FR' | 'it-IT' | 'ar_001';
export const LanguageContext = createContext<{
  locale: SupportedLocale;
  setLocale: (locale: SupportedLocale) => void;
}>({
  locale: 'de-AT',
  setLocale: () => undefined,
});

const supportedLocales: SupportedLocale[] = ['de-AT', 'en-US', 'fr-FR', 'it-IT', 'ar_001'];

function getSupportedLocale(locale?: string): SupportedLocale {
  return supportedLocales.includes(locale as SupportedLocale)
    ? (locale as SupportedLocale)
    : 'de-AT';
}

export default function MyApp({ Component, pageProps }: AppProps) {
  const router = useRouter();
  const [isPreviewBannerVisible, setIsPreviewBannerVisible] = useState(true);
  const [selectedLocale, setSelectedLocale] = useState<SupportedLocale>(() =>
    getSupportedLocale(router.locale)
  );
  const gitBranch = process.env.NEXT_PUBLIC_GIT_BRANCH?.replace(/^refs\/heads\//, '');
  const showPreviewBanner = gitBranch !== 'main';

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
        <Script
          strategy="lazyOnload"
          src={`https://www.googletagmanager.com/gtag/js?id=G-15HZMM1001`}
        />

        <Script strategy="lazyOnload" id="gtag-Snippet">
          {`
                    window.dataLayer = window.dataLayer || [];
                    function gtag(){dataLayer.push(arguments);}
                    gtag('js', new Date());
                    gtag('config', 'G-15HZMM1001', {
                    page_path: window.location.pathname,
                    });
                `}
        </Script>
        <CookieConsent
          location="bottom"
          buttonText={i18n.cookieConsentAccept}
          cookieName="cookieBanner"
          style={{
            background: "#1E1E1E",
            fontFamily: "Inter, sans-serif",
            fontSize: "15px",
          }}
          buttonStyle={{
            background: "var(--primary)",
            paddingLeft: "35px",
            paddingRight: "35px",
            color: "white",
            fontSize: "13px",
            height: "50px",
            borderRadius: "4px",
          }}
          expires={150}
        >
          {i18n.cookieConsentMessage}
        </CookieConsent>
        <NotificationPopup />
        <Component {...pageProps} />
        <ClinicAssistant />
      </I18nContext.Provider>
    </LanguageContext.Provider>
  );
}
