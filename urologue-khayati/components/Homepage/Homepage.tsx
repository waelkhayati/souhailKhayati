import React from 'react';
import style from './homepage.module.css'
import { Stack, Box } from '@mui/material'
import Card from './Card/Card'
import { I18nContext } from '../../pages/_app'
import Image from 'next/image'
import Link from 'next/link';

export default function Homepage() {

  const i18n = React.useContext(I18nContext);
  return (
    <>
      <Stack className={style.container}>
        <Image
          priority
          sizes="(max-width: 768px) 100vw, 1360px"
          height={350}
          width={2000}
          src="/assets/hero.jpg"
          alt="Ein Mann und eine Frau liegen nebeneinander auf Kissen."
        />
        <Stack className={style.section1}>
          <h1>{i18n.welcome_to_my_private_ordination_intro}</h1>
          <p>{i18n.in_my_ordination}</p>
          <p>{i18n.I_am_a_contracted_physician}</p>
          <p>{i18n.i_inform_and_advise}</p>
          <p>{i18n.operations_are_currently}</p>
          <p>{i18n.our_ordination_in_Hausmannstatten}</p>
          <p>{i18n.no_matter_what}</p>
          <Link href="/wahlarzt">{i18n.more_about_our_practice}</Link>
        </Stack>
        <Box className={style.section2}>
          <Card 
            image={'/assets/andrology.jpg'} 
            alt={i18n.urology}
            title={i18n.urology} 
            description={i18n.urology_is_a_broad_field} 
            link={i18n.more_about_urology} 
            href="/leistungen"
          />
          <Card 
            image={'/assets/urology.jpg'} 
            alt={i18n.andrology}
            title={i18n.andrology} 
            description={i18n.Andrology_is_a_medical_specialty} 
            link={i18n.more_about_andrology} 
            href="/leistungen?tab=1"
          />
          
          <Card 
            image={'/assets/radio_therapy.jpg'} 
            alt={i18n.radiation_therapy}
            title={i18n.radiation_therapy}
            description={i18n.urooncology_is_a_medical_specialty}  
            link={i18n.more_about_radiation_therapy} 
            href="/leistungen?tab=2"
          />
          <Card 
            image={'/assets/radio_oncology.jpg'} 
            alt={i18n.radiation_oncology}
            title={i18n.radiation_oncology } 
            description={i18n.Radiation_oncology_and_radiation_therapy_is_a_medical_specialty} 
            link={i18n.more_about_radiation_oncology} 
            href="/leistungen?tab=3"
          />
        </Box>
      </Stack>
    </>
  )
}
