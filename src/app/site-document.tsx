import type { Metadata, Viewport } from "next";
import { Fredoka, Nunito, Noto_Sans_SC } from "next/font/google";
import { BASE_PATH, SITE_NAME, SITE_URL, getDefaultOgImage } from "@/lib/seo";
import "./globals.css";
import type { ReactNode } from "react";

const fredoka = Fredoka({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
  variable: "--font-fredoka",
});

const nunito = Nunito({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-nunito",
});

const notoSansSC = Noto_Sans_SC({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  display: "swap",
  variable: "--font-noto-sc",
});

export const viewport: Viewport = { themeColor: "#d97706" };

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_NAME,
    template: `%s - ${SITE_NAME}`,
  },
  description:
    "Bilingual board game rules reference — interactive rules, score trackers, trainers, and AI Q&A.",
  applicationName: SITE_NAME,
  manifest: `${BASE_PATH}/manifest.json`,
  icons: {
    icon: { url: `${BASE_PATH}/icons/icon-192.png`, type: "image/png", sizes: "192x192" },
    apple: `${BASE_PATH}/icons/icon-180.png`,
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Game Shelf",
  },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: SITE_NAME,
    description:
      "Bilingual board game rules reference — interactive rules, score trackers, trainers, and AI Q&A.",
    url: SITE_URL,
    images: [{ url: getDefaultOgImage(), width: 512, height: 512, alt: SITE_NAME }],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_NAME,
    description:
      "Bilingual board game rules reference — interactive rules, score trackers, trainers, and AI Q&A.",
    images: [getDefaultOgImage()],
  },
  other: {
    "mobile-web-app-capable": "yes",
  },
};

export function SiteDocument({ children, locale }: { children: ReactNode; locale: "en" | "zh" }) {
  return (
    <html
      lang={locale}
      className={`h-full antialiased ${fredoka.variable} ${nunito.variable} ${notoSansSC.variable}`}
    >
      <body className="min-h-full flex flex-col bg-surface">
        {children}
        <script
          dangerouslySetInnerHTML={{
            __html: `if(!window.__GAME_ENGINE_OFFLINE__&&"serviceWorker"in navigator){window.addEventListener("load",function(){var hadController=!!navigator.serviceWorker.controller;var refreshing=false;navigator.serviceWorker.addEventListener("controllerchange",function(){if(!hadController){hadController=true;return}if(refreshing)return;refreshing=true;location.reload()});navigator.serviceWorker.register("/boardgames/sw.js").then(function(reg){function check(){reg.update()}document.addEventListener("visibilitychange",function(){if(document.visibilityState==="visible")check()});setInterval(check,36e5)}).catch(function(){})})}`,
          }}
        />
      </body>
    </html>
  );
}
