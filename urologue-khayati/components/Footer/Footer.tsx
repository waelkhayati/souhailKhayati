import React from 'react'
import style from './footer.module.css'
import { I18nContext } from '../../pages/_app';
import { Box, Stack, FormControl, Select, MenuItem, SelectChangeEvent } from '@mui/material';
import { useRouter } from 'next/router';

export default function Footer() {

  const i18n = React.useContext(I18nContext);
  const router = useRouter();
  const currentLocale = router.locale || router.defaultLocale || 'de-AT';

  return (
    <>
    <Box className={style.container} >
      <Stack className={style.text1}>
        <span>{i18n.dr_souhail_khayati}</span>
        <span>{i18n.specialist_in_urology_and_andrology}</span>
        <span>{i18n.specialist_in_radiation_oncology_and_radiation_therapy}</span>

      </Stack>
      <Stack className={style.text2}>
        <span>Marktplatz 4, 1. Stock, 8071 Hausmannstätten</span>
        <span>Telefon: +43 664 1441636</span>
        <span>ordination@urologe-khayati.at</span>
      </Stack>

    </Box>
    <Box className={style.bottom}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" className={style.bottomInner}>
        <span className={style.copyright}>Copyright © 2024 Dr. Souhail KHAYATI. Alle Rechte vorbehalten. | Website entworfen und entwickelt von <a className={style.link} target="_blank" href="https://www.linkedin.com/in/waelkhayati/">Wael Khayati</a></span>
        <Stack direction="row" alignItems="center" spacing={1} className={style.langWrap}>
          <FormControl variant="standard" size="small">
            <Select
              value={currentLocale}
              onChange={(e: SelectChangeEvent) => {
                const locale = e.target.value as string;
                router.push(router.pathname, router.asPath, { locale });
              }}
              disableUnderline
              className={style.langSelect}
            >
              <MenuItem value="de-AT">Deutsch (Österreich)</MenuItem>
              <MenuItem value="en-US">English</MenuItem>
              <MenuItem value="fr-FR">Français</MenuItem>
              <MenuItem value="it-IT">Italiano</MenuItem>
              <MenuItem value="ar_001">العربية</MenuItem>
            </Select>
          </FormControl>
        </Stack>
      </Stack>
    </Box>
    </>
  )
}
