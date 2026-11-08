import { Stack } from '@mui/material';
import { useRouter } from 'next/router';
import Head from 'next/head';
import type { GetServerSideProps } from 'next';
import type { SupportedLocale } from './_app';
import Contact from '../components/Contact/Contact';
import Doctor from '../components/Doctor/Doctor';
import Footer from '../components/Footer/Footer';
import Header from '../components/Header/Header';
import Homepage from '../components/Homepage/Homepage';
import Navbar from '../components/Navbar/Navbar';
import Practice from '../components/Practice/Practice';
import Services from '../components/Services/Services';
import style from '../styles/page.module.css';

const SITE_URL = 'https://urologe-khayati.at';
const SOCIAL_IMAGE = `${SITE_URL}/assets/hero.jpg`;

type PageMetadata = { title: string; description: string };
type LocalePageMetadata = {
  home: PageMetadata;
  leistungen: PageMetadata[];
  wahlarzt: PageMetadata;
  arzt: PageMetadata;
  kontakt: PageMetadata;
};

const supportedLocales: SupportedLocale[] = ['de-AT', 'en-US', 'fr-FR', 'it-IT', 'ar_001'];
const hreflangByLocale: Record<SupportedLocale, string> = {
  'de-AT': 'de-AT',
  'en-US': 'en-US',
  'fr-FR': 'fr-FR',
  'it-IT': 'it-IT',
  ar_001: 'ar-001',
};
const openGraphLocaleByLocale: Record<SupportedLocale, string> = {
  'de-AT': 'de_AT',
  'en-US': 'en_US',
  'fr-FR': 'fr_FR',
  'it-IT': 'it_IT',
  ar_001: 'ar_001',
};

