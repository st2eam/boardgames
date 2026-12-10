"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations, useLocale } from "next-intl";
import { saveLocalePreference } from "@/lib/locale-storage";

export function Header() {
  const t = useTranslations();
  const locale = useLocale();
  const pathname = usePathname();
  const isZh = locale === "zh";
  const otherLocale = isZh ? "en" : "zh";
  const otherPath = pathname.replace(/^\/(zh|en)/, `/${otherLocale}`);

  return (
    <header className="shelf-header sticky top-0 z-40">
      <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link
          href={`/${locale}`}
          className="shelf-link min-w-0 font-heading text-xl font-bold tracking-tight"
        >
          {t("home.title")}
        </Link>
        <nav aria-label={t("common.language")} className="flex items-center gap-3">
          <Link
            href={otherPath}
            onClick={() => saveLocalePreference(otherLocale)}
            className="shelf-button whitespace-nowrap"
            lang={otherLocale}
            hrefLang={otherLocale}
          >
            {isZh ? t("common.english") : t("common.chinese")}
          </Link>
        </nav>
      </div>
    </header>
  );
}
