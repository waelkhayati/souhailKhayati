import React from 'react'
import styles from './practice.module.css';
import { Swiper, SwiperSlide } from "swiper/react";
// @ts-ignore Swiper's stylesheet import may not have TypeScript declarations.
import "swiper/css";
import { Autoplay } from "swiper";
import { Stack } from '@mui/material';
import Image from 'next/image'
import { I18nContext } from '../../pages/_app';

export default function Practice() {
  const i18n = React.useContext(I18nContext);
  return (
    <>
    <Swiper
      slidesPerView={1}
      spaceBetween={30}
      loop={true}
      className={styles.swiper}
      modules={[Autoplay]}
      autoplay={{
        delay: 4000,
        disableOnInteraction: false,
      }}
      speed={1000}
      centeredSlides={true}
    >
      <SwiperSlide className={styles.swiperSlide}>
        <Image width={2000} height={450} priority src="/assets/office1.jpg" alt='Einblick in die Ordination von Dr. Souhail Khayati in Hausmannstätten'/>
      </SwiperSlide>
      <SwiperSlide className={styles.swiperSlide}>
        <Image width={2000} height={450} loading='lazy' src="/assets/office2.jpg" alt='Einblick in die Ordination von Dr. Souhail Khayati in Hausmannstätten'/>
      </SwiperSlide>
      <SwiperSlide className={styles.swiperSlide}>
        <Image width={2000} height={450} loading='lazy' src="/assets/office3.jpg" alt='Einblick in die Ordination von Dr. Souhail Khayati in Hausmannstätten'/>
      </SwiperSlide>
      <SwiperSlide className={styles.swiperSlide}>
        <Image width={2000} height={450} loading='lazy' src="/assets/office4.jpg" alt='Einblick in die Ordination von Dr. Souhail Khayati in Hausmannstätten'/>
      </SwiperSlide>
      <SwiperSlide className={styles.swiperSlide}>
        <Image width={2000} height={450} loading='lazy' src="/assets/office5.jpg" alt='Einblick in die Ordination von Dr. Souhail Khayati in Hausmannstätten'/>
      </SwiperSlide>
    </Swiper>
    <Stack className={styles.text}>
        <h1>{i18n.what_is_a_private_doctor}</h1>
        <p>{i18n.as_a_private_physician_specializing_in_urology_andrology_radiation_oncology}</p>
        <br />
        <p>{i18n.why_go_to_a_private_doctor}</p>
        <p>{i18n.as_a_private_physician_i_can_offer_you_that_time_and_attention}</p>
        <br />
        <p>{i18n.advantages_at_a_glance}</p>
        <ul>
          <li>{i18n.flexible_and_quick_appointment_scheduling}</li>
          <li>{i18n.no_waiting_times}</li>
          <li>{i18n.sufficient_time_for_confidential_discussions}</li>
          <li>{i18n.personal_care_no_substitute_doctors}</li>
          <li>{i18n.rapid_connection_to_the_university_hospital_graz_if_needed}</li>
          <li>{i18n.prevention_therapy_and_aftercare_from_a_single_source}</li>
        </ul>
        <br />
        <p>{i18n.do_i_need_a_bank_transfer}</p>
        <p>{i18n.a_referral_from_the_family_doctor}</p>
        <br />
        <p>{i18n.can_i_get_recipes_from_you}</p>
        <p>{i18n.medications_are_stored_as_e_prescriptions}</p>
        <br />
        <p>{i18n.as_a_private_physician_i_have_the_authority_to_prescribe_medication}</p>
        <p><b>{i18n.should_you_have_any_further_questions}</b></p>
    </Stack>
  </>
  )
}