const pageMetadataByLocale: Record<SupportedLocale, LocalePageMetadata> = {
  'de-AT': {
    home: {
      title: 'Urologe Dr. Souhail Khayati | Urologie in Hausmannstätten',
      description:
        'Urologische und andrologische Betreuung in der Wahlarztordination von Dr. Souhail Khayati in Hausmannstätten bei Graz.',
    },
    leistungen: [
      {
        title: 'Urologische Leistungen | Dr. Souhail Khayati in Hausmannstätten',
        description:
          'Informationen zu urologischer Vorsorge, Diagnostik und Behandlung in der Ordination von Dr. Souhail Khayati.',
      },
      {
        title: 'Andrologie | Dr. Souhail Khayati in Hausmannstätten',
        description:
          'Informationen zum andrologischen Leistungsspektrum der Wahlarztordination von Dr. Souhail Khayati.',
      },
      {
        title: 'Uroonkologie | Dr. Souhail Khayati in Hausmannstätten',
        description:
          'Informationen zu uroonkologischer Betreuung und Behandlung durch Dr. Souhail Khayati.',
      },
      {
        title: 'Radioonkologie | Dr. Souhail Khayati in Hausmannstätten',
        description:
          'Informationen zur radioonkologischen Tätigkeit von Dr. Souhail Khayati.',
      },
    ],
    wahlarzt: {
      title: 'Wahlarztordination | Dr. Souhail Khayati in Hausmannstätten',
      description:
        'Erfahren Sie mehr über die Wahlarztordination, die Betreuung und den Ablauf eines Besuchs bei Dr. Souhail Khayati.',
    },
    arzt: {
      title: 'Dr. Souhail Khayati | Urologe und Androloge',
      description:
        'Lernen Sie Dr. Souhail Khayati, seine medizinische Ausbildung und seine berufliche Tätigkeit in Urologie und Andrologie kennen.',
    },
    kontakt: {
      title: 'Kontakt und Terminvereinbarung | Dr. Souhail Khayati',
      description:
        'Kontakt, Adresse und Öffnungszeiten der urologischen Wahlarztordination von Dr. Souhail Khayati in Hausmannstätten.',
    },
  },
  'en-US': {
    home: {
      title: 'Dr. Souhail Khayati | Urologist in Hausmannstätten, Austria',
      description:
        'Urology and andrology care at the private practice of Dr. Souhail Khayati in Hausmannstätten, near Graz, Austria.',
    },
    leistungen: [
      {
        title: 'Urology Services | Dr. Souhail Khayati',
        description:
          'Learn about urological prevention, diagnostics and treatment at Dr. Souhail Khayati’s practice.',
      },
      {
        title: 'Andrology | Dr. Souhail Khayati',
        description:
          'Information about the andrology services offered at Dr. Souhail Khayati’s private practice.',
      },
      {
        title: 'Uro-oncology | Dr. Souhail Khayati',
        description:
          'Information about uro-oncology care and treatment provided by Dr. Souhail Khayati.',
      },
      {
        title: 'Radiation Oncology | Dr. Souhail Khayati',
        description:
          'Information about Dr. Souhail Khayati’s work in radiation oncology.',
      },
    ],
    wahlarzt: {
      title: 'Private Practice | Dr. Souhail Khayati',
      description:
        'Learn about the private practice, patient care and what to expect when visiting Dr. Souhail Khayati.',
    },
    arzt: {
      title: 'About Dr. Souhail Khayati | Urologist and Andrologist',
      description:
        'Read about Dr. Souhail Khayati’s medical education and professional work in urology and andrology.',
    },
    kontakt: {
      title: 'Contact and Appointments | Dr. Souhail Khayati',
      description:
        'Contact details, address and opening hours for Dr. Souhail Khayati’s urology practice in Hausmannstätten.',
    },
  },
  'fr-FR': {
    home: {
      title: 'Dr Souhail Khayati | Urologue à Hausmannstätten, Autriche',
      description:
        'Soins en urologie et en andrologie au cabinet privé du Dr Souhail Khayati à Hausmannstätten, près de Graz.',
    },
    leistungen: [
      {
        title: 'Services d’urologie | Dr Souhail Khayati',
        description:
          'Découvrez les services de prévention, de diagnostic et de traitement urologiques du Dr Souhail Khayati.',
      },
      {
        title: 'Andrologie | Dr Souhail Khayati',
        description:
          'Informations sur les consultations et services d’andrologie proposés par le Dr Souhail Khayati.',
      },
      {
        title: 'Uro-oncologie | Dr Souhail Khayati',
        description:
          'Informations sur la prise en charge en uro-oncologie par le Dr Souhail Khayati.',
      },
      {
        title: 'Radio-oncologie | Dr Souhail Khayati',
        description:
          'Informations sur l’activité du Dr Souhail Khayati en radio-oncologie.',
      },
    ],
    wahlarzt: {
      title: 'Cabinet privé | Dr Souhail Khayati',
      description:
        'Découvrez le cabinet privé, l’accompagnement proposé et le déroulement d’une consultation.',
    },
    arzt: {
      title: 'À propos du Dr Souhail Khayati | Urologue et andrologue',
      description:
        'Découvrez la formation médicale et le parcours professionnel du Dr Souhail Khayati en urologie et andrologie.',
    },
    kontakt: {
      title: 'Contact et rendez-vous | Dr Souhail Khayati',
      description:
        'Coordonnées, adresse et horaires du cabinet d’urologie du Dr Souhail Khayati à Hausmannstätten.',
    },
  },
  'it-IT': {
    home: {
      title: 'Dr Souhail Khayati | Urologo a Hausmannstätten, Austria',
      description:
        'Assistenza urologica e andrologica presso lo studio privato del Dr Souhail Khayati a Hausmannstätten, vicino a Graz.',
    },
    leistungen: [
      {
        title: 'Prestazioni urologiche | Dr Souhail Khayati',
        description:
          'Scopri i servizi di prevenzione, diagnostica e trattamento urologico offerti dal Dr Souhail Khayati.',
      },
      {
        title: 'Andrologia | Dr Souhail Khayati',
        description:
          'Informazioni sui servizi di andrologia disponibili presso lo studio privato del Dr Souhail Khayati.',
      },
      {
        title: 'Uro-oncologia | Dr Souhail Khayati',
        description:
          'Informazioni sull’assistenza e sui trattamenti uro-oncologici del Dr Souhail Khayati.',
      },
      {
        title: 'Radio-oncologia | Dr Souhail Khayati',
        description:
          'Informazioni sull’attività del Dr Souhail Khayati in radio-oncologia.',
      },
    ],
    wahlarzt: {
      title: 'Studio medico privato | Dr Souhail Khayati',
      description:
        'Scopri lo studio privato, l’assistenza offerta e come si svolge una visita dal Dr Souhail Khayati.',
    },
    arzt: {
      title: 'Dr Souhail Khayati | Urologo e andrologo',
      description:
        'Scopri la formazione medica e l’attività professionale del Dr Souhail Khayati in urologia e andrologia.',
    },
    kontakt: {
      title: 'Contatti e appuntamenti | Dr Souhail Khayati',
      description:
        'Contatti, indirizzo e orari dello studio urologico del Dr Souhail Khayati a Hausmannstätten.',
    },
  },
  ar_001: {
    home: {
      title: 'د. سهيل خياطي | طبيب مسالك بولية في هاوسمانشتاتن',
      description:
        'رعاية في طب المسالك البولية وأمراض الذكورة لدى الدكتور سهيل الخياطي في هاوسمانشتاتن قرب غراتس، النمسا.',
    },
    leistungen: [
      {
        title: 'خدمات المسالك البولية | د. سهيل الخياطي',
        description:
          'تعرّف على خدمات الوقاية والتشخيص والعلاج في عيادة الدكتور سهيل الخياطي.',
      },
      {
        title: 'أمراض الذكورة | د. سهيل الخياطي',
        description:
          'معلومات عن خدمات أمراض الذكورة التي يقدمها الدكتور سهيل الخياطي في عيادته الخاصة.',
      },
      {
        title: 'أورام المسالك البولية | د. سهيل الخياطي',
        description:
          'معلومات عن رعاية وعلاج أورام المسالك البولية لدى الدكتور سهيل الخياطي.',
      },
      {
        title: 'العلاج الإشعاعي للأورام | د. سهيل الخياطي',
        description:
          'معلومات عن عمل الدكتور سهيل الخياطي في مجال العلاج الإشعاعي للأورام.',
      },
    ],
    wahlarzt: {
      title: 'العيادة الخاصة | د. سهيل الخياطي',
      description:
        'تعرّف على العيادة الخاصة والرعاية المقدمة وما يمكن توقعه خلال زيارة الدكتور سهيل الخياطي.',
    },
    arzt: {
      title: 'عن د. سهيل خياطي | اختصاصي المسالك البولية',
      description:
        'معلومات عن تعليم الدكتور سهيل الخياطي الطبي وخبرته المهنية في المسالك البولية وأمراض الذكورة.',
    },
    kontakt: {
      title: 'التواصل وحجز المواعيد | د. سهيل الخياطي',
      description:
        'بيانات التواصل والعنوان وساعات العمل لعيادة الدكتور سهيل الخياطي في هاوسمانشتاتن، النمسا.',
    },
  },
};

