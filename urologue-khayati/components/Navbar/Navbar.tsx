import { FormControl, MenuItem, Select, SelectChangeEvent, Stack, useMediaQuery } from '@mui/material';
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import style from './navbar.module.css';
import { I18nContext, LanguageContext } from '../../pages/_app';

type NavbarProps = {
  activePage: string;
  onPageChange: (page: string) => void;
};

export default function Navbar({ activePage, onPageChange }: NavbarProps) {
  const i18n = React.useContext(I18nContext);
  const { locale, setLocale } = React.useContext(LanguageContext);
  const mobile = useMediaQuery('(max-width:900px)');

  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 40);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleChange = (event: SelectChangeEvent) => {
    const selectedPage = event.target.value;
    onPageChange(selectedPage);
  };

  const navItems = [
    { page: 'home', href: '/', label: i18n.homepage },
    { page: 'wahlarzt', href: '/wahlarzt', label: i18n.practice },
    { page: 'arzt', href: '/arzt', label: i18n.doctor },
    { page: 'leistungen', href: '/leistungen', label: i18n.services },
    { page: 'kontakt', href: '/kontakt', label: i18n.contact },
  ];

  const languagePicker = (
    <Stack direction="row" alignItems="center" spacing={1} className={style.langWrap}>
      <span className={style.langLabel}>{i18n.language}:</span>
      <FormControl variant="standard" size="small">
        <Select
          value={locale}
          onChange={(event: SelectChangeEvent) => setLocale(event.target.value as typeof locale)}
          disableUnderline
          className={style.langSelect}
          inputProps={{ 'aria-label': i18n.language }}
          MenuProps={{ disableScrollLock: true }}
        >
          <MenuItem value="de-AT">Deutsch (Österreich)</MenuItem>
          <MenuItem value="en-US">English</MenuItem>
          <MenuItem value="fr-FR">Français</MenuItem>
          <MenuItem value="it-IT">Italiano</MenuItem>
          <MenuItem value="ar_001">العربية</MenuItem>
        </Select>
      </FormControl>
    </Stack>
  );

  return (
    <>
      {!mobile ? (
        <Stack direction="row" alignItems="center" justifyContent="space-between" className={`${style.container} ${scrolled?style.glass:''}`}>
          <span className={style.spacer} />
          <Stack direction="row" spacing={0} justifyContent="center" className={style.navLinks}>
            {navItems.map(({ page, href, label }) => (
              <Link
                key={page}
                href={href}
                locale={locale}
                className={`${style.button} ${activePage === page ? style.selected : ''}`}
              >
                {label}
              </Link>
            ))}
          </Stack>
          {languagePicker}
        </Stack>
      ) : (
        <Stack direction="row" alignItems="center" justifyContent="space-between" className={`${style.container} ${scrolled?style.glass:''}`}>
          <FormControl className={style.mobileNavControl}>
            <Select
              sx={scrolled?{ color: "var(--primary)", fontWeight: "500" }:{ color: "white", fontWeight: "500" }}
              variant="standard"
              value={activePage}
              onChange={handleChange}
              displayEmpty
              inputProps={{ 'aria-label': i18n.homepage }}
              disableUnderline
            >
              <MenuItem value="home">{i18n["homepage"].toUpperCase()}</MenuItem>
              {/* <MenuItem value="ordination">{i18n['ordination'].toUpperCase()}</MenuItem> */}
              <MenuItem value="wahlarzt">
                {i18n["practice"].toUpperCase()}
              </MenuItem>
              <MenuItem value="arzt">{i18n["doctor"].toUpperCase()}</MenuItem>
              <MenuItem value="leistungen">
                {i18n["services"].toUpperCase()}
              </MenuItem>
              <MenuItem value="kontakt">
                {i18n["contact"].toUpperCase()}
              </MenuItem>
            </Select>
          </FormControl>
          {languagePicker}
        </Stack>
      )}
    </>
  );
}
