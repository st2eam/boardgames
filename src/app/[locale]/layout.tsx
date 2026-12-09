import { routing } from "@/i18n/routing";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { notFound } from "next/navigation";
import { SiteDocument } from "../site-document";
import { Header } from "@/shared/layout/Header";
import { Footer } from "@/shared/layout/Footer";
import { BackToTop } from "@/shared/layout/BackToTop";

export { metadata, viewport } from "../site-document";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();

  const messages = (
    await import(`../../../messages/${locale}.json`)
  ).default;

  return (
    <SiteDocument locale={locale}>
      <NextIntlClientProvider messages={messages} locale={locale}>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{localStorage.setItem("preferred-locale",${JSON.stringify(locale)})}catch(e){}`,
          }}
        />
        <div className="flex min-h-full flex-col">
          <a
            href="#main-content"
            className="sr-only z-50 rounded-lg bg-primary-dark px-4 py-3 text-white focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
          >
            {messages.common.skipToContent}
          </a>
          <Header />
          <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">{children}</main>
          <Footer />
          <BackToTop />
        </div>
      </NextIntlClientProvider>
    </SiteDocument>
  );
}
