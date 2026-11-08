import React from 'react'
import { Box, Stack, useMediaQuery } from '@mui/material'
import style from './header.module.css'
import { I18nContext, LanguageContext } from '../../pages/_app'
import { useRouter } from 'next/router';
import Image from 'next/image'
import { useOpeningHours } from '../../lib/use-opening-hours';

export default function Header() {

  const i18n = React.useContext(I18nContext);
  const { locale } = React.useContext(LanguageContext);
  const mobile = useMediaQuery('(max-width:786px)');
  const router = useRouter();
  const isArabic = locale === 'ar_001';
  const openingHours = useOpeningHours(
    locale,
    i18n.our_work_hours_2,
    i18n.closed,
    i18n.by_telephone_appointment
  );

  const navigateToHomepage = () => {
    router.push({
      pathname: router.pathname,
      query: { 
        ...router.query,
        page: 'home' 
      },
    });
  };


  return (
    <>
      <Box className={style.container}>
        <Stack direction={mobile?"column":"row"} className={`${style.logo} ${isArabic ? style.arabicLogo : ''}`} onClick={navigateToHomepage}>
          <Image height={100} width={100} src="assets/Logo.svg" alt="logo" className={style.image}/>
          <Stack direction="column" marginY={"auto"}>
             <Stack direction="row" spacing={1} className={`${style.name} ${isArabic ? style.arabicName : ''}`}>
              <span className={style.text}>UROLOGE KHAYATI</span>
            </Stack>
            {i18n.brand_translation ? (
              <span className={`${style.brandTranslation} ${isArabic ? style.arabicBrandTranslation : ''}`}>
                {i18n.brand_translation}
              </span>
            ) : null}
            <span className={`${style.tagline} ${isArabic ? style.arabicTagline : ''}`}>{i18n.specialist_in_urology_and_andrology}</span>
            <span className={`${style.tagline} ${isArabic ? style.arabicTagline : ''}`}>{i18n.specialist_in_radiation_oncology_and_radiation_therapy}</span>
          </Stack>
        </Stack>
        <Stack>
          <span className={style.h1}>{i18n.our_work_hours}</span>
          <span className={style.h2} style={{ whiteSpace: 'pre-line' }}>{openingHours}</span>
        </Stack>
      </Box>
    </>
  )
}
