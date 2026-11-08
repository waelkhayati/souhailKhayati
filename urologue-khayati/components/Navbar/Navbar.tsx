import { FormControl, MenuItem, Select, SelectChangeEvent, Stack, useMediaQuery } from '@mui/material';
import React, { useEffect, useState } from 'react';
import style from './navbar.module.css';
import { I18nContext } from '../../pages/_app';
import { useRouter } from 'next/router';

type NavbarProps = {
  activePage: string;
  onPageChange: (page: string) => void;
};

export default function Navbar({ activePage, onPageChange }: NavbarProps) {
  const i18n = React.useContext(I18nContext);
  const mobile = useMediaQuery('(max-width:768px)');
  const router = useRouter();
  const currentLocale = router.locale || router.defaultLocale || 'de-AT';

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

  const handleLocaleChange = (event: SelectChangeEvent) => {
    const locale = event.target.value as string;
    router.push(router.pathname, router.asPath, { locale });
  };

  const languagePicker = (
    <Stack direction="row" alignItems="center" spacing={1} className={style.langWrap}>
      <span className={style.langLabel}>{i18n.language}:</span>
      <FormControl variant="standard" size="small">
        <Select
          value={currentLocale}
          onChange={handleLocaleChange}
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
            <span className={`${style.button} ${activePage === 'home' ? style.selected : ''}`} onClick={() => onPageChange('home')}>{i18n.homepage}</span>
            {/* <span className={`${style.button} ${activePage === 'ordination' ? style.selected : ''}`} onClick={() => onPageChange('ordination')}>{i18n.ordination}</span> */}
            <span className={`${style.button} ${activePage === 'wahlarzt' ? style.selected : ''}`} onClick={() => onPageChange('wahlarzt')}>{i18n.practice}</span>
            <span className={`${style.button} ${activePage === 'arzt' ? style.selected : ''}`} onClick={() => onPageChange('arzt')}>{i18n.doctor}</span>
            <span className={`${style.button} ${activePage === 'leistungen' ? style.selected : ''}`} onClick={() => onPageChange('leistungen')}>{i18n.services}</span>
            <span className={`${style.button} ${activePage === 'kontakt' ? style.selected : ''}`} onClick={() => onPageChange('kontakt')}>{i18n.contact}</span>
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
