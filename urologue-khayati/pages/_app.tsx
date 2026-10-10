import { AppProps } from "next/app";
import { useRouter } from "next/router";
import { createContext, useEffect, useState } from "react";
import "../styles/globals.css";
import CookieConsent from "react-cookie-consent";
import Script from "next/script";
import dynamic from "next/dynamic";

const NotificationPopup = dynamic(() => import("../components/NotificationPopup"), { ssr: false });

export const I18nContext = createContext({} as any);
export default function MyApp({ Component, pageProps }: AppProps) {
  
  require('dotenv').config()
  const [showChild, setShowChild] = useState(false);

  const router = useRouter();
  const locale = router.locale;
  let i18n;

  if (locale === "en-US") {
    i18n = require("../i18n/en-US.json");
  } else if (locale === "fr-FR") {
    i18n = require("../i18n/fr-FR.json");
  } else if (locale === "ar_001") {
    i18n = require("../i18n/ar_001.json");
  } else if (locale === "de-AT") {
    // This German translation uses Austrian terminology (Ordination, Wahlarzt, Krankenkassa).
    i18n = require("../i18n/de-DE.json");
  } else {
    i18n = require("../i18n/de-DE.json");
  }

  useEffect(() => {
    setShowChild(true);
  }, []);


  if (!showChild) {
    return null;
  }

  if (typeof window === "undefined") {
    return <></>;
  } else {
    return (
      <I18nContext.Provider value={i18n}>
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
          buttonText="Akzeptieren"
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
          Wir verwenden Cookies, um Ihr Erlebnis auf unserer Website zu
          verbessern und Ihnen relevante Inhalte anzubieten. Indem Sie auf
          &quot;Akzeptieren&quot; klicken, stimmen Sie der Verwendung aller
          Cookies zu. Wir möchten darauf hinweisen, dass Ihre Daten bei uns
          sicher sind und wir sorgfältig mit ihnen umgehen. Weitere
          Informationen finden Sie in unserer Datenschutzrichtlinie.
        </CookieConsent>
        <NotificationPopup />
        <Component {...pageProps} />
      </I18nContext.Provider>
    );
  }
}