type PublicPage = 'home' | 'leistungen' | 'wahlarzt' | 'arzt' | 'kontakt';
type HomePageProps = {
  initialPage: PublicPage;
  initialTab: number;
  initialLocale: SupportedLocale;
};

function getPublicPage(query: string | string[] | undefined): PublicPage {
  const page = Array.isArray(query) ? query[0] : query;
  return page === 'leistungen' || page === 'wahlarzt' || page === 'arzt' || page === 'kontakt'
    ? page
    : 'home';
}

function getServiceTab(query: string | string[] | undefined): number {
  const tab = Array.isArray(query) ? query[0] : query;
  const index = Number(tab);
  return Number.isInteger(index) && index >= 0 && index < pageMetadataByLocale['de-AT'].leistungen.length
    ? index
    : 0;
}

export const getServerSideProps: GetServerSideProps<HomePageProps> = async ({
  query,
  locale,
  res,
}) => {
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');

  return {
    props: {
      initialPage: getPublicPage(query.page),
      initialTab: getServiceTab(query.tab),
      initialLocale: supportedLocales.includes(locale as SupportedLocale)
        ? (locale as SupportedLocale)
        : 'de-AT',
    },
  };
};

function getLocalizedUrl(locale: SupportedLocale, page: PublicPage, tab: number): string {
  const localePrefix = locale === 'de-AT' ? '' : `/${locale}`;
  const pagePath = page === 'home' ? (localePrefix ? '' : '/') : `/${page}`;
  const tabQuery = page === 'leistungen' && tab > 0 ? `?tab=${tab}` : '';
  return `${SITE_URL}${localePrefix}${pagePath}${tabQuery}`;
}

