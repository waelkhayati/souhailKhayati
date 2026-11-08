import Document, { Html, Head, Main, NextScript, DocumentContext } from "next/document";

type DocumentProps = {
  locale?: string;
};

export default class MyDocument extends Document<DocumentProps> {
  static async getInitialProps(context: DocumentContext) {
    const initialProps = await Document.getInitialProps(context);
    return { ...initialProps, locale: context.locale };
  }

  render() {
    const isArabic = this.props.locale === "ar_001";

    return (
      <Html {...(isArabic ? { dir: "rtl", lang: "ar" } : {})}>
        <Head />
        <body>
          <Main />
          <NextScript />
        </body>
      </Html>
    );
  }
}
