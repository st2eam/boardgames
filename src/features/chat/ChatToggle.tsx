"use client";

import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import type { ChatScope } from "@/lib/chat/types";
import { setChatOpen } from "@/lib/floating-ui";

const LazyChatIsland = dynamic(
  () => import("./ChatIsland").then((m) => ({ default: m.ChatIsland })),
  { ssr: false }
);

interface Props {
  scope: ChatScope;
  locale: string;
}

export function ChatToggle({ scope, locale }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const t = useTranslations("chat");

  const closeChat = () => {
    setIsExpanded(false);
    setIsOpen(false);
  };

  useEffect(() => {
    setChatOpen(isOpen);
    if (isOpen) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = prev;
        setChatOpen(false);
      };
    }
    return () => setChatOpen(false);
  }, [isOpen]);

  return (
    <>
      {isOpen && (
        <LazyChatIsland
          scope={scope}
          locale={locale}
          onClose={closeChat}
          isExpanded={isExpanded}
          onToggleExpand={() => setIsExpanded((v) => !v)}
        />
      )}

      <button
        onClick={() => {
          if (isOpen) closeChat();
          else setIsOpen(true);
        }}
        className="fixed right-4 bottom-4 z-40 flex size-14 cursor-pointer items-center justify-center rounded-2xl bg-primary text-white shadow-dialog transition-colors hover:bg-primary-dark"
        aria-label={t("open")}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
      >
        <svg className="size-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M20 11.5a3.5 3.5 0 0 1-3.5 3.5H9l-5 4V7.5A3.5 3.5 0 0 1 7.5 4h9A3.5 3.5 0 0 1 20 7.5zM8 9.5h.01m4 0h.01m4 0h.01" />
        </svg>
      </button>
    </>
  );
}
