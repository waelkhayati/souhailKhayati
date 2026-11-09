import { useEffect, useState } from 'react';
import Link from 'next/link';
import styles from './privacy-consent.module.css';

export type ConsentPreferences = {
  analytics: boolean;
  externalServices: boolean;
};

type Props = {
  preferences: ConsentPreferences | null;
  ready: boolean;
  settingsOpen: boolean;
  i18n: Record<string, string>;
  onSave: (preferences: ConsentPreferences) => boolean;
  onCloseSettings: () => void;
};

export default function PrivacyConsent({
  preferences,
  ready,
  settingsOpen,
  i18n,
  onSave,
  onCloseSettings,
}: Props) {
  const [customizing, setCustomizing] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [externalServices, setExternalServices] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const visible = ready && (!preferences || settingsOpen);

  useEffect(() => {
    if (settingsOpen) {
      setAnalytics(preferences?.analytics ?? false);
      setExternalServices(preferences?.externalServices ?? false);
      setCustomizing(true);
      setSaveError(false);
    } else if (!preferences) {
      setCustomizing(false);
      setAnalytics(false);
      setExternalServices(false);
    }
  }, [settingsOpen, preferences]);

  if (!visible) {
    return null;
  }

  const save = (next: ConsentPreferences) => {
    setSaveError(false);
    if (onSave(next)) {
      setCustomizing(false);
      onCloseSettings();
    } else {
      setSaveError(true);
    }
  };

  return (
    <section className={styles.banner} aria-labelledby="privacy-consent-title">
      <div className={styles.content}>
        <div>
          <h2 id="privacy-consent-title">{i18n.cookieConsentTitle}</h2>
          <p>
            {i18n.cookieConsentDescription}{' '}
            <Link href="/kontakt#datenschutz">{i18n.privacyPolicy}</Link>
          </p>
        </div>

        {customizing ? (
          <div className={styles.options}>
            <label className={styles.option}>
              <input type="checkbox" checked disabled />
              <span>
                <strong>{i18n.consentNecessary}</strong>
                <small>{i18n.consentNecessaryDescription}</small>
              </span>
            </label>
            <label className={styles.option}>
              <input
                type="checkbox"
                checked={analytics}
                onChange={(event) => setAnalytics(event.target.checked)}
              />
              <span>
                <strong>{i18n.consentAnalytics}</strong>
                <small>{i18n.consentAnalyticsDescription}</small>
              </span>
            </label>
            <label className={styles.option}>
              <input
                type="checkbox"
                checked={externalServices}
                onChange={(event) => setExternalServices(event.target.checked)}
              />
              <span>
                <strong>{i18n.consentExternalServices}</strong>
                <small>{i18n.consentExternalServicesDescription}</small>
              </span>
            </label>
            {saveError ? <p className={styles.error} role="alert">{i18n.consentSaveError}</p> : null}
            <div className={styles.actions}>
              <button type="button" onClick={() => save({ analytics, externalServices })}>
                {i18n.consentSave}
              </button>
              <button type="button" onClick={() => save({ analytics: false, externalServices: false })}>
                {i18n.consentRejectOptional}
              </button>
              {preferences ? (
                <button type="button" className={styles.secondary} onClick={onCloseSettings}>
                  {i18n.consentClose}
                </button>
              ) : null}
            </div>
          </div>
        ) : (
          <>
            {saveError ? <p className={styles.error} role="alert">{i18n.consentSaveError}</p> : null}
            <div className={styles.actions}>
              <button type="button" onClick={() => save({ analytics: true, externalServices: true })}>
                {i18n.consentAcceptAll}
              </button>
              <button type="button" onClick={() => save({ analytics: false, externalServices: false })}>
                {i18n.consentRejectOptional}
              </button>
              <button type="button" className={styles.secondary} onClick={() => setCustomizing(true)}>
                {i18n.consentCustomize}
              </button>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