export default function Home({ initialPage, initialTab, initialLocale }: HomePageProps) {
  const router = useRouter();
  const activePage = initialPage;
  const activeTab = activePage === 'leistungen' ? initialTab : 0;
  const metadataForLocale = pageMetadataByLocale[initialLocale];
  const metadata =
    activePage === 'leistungen'
      ? metadataForLocale.leistungen[activeTab]
      : metadataForLocale[activePage];
  const canonicalUrl = getLocalizedUrl(initialLocale, activePage, activeTab);
  const localeAlternates = supportedLocales.map((locale) => (
    <link
      key={locale}
      rel="alternate"
      hrefLang={hreflangByLocale[locale]}
      href={getLocalizedUrl(locale, activePage, activeTab)}
    />
  ));

  const handlePageChange = (page: string) => {
    const destination = page === 'home' ? '/' : `/${page}`;
    router.push(destination, destination, { locale: initialLocale });
  };

  const renderContent = () => {
    switch (activePage) {
      case 'leistungen':
        return <Services initialTab={activeTab} />;
      case 'wahlarzt':
        return <Practice />;
      case 'arzt':
        return <Doctor />;
      case 'kontakt':
        return <Contact />;
      default:
        return <Homepage />;
    }
  };

  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        url: `${SITE_URL}/`,
        name: 'Urologe Dr. Souhail Khayati',
        inLanguage: hreflangByLocale[initialLocale],
        publisher: { '@id': `${SITE_URL}/#physician` },
      },
      {
        '@type': 'Physician',
        '@id': `${SITE_URL}/#physician`,
        name: 'Dr. Souhail Khayati',
        alternateName: ['Souhail Khayati', 'الدكتور سهيل الخياطي', 'د. سهيل الخياطي'],
        url: `${SITE_URL}/`,
        image: SOCIAL_IMAGE,
        description:
          'Wahlarztordination für Urologie in Hausmannstätten, Österreich.',
        medicalSpecialty: 'https://schema.org/Urology',
        address: {
          '@type': 'PostalAddress',
          streetAddress: 'Marktplatz 4/1',
          addressLocality: 'Hausmannstätten',
          postalCode: '8071',
          addressCountry: 'AT',
        },
        telephone: '+43 664 1441636',
      },
      {
        '@type': 'WebPage',
        '@id': `${canonicalUrl}#webpage`,
        url: canonicalUrl,
        name: metadata.title,
        description: metadata.description,
        inLanguage: hreflangByLocale[initialLocale],
        isPartOf: { '@id': `${SITE_URL}/#website` },
        about: { '@id': `${SITE_URL}/#physician` },
      },
    ],
  };

  return (
    <>
      <Head>
        <title>{metadata.title}</title>
        <meta name="description" content={metadata.description} />
        <meta name="robots" content="index,follow,max-image-preview:large" />
        <meta name="googlebot" content="index,follow,max-image-preview:large" />
        <link rel="canonical" href={canonicalUrl} />
        {localeAlternates}
        <link
          rel="alternate"
          hrefLang="x-default"
          href={getLocalizedUrl('de-AT', activePage, activeTab)}
        />
        <link rel="icon" href="/assets/favicon.ico" type="image/x-icon" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="Urologe Dr. Souhail Khayati" />
        <meta property="og:title" content={metadata.title} />
        <meta property="og:description" content={metadata.description} />
        <meta property="og:url" content={canonicalUrl} />
        <meta property="og:image" content={SOCIAL_IMAGE} />
        <meta property="og:image:alt" content="Urologische Ordination in Hausmannstätten" />
        <meta property="og:locale" content={openGraphLocaleByLocale[initialLocale]} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={metadata.title} />
        <meta name="twitter:description" content={metadata.description} />
        <meta name="twitter:image" content={SOCIAL_IMAGE} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
      </Head>
      <Stack className={style.background}>
        <Stack className={style.body}>
          <Header />
          <Navbar activePage={activePage} onPageChange={handlePageChange} />
          {renderContent()}
        </Stack>
      </Stack>
      <Footer />
    </>
  );
}
