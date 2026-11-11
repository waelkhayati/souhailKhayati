import React, { useEffect, useState } from 'react'
import style from './contact.module.css'
import { Stack, Box, Button, TextField, Alert, useMediaQuery, FormHelperText } from '@mui/material'
import { I18nContext, LanguageContext, PrivacyConsentContext } from '../../pages/_app'
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import Snackbar from '@mui/material/Snackbar';
import { useOpeningHours } from '../../lib/use-opening-hours';
import {
  EReCaptchaV2Size,
  EReCaptchaV2Theme,
  ReCaptchaProvider,
  ReCaptchaV2,
} from 'react-recaptcha-x';



const schema = z.object({
  name: z.string().min(1, "please_enter_your_name"),
  email: z.string().min(1, "please_enter_your_email").email("invalid_email"),
  phone: z.string().min(1, "please_enter_your_phone_number"),
  message: z.string().min(1, "please_write_your_message"),
});

type ContactFormValues = z.infer<typeof schema>;

export default function Contact() {

  const i18n = React.useContext(I18nContext);
  const { locale } = React.useContext(LanguageContext);
  const { preferences, externalServicesAllowed, savePreferences } = React.useContext(PrivacyConsentContext);
  const mobile = useMediaQuery('(max-width: 768px)');
  const openingHours = useOpeningHours(
    locale,
    i18n.our_work_hours_2,
    i18n.closed,
    i18n.by_telephone_appointment
  );
  const [businessContact, setBusinessContact] = useState({
    address: 'Marktplatz 4, 1. Stock, 8071 Hausmannstätten, Austria',
    phone: '+43 664 1441636',
    additionalPhone: '',
  });

  useEffect(() => {
    fetch('/api/admin/business-contact')
      .then((response) => response.ok ? response.json() : null)
      .then((contact) => {
        if (contact?.address && contact?.phone) setBusinessContact(contact);
      })
      .catch((error) => console.error('Could not load business contact details:', error));
  }, []);

 
  const { register, handleSubmit, formState: { errors }, reset } = useForm<ContactFormValues>({
    resolver: zodResolver(schema),
    mode: "onChange",
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      message: "",
    },
  });

  const [submissionStatus, setSubmissionStatus] = useState<'success' | 'error' | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [captchaToken, setCaptchaToken] = useState('')
  const [captchaError, setCaptchaError] = useState(false)
  const [captchaKey, setCaptchaKey] = useState(0)

  const captchaCallback = (result: string | false | Error) => {
    if (typeof result === 'string') {
      setCaptchaToken(result);
      setCaptchaError(false);
    } else {
      setCaptchaToken('');
      if (result instanceof Error) {
        console.error('CAPTCHA verification could not be completed:', result);
      }
    }
  }

  const onSubmit = async (values: ContactFormValues) => {
    if (!captchaToken) {
      setCaptchaError(true);
      return;
    }

    setIsSubmitting(true);
    setSubmissionStatus(null);
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...values, captchaToken }),
      });

      if (!response.ok) {
        throw new Error(`Contact request failed with status ${response.status}`);
      }

      reset();
      setCaptchaKey((key) => key + 1);
      setCaptchaToken('');
      setCaptchaError(false);
      setSubmissionStatus('success');
    } catch (error) {
      console.error('Contact form submission failed:', error instanceof Error ? error.message : error);
      setCaptchaKey((key) => key + 1);
      setCaptchaToken('');
      setCaptchaError(false);
      setSubmissionStatus('error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = (event?: React.SyntheticEvent | Event, reason?: string) => {
    if (reason === 'clickaway') {
      return;
    }

    setSubmissionStatus(null);
  };

  const enableGoogleServices = () => {
    savePreferences({
      analytics: preferences?.analytics ?? false,
      externalServices: true,
    });
  };

  return (
    <>
    
      <Box className={style.container}>
      
        <Stack className={style.mapContainer}>

          {externalServicesAllowed ? (
            <iframe
              title="Google Maps"
              src={`https://maps.google.com/maps?q=${encodeURIComponent(businessContact.address)}&output=embed`}
              width="100%"
              height="100%"
              loading="lazy"
              className={style.map}
            />
          ) : (
            <div className={style.mapConsent}>
              <p>{i18n.externalServicesNotice}</p>
              <Button variant="contained" onClick={enableGoogleServices}>
                {i18n.enableExternalServices}
              </Button>
              <a
                href={`https://maps.google.com/?q=${encodeURIComponent(businessContact.address)}`}
                target="_blank"
                rel="noreferrer"
              >
                {i18n.openInMaps}
              </a>
            </div>
          )}
        </Stack>
        <Stack className={style.details}>
           <h2>{i18n.email}</h2>
           <p>ordination@urologe-khayati.at</p>
           <h2>{i18n.address}</h2>
           <p>{businessContact.address}</p>
           <h2>{i18n.phone}</h2>
           <p><a href={`tel:${businessContact.phone.replace(/[^\d+]/g, '')}`}>{businessContact.phone}</a></p>
           {businessContact.additionalPhone && (
             <p><a href={`tel:${businessContact.additionalPhone.replace(/[^\d+]/g, '')}`}>{businessContact.additionalPhone}</a></p>
           )}
           <h2>{i18n.our_work_hours}</h2>
           <p style={{ whiteSpace: 'pre-line' }}>{openingHours}</p>
        </Stack>

        
      </Box>
 <Stack className={style.container2}>
      <h1 className={style.title}>{i18n.make_an_appointment}</h1>

       
        {/* <Stack className={style.image}>
          <img src="/assets/ordination.jpg" alt=""/>
        </Stack> */}
        
          <form className={style.form} onSubmit={handleSubmit(onSubmit)}>

            <TextField
              {...register("name")} id="name" name="name" label={i18n.name} variant="outlined" fullWidth type='name'
              error={errors.name !== undefined}
              helperText={errors.name?.message && i18n[errors.name.message]}   
            />

            <TextField
              {...register("email")} id="email" name="email" label={i18n.email} variant="outlined" fullWidth type='email'
              error={errors.email !== undefined}
              helperText={errors.email?.message && i18n[errors.email.message]}       
            />

            <TextField
              {...register("phone")} id="phone" name="phone" label={i18n.phone} variant="outlined" fullWidth type='tel'
              error={errors.phone !== undefined}
              helperText={errors.phone?.message && i18n[errors.phone.message]}
            />
        
            <TextField
              {...register("message")} id="message" name="message" label={i18n.message} 
              placeholder={i18n.write_your_message_here} multiline rows={8} variant="outlined" fullWidth
              error={errors.message !== undefined}
              helperText={errors.message?.message && i18n[errors.message.message]}
            />

            <Alert severity="info">{i18n.healthDataWarning}</Alert>

            <Stack className={style.hello} justifyContent={'space-between'} direction={mobile?"column":"row"}>
              <Box width={"304px"} style={mobile?{marginLeft:"auto"}:{}}>
                {externalServicesAllowed ? (
                  <ReCaptchaProvider
                    siteKeyV2="6Lcprc0nAAAAAPs9QBtfOBvX_oD1-nqGShDiMI2q"
                    langCode={locale.split(/[-_]/)[0]}
                    hideV3Badge={true}
                  >
                    <ReCaptchaV2
                      key={captchaKey}
                      callback={captchaCallback}
                      theme={EReCaptchaV2Theme.Light}
                      size={EReCaptchaV2Size.Normal}
                      tabindex={0}
                    />
                  </ReCaptchaProvider>
                ) : (
                  <div>
                    <p>{i18n.externalServicesNotice}</p>
                    <Button type="button" variant="outlined" onClick={enableGoogleServices}>
                      {i18n.enableExternalServices}
                    </Button>
                  </div>
                )}
                {captchaError&&<FormHelperText sx={{color:"#d32f2f"}}>{i18n.contactCaptchaRequired}</FormHelperText>}
              </Box>
              <Button 
                type="submit"    
                disabled={isSubmitting}
                sx={mobile?{
                  width: "100px", height:"40px", ml:"auto", mt:"25px", background:"var(--primary)", color:"white", 
                  "&:hover": {
                    background: "transparent", color: "var(--primary)", },}:
                    { width: "100px", height:"40px", background:"var(--primary)", color:"white", "&:hover": {
                    background: "transparent", color: "var(--primary)", },
                  }}
              >
                {isSubmitting ? i18n.contactSending : i18n.send}
              </Button>
            </Stack>
          </form>
        </Stack>

      <Stack className={style.imprint}>
          <h2 id="impressum">{i18n.imprint_and_legal_information}</h2>
          <p><b>Informationen und Offenlegung gemäß § 25 MedienG, §5 (1) ECG § 63 GewO und § 14 UGB</b></p><br />
          <p><b>Betreiber der Webseite: </b>Dr. Souhail Khayati</p><br />
          <p><b>Anschrift: </b>Marktplatz 4, 8071, Hausmannstätten, Österreich</p><br />
          <p><b>Kontaktdaten: </b></p>
          <p>Telefon: +43 664 1441636</p>
          <p>Email: <a href="mailto:ordination@urologe-khayati.at">ordination@urologe-khayati.at</a>  </p><br />
          <p><b>Anwendbare Rechtsvorschrift: </b> <a href="https://www.ris.bka.gv.at/">www.ris.bka.gv.at</a></p><br />
          <p><b>Berufsbezeichnung: </b>Wahlarztordination</p><br />
          <p><b>Urheberrecht: </b>Die auf dieser Webseite zur Verfügung gestellten Inhalte unterliegen, soweit dies rechtlich möglich ist, diversen Schutzrechten (z.B dem Urheberrecht). Eine Verwendung oder Verbreitung von bereitgestelltem Material, bedarf der schriftlichen Zustimmung des Webseitenbetreibers.</p><br />
          <p><b>Haftungsausschluss: </b>Der Betreiber dieser Webseite hat alle Inhalte sowie ausgehende Links mit größtmöglichem Sorgfaltsmaßstab kontrolliert und ausgewählt. Trotzdem wird keine Haftung für den Inhalt externer Webseiten übernommen. Für diesen ist ausschließlich deren jeweiliger Betreiber verantwortlich. Für den Fall, dass Sie auf ausgehende Links aufmerksam werden, welche auf eine Seite mit rechtswidriger Tätigkeit oder rechtswidrigem Inhalt verweisen, ersuchen wir um entsprechenden Hinweis an die obig angeführte Email-Adresse, um betroffene Inhalt umgehend nach § 17 (2) ECG zu entfernen. </p><br />
          <p>Die Urheberrechte Dritter werden vom Betreiber dieser Webseite mit größter Sorgfalt beachtet. Sollten Sie auf eine Urheberrechtsverletzung aufmerksam werden, ersuchen wir auch um einen entsprechenden Hinweis. Bei Bekanntwerden derartiger Rechtsverletzungen wird der Webseitenbetreiber den betroffenen Inhalt umgehend entfernen.</p>
          <br />
          <h2 id="datenschutz">Datenschutzerklärung</h2>
          <p>In folgender Datenschutzerklärung informieren wir Sie über die wichtigsten Aspekte der Datenverarbeitung im Rahmen unserer Webseite. Wir erheben und verarbeiten personenbezogene Daten auf Grundlage der Datenschutz-Grundverordnung (DSGVO) und der anwendbaren österreichischen Datenschutz- und Telekommunikationsvorschriften. </p><br />
          <p>Sobald Sie als Benutzer auf unsere Webseite zugreifen oder diese besuchen wird Ihre IP-Adresse, Beginn sowie Beginn und Ende der Sitzung erfasst. Dies ist technisch bedingt und stellt somit ein berechtigtes Interesse iSv Art 6 Abs 1 lit f DSGVO. </p><br />
          <p><b>Kontakt mit uns</b></p>
          <p>Wenn Sie uns über das Kontaktformular oder per E-Mail kontaktieren, verarbeiten wir Ihre Angaben zur Bearbeitung Ihrer Anfrage. Bei Nutzung des Kontaktformulars werden die Angaben zur Zustellung an unseren E-Mail-Dienstleister Resend übermittelt; Google reCAPTCHA wird zur Spam-Prüfung verwendet. Die Daten werden nur so lange aufbewahrt, wie dies für die Bearbeitung und gemäß den gesetzlichen Aufbewahrungspflichten erforderlich ist. Weitere Informationen finden Sie in den Datenschutzhinweisen von <a href="https://resend.com/legal/privacy-policy" target="_blank" rel="noreferrer">Resend</a> und <a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer">Google</a>.</p><br />
          <p><b>Einwilligung und optionale Dienste</b></p>
          <p>Ihre Auswahl zu den Datenschutzeinstellungen wird für höchstens sechs Monate lokal in Ihrem Browser gespeichert. Auch Ihre gewählte Sprache wird lokal gespeichert. Google Analytics wird nur geladen, wenn Sie der Reichweitenmessung zustimmen. Google Maps und Google reCAPTCHA werden nur nach Ihrer Zustimmung zu externen Diensten geladen. Sie können Ihre Auswahl jederzeit über den Link „Datenschutzeinstellungen“ im Fußbereich der Website ändern oder widerrufen. Weitere Informationen zu den Anbietern finden Sie in den Datenschutzhinweisen von <a href="https://policies.google.com/privacy?hl=de" target="_blank" rel="noreferrer">Google</a>.</p><br />
          <p><b>Google Analytics</b></p>
          <p>Bei erteilter Einwilligung wird Google Analytics zur Reichweitenmessung eingesetzt. Dabei können Nutzungsdaten und Online-Kennungen durch Google verarbeitet werden. Die Einwilligung können Sie jederzeit über die Datenschutzeinstellungen widerrufen. Details zu den Verarbeitungsbedingungen und möglichen Drittlandübermittlungen finden Sie in den Datenschutzhinweisen von Google.</p><br />
          <p><b>Google Maps</b></p>
          <p>Die Karte wird erst geladen, wenn Sie der Nutzung externer Dienste zugestimmt haben. Anbieter ist Google Ireland Limited, Gordon House, Barrow Street, Dublin 4, Irland. Beim Laden können insbesondere Ihre IP-Adresse und weitere technische Daten an Google übermittelt und auch außerhalb des Europäischen Wirtschaftsraums verarbeitet werden. Informationen hierzu finden Sie in den <a href="https://policies.google.com/privacy?hl=de" target="_blank" rel="noreferrer">Datenschutzhinweisen von Google</a>.</p>
          <p>Google Ireland Limited, Gordon House, Barrow Street, Dublin 4, Ireland. Tel: +353 1 543 1000</p>
          <p><b>Google reCAPTCHA</b></p>
          <p>Das Kontaktformular verwendet Google reCAPTCHA zur Abwehr automatisierter Eingaben. reCAPTCHA wird erst geladen, wenn Sie externen Diensten zugestimmt haben. Dabei können technische Nutzungsdaten an Google übermittelt werden. Weitere Informationen finden Sie in den <a href="https://policies.google.com/privacy?hl=de" target="_blank" rel="noreferrer">Datenschutzhinweisen von Google</a> und den <a href="https://policies.google.com/terms?hl=de" target="_blank" rel="noreferrer">Nutzungsbedingungen von Google</a>.</p><br />
          <p><b>Live-Chat mit dem Ordinationsteam</b></p>
          <p>Der optionale Live-Chat verbindet Sie mit einer Mitarbeiterin oder einem Mitarbeiter der Ordination; Nachrichten werden nicht an Avicenna übermittelt oder von einer KI ausgewertet. Er ist ausschließlich für organisatorische Fragen vorgesehen. Bitte senden Sie keine Gesundheitsdaten, Symptome, Befunde oder Diagnosen. Chat-Nachrichten werden in der von der Ordination verwendeten Neon-Datenbank gespeichert und spätestens nach 30 Tagen gelöscht; Sie können die Unterhaltung auch vorher über „Chat beenden und löschen“ entfernen. Eine E-Mail-Benachrichtigung über eine neue Unterhaltung enthält keine Chat-Nachrichten. Der Chat ist nicht Ende-zu-Ende-verschlüsselt und nicht für Notfälle geeignet. Weitere Einzelheiten zu Speicherort, Auftragsverarbeitung und möglichen Drittlandübermittlungen sind vor Aktivierung mit den jeweiligen Anbietern und der Datenschutzberatung der Ordination zu prüfen.</p><br />
          <p><b>Server-Log Files</b></p>
          <p>Diese Webseite und der damit verbundene Provider erhebt im Zuge der Webseitennutzung automatisch Informationen im Rahmen sogenannter „Server-Log Files“. Dies betrifft insbesondere: </p>
          <ul>
            <li>IP-Adresse oder Hostname </li>
            <li>den verwendeten Browser </li>
            <li>Aufenthaltsdauer auf der Webseite sowie Datum und Uhrzeit </li>
            <li>aufgerufene Seiten der Webseite </li>
            <li>Spracheinstellungen und Betriebssystem </li>
            <li>&quotLeaving-Page&quot (auf welcher URL hat der Benutzer die Webseite verlassen) </li>
            <li>ISP (Internet Service Provider) </li>
          </ul>
          <p>Diese erhobenen Informationen werden nicht personenbezogen verarbeitet oder mit personenbezogenen Daten in Verbindung gebracht. </p><br />
          <p>Der Webseitenbetreiber behält es sich vor, im Falle von Bekanntwerden rechtswidriger Tätigkeiten, diese Daten auszuwerten oder zu überprüfen. </p><br />
          <p><b>Ihre Rechte als Betroffener</b></p>
          <p>Sie als Betroffener haben bezüglich Ihrer Daten, welche bei uns gespeichert sind grundsätzlich ein Recht auf:</p>
          <ul>
            <li>Auskunft</li>
            <li>Löschung der Daten</li>
            <li>Berichtigung der Daten</li>
            <li>Übertragbarkeit der Daten</li>
            <li>Wiederruf und Widerspruch zur Datenverarbeitung</li>
            <li>Einschränkung</li>
          </ul>
          <p>Wenn sie vermuten, dass im Zuge der Verarbeitung Ihrer Daten Verstöße gegen das Datenschutzrecht passiert sind, so haben Sie die Möglichkeit sich bei uns (<a href="mailto:ordination@urologe-khayati.at">ordination@urologe-khayati.at</a>) oder der Datenschutzbehörde zu beschweren.</p><br />
          <p><b>Sie erreichen uns unter folgenden Kontaktdaten:</b></p>
          <p><b>Webseitenbetreiber: </b>Dr. Souhail Khayati</p>
          <p><b>Telefonnummer: </b>+43 664 1441636</p>
          <p><b>Email: </b>ordination@urologe-khayati.at</p>
      </Stack>

      <Snackbar open={submissionStatus !== null} autoHideDuration={6000} onClose={handleClose}>
        <Alert variant='filled' onClose={handleClose} severity={submissionStatus === 'success' ? 'success' : 'error'} sx={{ width: '100%' }}>
        {submissionStatus === 'success' ? i18n.contactSentSuccessfully : i18n.contactSendFailed}
        </Alert>
      </Snackbar>
    </>
  )
}
