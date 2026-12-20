import React from 'react'
import style from './footer.module.css'
import { I18nContext, LanguageContext, PrivacyConsentContext } from '../../pages/_app';
import { Box, Stack, FormControl, MenuItem, Select, SelectChangeEvent } from '@mui/material';
import Link from 'next/link';

export default function Footer() {

  const i18n = React.useContext(I18nContext);
  const { locale, setLocale } = React.useContext(LanguageContext);
  const { openSettings } = React.useContext(PrivacyConsentContext);
  const navItems = [
    { href: '/', label: i18n.homepage },
    { href: '/wahlarzt', label: i18n.practice },
    { href: '/arzt', label: i18n.doctor },
    { href: '/leistungen', label: i18n.services },
    { href: '/kontakt', label: i18n.contact },
  ];

  return (
    <>
    <Box className={style.container} >
      <Stack className={style.text1}>
        <span>{i18n.dr_souhail_khayati}</span>
        <span>{i18n.specialist_in_urology_and_andrology}</span>
        <span>{i18n.specialist_in_radiation_oncology_and_radiation_therapy}</span>
      </Stack>
      <Stack component="nav" className={style.siteLinks}>
        {navItems.map(({ href, label }) => (
          <Link key={href} href={href} locale={locale} className={style.siteLink}>
            {label}
          </Link>
        ))}
      </Stack>
      <Stack className={style.text2}>
        <span>Marktplatz 4, 1. Stock, 8071 Hausmannstätten</span>
        <span>Telefon: +43 664 1441636</span>
        <span>ordination@urologe-khayati.at</span>
      </Stack>

    </Box>
    <Box className={style.bottom}>
      <Box className={style.bottomInner}>
        <p className={style.copyright}>
          Copyright © 2024 Dr. Souhail KHAYATI. Alle Rechte vorbehalten.
          <Link href="/kontakt#impressum" locale={locale} className={style.legalLink}>
            {i18n.imprint_and_legal_information}
          </Link>
          <Link href="/kontakt#datenschutz" locale={locale} className={style.legalLink}>
            {i18n.privacyPolicy}
          </Link>
          <button type="button" className={style.consentButton} onClick={openSettings}>
            {i18n.cookieConsentTitle}
          </button>
          <span className={style.credit}>Website entworfen und entwickelt von</span>
          <a className={style.link} target="_blank" rel="noopener noreferrer" href="https://www.linkedin.com/in/waelkhayati/">Wael Khayati</a>
        </p>
        <Stack direction="row" alignItems="center" spacing={1} className={style.langWrap}>
          <span className={style.langLabel}>{i18n.language}:</span>
          <FormControl variant="standard" size="small" className={style.langControl}>
            <Select
              value={locale}
              onChange={(event: SelectChangeEvent) => setLocale(event.target.value as typeof locale)}
              disableUnderline
              className={style.langSelect}
              inputProps={{ 'aria-label': i18n.language }}
            >
              <MenuItem value="de-AT">Deutsch (Österreich)</MenuItem>
              <MenuItem value="en-US">English</MenuItem>
              <MenuItem value="fr-FR">Français</MenuItem>
              <MenuItem value="it-IT">Italiano</MenuItem>
              <MenuItem value="ar_001">العربية</MenuItem>
            </Select>
          </FormControl>
        </Stack>
      </Box>
    </Box>
    </>
  )
}
