import React, { useEffect, useState } from 'react'
import style from './contact.module.css'
import { Stack, Box, Button, TextField, Alert, useMediaQuery, FormHelperText } from '@mui/material'
import { I18nContext, LanguageContext } from '../../pages/_app'
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import Snackbar from '@mui/material/Snackbar';
import { useOpeningHours } from '../../lib/use-opening-hours';
import emailjs from '@emailjs/browser';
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

const EMAILJS_SERVICE_ID = process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID || 'service_qskou9m';
const EMAILJS_TEMPLATE_ID = process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID || 'template_zcmubp9';
const EMAILJS_PUBLIC_KEY = process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY || 'Koqy_BPWTmF59J1Y_';

export default function Contact() {

  const i18n = React.useContext(I18nContext);
  const { locale } = React.useContext(LanguageContext);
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

      await emailjs.send(
        EMAILJS_SERVICE_ID,
        EMAILJS_TEMPLATE_ID,
        {
          name: values.name,
          email: values.email,
          from_email: 'urologekhayati@gmail.com',
          reply_to: values.email,
          phone: values.phone,
          message: values.message,
          to_email: 'ordination@urologe-khayati.at',
        },
        EMAILJS_PUBLIC_KEY
      );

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

  return (
    <>
    
      <Box className={style.container}>
      
        <Stack className={style.mapContainer}>

          <iframe
            src={`https://maps.google.com/maps?q=${encodeURIComponent(businessContact.address)}&output=embed`}
            width="100%" 
            height="100%" 
            loading='lazy'
            frame-border={0}
            margin-height={0} 
            margin-width={0} 
            className={style.map}
          />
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

            <Stack className={style.hello} justifyContent={'space-between'} direction={mobile?"column":"row"}>
              <Box width={"304px"} style={mobile?{marginLeft:"auto"}:{}}>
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
          <h2>{i18n.imprint_and_legal_information}</h2>
          <p><b>Informationen und Offenlegung gemäß § 25 MedienG, §5 (1) ECG § 63 GewO und § 14 UGB</b></p><br />
          <p><b>Betreiber der Webseite: </b>Dr. Souhail Khayati</p><br />
          <p><b>Anschrift: </b>Marktplatz 4, 8071, Hausmannstätten, Österreich</p><br />
          <p><b>Kontaktdaten: </b></p>
          <p>Telefon: +43 664 1441636</p>
          <p>Email: <a href="mailto:ordination@urologe-khayati.at">ordination@urologe-khayati.at</a>  </p><br />
          <p><b>Anwendbare Rechtsvorschrift: </b> <a href="https://www.ris.bka.gv.at/">www.ris.bka.gv.at</a></p><br />
          <p><b>Berufsbezeichnung: </b>Wahlarztordination</p><br />
          <p><b>Online Streitbeilegung: </b>Verbraucher mit einer Niederlassung in Österreich oder einem sonstigen Vertragsstaat der ODR-VO, haben die Möglichkeit bei Problemen hinsichtlich des entgeltlichen Kaufs von Waren oder Dienstleistungen die Online-Streitbelegung der Europäischen Kommission über folgende Plattform in Anspruch zu nehmen <a href="https://ec.europa.eu/consumers/odr">https://ec.europa.eu/consumers/odr</a></p><br />
          <p><b>Urheberrecht: </b>Die auf dieser Webseite zur Verfügung gestellten Inhalte unterliegen, soweit dies rechtlich möglich ist, diversen Schutzrechten (z.B dem Urheberrecht). Eine Verwendung oder Verbreitung von bereitgestelltem Material, bedarf der schriftlichen Zustimmung des Webseitenbetreibers.</p><br />
          <p><b>Haftungsausschluss: </b>Der Betreiber dieser Webseite hat alle Inhalte sowie ausgehende Links mit größtmöglichem Sorgfaltsmaßstab kontrolliert und ausgewählt. Trotzdem wird keine Haftung für den Inhalt externer Webseiten übernommen. Für diesen ist ausschließlich deren jeweiliger Betreiber verantwortlich. Für den Fall, dass Sie auf ausgehende Links aufmerksam werden, welche auf eine Seite mit rechtswidriger Tätigkeit oder rechtswidrigem Inhalt verweisen, ersuchen wir um entsprechenden Hinweis an die obig angeführte Email-Adresse, um betroffene Inhalt umgehend nach § 17 (2) ECG zu entfernen. </p><br />
          <p>Die Urheberrechte Dritter werden vom Betreiber dieser Webseite mit größter Sorgfalt beachtet. Sollten Sie auf eine Urheberrechtsverletzung aufmerksam werden, ersuchen wir auch um einen entsprechenden Hinweis. Bei Bekanntwerden derartiger Rechtsverletzungen wird der Webseitenbetreiber den betroffenen Inhalt umgehend entfernen.</p>
          <br />
          <h2>Datenschutzerklärung</h2>
          <p>In folgender Datenschutzerklärung informieren wir Sie über die wichtigsten Aspekte der Datenverarbeitung im Rahmen unserer Webseite. Wir erheben und verarbeiten personenbezogene Daten nur auf Grundlage der gesetzlichen Bestimmungen (Datenschutzgrundverordnung, Telekommunikationsgesetz 2003). </p><br />
          <p>Sobald Sie als Benutzer auf unsere Webseite zugreifen oder diese besuchen wird Ihre IP-Adresse, Beginn sowie Beginn und Ende der Sitzung erfasst. Dies ist technisch bedingt und stellt somit ein berechtigtes Interesse iSv Art 6 Abs 1 lit f DSGVO. </p><br />
          <p><b>Kontakt mit uns</b></p>
          <p>Wenn Sie uns über das Kontaktformular oder per E-Mail kontaktieren, verarbeiten wir Ihre Angaben zur Bearbeitung Ihrer Anfrage. Bei Nutzung des Kontaktformulars werden die Angaben zur Zustellung an unseren E-Mail-Dienstleister EmailJS übermittelt; Google reCAPTCHA wird zur Spam-Prüfung verwendet. Die Daten werden nur so lange aufbewahrt, wie dies für die Bearbeitung und gemäß den gesetzlichen Aufbewahrungspflichten erforderlich ist. Weitere Informationen finden Sie in den Datenschutzhinweisen von <a href="https://www.emailjs.com/legal/privacy-policy/" target="_blank" rel="noreferrer">EmailJS</a> und <a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer">Google</a>.</p><br />
          <p><b>Cookies</b></p>    
          <p>Unsere Website verwendet so genannte Cookies. Dabei handelt es sich um kleine Textdateien, die mit Hilfe des Browsers auf Ihrem Endgerät abgelegt werden. Sie richten keinen Schaden an. Wir nutzen Cookies dazu, unser Angebot nutzerfreundlich zu gestalten. Einige Cookies bleiben auf Ihrem Endgerät gespeichert, bis Sie diese löschen. Sie ermöglichen es uns, Ihren Browser beim nächsten Besuch wiederzuerkennen. Wenn Sie dies nicht wünschen, so können Sie Ihren Browser so einrichten, dass er Sie über das Setzen von Cookies informiert und Sie dies nur im Einzelfall erlauben. Bei der Deaktivierung von Cookies kann die Funktionalität unserer Website eingeschränkt sein.</p><br />
          <p><b>Google Maps</b></p>
          <p>Unsere Website verwendet Funktionen des Webkartendienstes „Google Maps“. Der Dienstanbieter dieser Funktion ist: </p>
          <p><ul><li>Google Ireland Limited Gordon House, Barrow Street Dublin 4. Ireland. Tel: +353 1 543 1000</li></ul></p>
          <p>Im Zuge der Nutzung von Google Maps ist es notwendig Ihre IP-Adresse zu speichern und zu verarbeiten. Google überträgt in der Regel an einen Server in den USA und speichert die Daten dort. Die Verarbeitung geschieht durch den Diensteanbieter (oben genannt), der Betreiber dieser Homepage hat keinen Einfluss auf die Übertragung der Daten.</p><br />
          <p>Die Datenverarbeitung erfolgt auf Basis der gesetzlichen Bestimmungen des § 96 Abs 3 TKG sowie des Art 6 Abs 1 lit f (berechtigtes Interesse) der DSGVO. Die Nutzung von Google Maps erhöht die Auffindbarkeit der Orte, welche auf unserer Webseite bereitgestellt werden. </p><br />
          <p>Weitere Informationen über den Umgang mit Nutzerdaten des Diensteanbieters „Google“ können Sie der Datenschutzerklärung entnehmen: </p><br />
          <a href="https://policies.google.com/privacy?hl=de">https://policies.google.com/privacy?hl=de</a><br />
          <p>Google verarbeitet die Daten auch in den USA, hat sich jedoch dem EU-US Privacy-Shield unterworfen. </p><br />
          <a href="https://www.privacyshield.gov/EU-US-Framework">https://www.privacyshield.gov/EU-US-Framework </a><br />
          <p><b>Google Fonts</b></p>
          <p>Unsere Website verwendet Schriftarten von „Google Fonts“. Der Dienstanbieter dieser Funktion ist: </p>
          <p><ul><li>Google Ireland Limited Gordon House, Barrow Street Dublin 4. Ireland </li></ul></p>
          <p>Tel: +353 1 543 1000 </p><br />
          <p>Beim Aufrufen dieser Webseite lädt Ihr Browser Schriftarten und speichert diese in den Cache. Da Sie, als Besucher der Webseite, Daten des Dienstanbieters empfangen kann Google unter Umständen Cookies auf Ihrem Rechner setzen oder analysieren. </p><br />
          <p>Die Nutzung von „Google-Fonts“ dient der Optimierung unserer Dienstleistung und der einheitlichen Darstellung von Inhalten. Dies stellt ein berechtigtes Interesse im Sinne von Art. 6 Abs. 1 lit. f DSGVO dar. </p><br />
          <p>Weitere Informationen zu Google Fonts erhalten Sie unter folgendem Link:</p>
          <p><ul><li><a href="https://developers.google.com/fonts/faq">https://developers.google.com/fonts/faq</a></li></ul></p>
          <p>Weitere Informationen über den Umgang mit Nutzerdaten von Google können Sie der Datenschutzerklärung entnehmen:</p>
          <p><ul><li><a href="https://policies.google.com/privacy?hl=de">https://policies.google.com/privacy?hl=de</a></li></ul></p>
          <p>Google verarbeitet die Daten auch in den USA, hat sich jedoch dem EU-US Privacy-Shield unterworfen.</p><br />
          <a href="https://www.privacyshield.gov/EU-US-Framework">https://www.privacyshield.gov/EU-US-Framework</a><br />
          <p><b>Server-Log Files</b></p>
          <p>Diese Webseite und der damit verbundene Provider erhebt im Zuge der Webseitennutzung automatisch Informationen im Rahmen sogenannter „Server-Log Files“. Dies betrifft insbesondere: </p>
          <p>
          <ul>
            <li>IP-Adresse oder Hostname </li>
            <li>den verwendeten Browser </li>
            <li>Aufenthaltsdauer auf der Webseite sowie Datum und Uhrzeit </li>
            <li>aufgerufene Seiten der Webseite </li>
            <li>Spracheinstellungen und Betriebssystem </li>
            <li>&quotLeaving-Page&quot (auf welcher URL hat der Benutzer die Webseite verlassen) </li>
            <li>ISP (Internet Service Provider) </li>
          </ul>
          </p>
          <p>Diese erhobenen Informationen werden nicht personenbezogen verarbeitet oder mit personenbezogenen Daten in Verbindung gebracht. </p><br />
          <p>Der Webseitenbetreiber behält es sich vor, im Falle von Bekanntwerden rechtswidriger Tätigkeiten, diese Daten auszuwerten oder zu überprüfen. </p><br />
          <p><b>Ihre Rechte als Betroffener</b></p>
          <p>Sie als Betroffener haben bezüglich Ihrer Daten, welche bei uns gespeichert sind grundsätzlich ein Recht auf:</p>
          <p>
          <ul>
            <li>Auskunft</li>
            <li>Löschung der Daten</li>
            <li>Berichtigung der Daten</li>
            <li>Übertragbarkeit der Daten</li>
            <li>Wiederruf und Widerspruch zur Datenverarbeitung</li>
            <li>Einschränkung</li>
          </ul>
          </p>
          <p>Wenn sie vermuten, dass im Zuge der Verarbeitung Ihrer Daten Verstöße gegen das Datenschutzrecht passiert sind, so haben Sie die Möglichkeit sich bei uns (<a href="mailto:ordination@urologe-khayati.at">ordination@urologe-khayati.at</a>) oder der Datenschutzbehörde zu beschweren.</p><br />
          <p><b>Sie erreichen uns unter folgenden Kontaktdaten:</b></p>
          <p><b>Webseitenbetreiber: </b>Dr. Souhail Khayati</p>
          <p><b>Telefonnummer: </b>0664 4028584</p>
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
