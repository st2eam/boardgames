"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { getChatOpen, subscribeChatOpen } from "@/lib/floating-ui";

export function BackToTop() {
  const t = useTranslations("common");
  const [visible, setVisible] = useState(false);
  const [chatOpen, setChatOpenState] = useState(getChatOpen);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 400);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    return subscribeChatOpen(setChatOpenState);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0 });
  };

  const show = visible && !chatOpen;

  return (
    <button
      onClick={scrollToTop}
      className={`shelf-icon-button fixed right-4 bottom-20 z-30 shadow-card transition-opacity duration-150 ease-shelf motion-reduce:transition-none ${
        show
          ? "opacity-100"
          : "invisible opacity-0 pointer-events-none"
      }`}
      aria-label={t("backToTop")}
      tabIndex={show ? 0 : -1}
    >
      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
        <path strokeLinecap="round" strokeLinejoin="round" d="m18 15-6-6-6 6" />
      </svg>
    </button>
  );
}
