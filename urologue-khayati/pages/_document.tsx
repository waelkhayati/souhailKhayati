import Document, {
  DocumentContext,
  DocumentInitialProps,
  Html,
  Head,
  Main,
  NextScript,
} from "next/document";

type MyDocumentProps = DocumentInitialProps & { locale: string };

export default class MyDocument extends Document<MyDocumentProps> {
  static async getInitialProps(ctx: DocumentContext): Promise<MyDocumentProps> {
    const initialProps = await Document.getInitialProps(ctx);
    const locale = ctx.locale || 'de-AT';
    return { ...initialProps, locale };
  }

  render() {
    const locale = this.props.locale;
    return (
      <Html dir={locale.startsWith('ar') ? 'rtl' : 'ltr'} lang={locale.replace('_', '-')}>
        <Head />
        <body>
          <Main />
          <NextScript />
        </body>
      </Html>
    );
  }
}
