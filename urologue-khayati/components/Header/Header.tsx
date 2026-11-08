import React from 'react'
import { Box, Stack, useMediaQuery } from '@mui/material'
import style from './header.module.css'
import { I18nContext, LanguageContext } from '../../pages/_app'
import { useRouter } from 'next/router';
import Image from 'next/image'
import Link from 'next/link';
import { useOpeningHours } from '../../lib/use-opening-hours';

export default function Header() {

  const i18n = React.useContext(I18nContext);
  const { locale } = React.useContext(LanguageContext);
  const mobile = useMediaQuery('(max-width:786px)');
  const isArabic = locale === 'ar_001';
  const openingHours = useOpeningHours(
    locale,
    i18n.our_work_hours_2,
    i18n.closed,
    i18n.by_telephone_appointment
  );

  return (
    <>
      <Box className={style.container}>
        <Link href="/" locale={locale} className={style.logoLink}>
        <Stack direction={mobile?"column":"row"} className={`${style.logo} ${isArabic ? style.arabicLogo : ''}`}>
          <Image height={100} width={100} src="/assets/Logo.svg" alt="Dr. Souhail Khayati logo" className={style.image}/>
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
        </Link>
        <Stack>
          <span className={style.h1}>{i18n.our_work_hours}</span>
          <span className={style.h2} style={{ whiteSpace: 'pre-line' }}>{openingHours}</span>
        </Stack>
      </Box>
    </>
  )
}
