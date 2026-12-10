"use client";

import { useChat } from "@/features/chat/ChatProvider";
import { ChatMessages } from "./ChatMessages";
import { ChatInput } from "./ChatInput";
import { ApiKeyModal } from "./ApiKeyModal";
import { useRef, useState, useEffect } from "react";
import { useTranslations, useLocale } from "next-intl";
import { useModalDialog } from "@/shared/ui/useModalDialog";
import { motion, useReducedMotion } from "motion/react";
import { shelfFade, shelfInstant, shelfPanel } from "@/shared/ui/shelf-motion";

interface Props {
  title?: string;
  isExpanded?: boolean;
  onToggleExpand?: () => void;
}

function IconButton({
  onClick,
  tooltip,
  buttonRef,
  className = "",
  children,
}: {
  onClick: () => void;
  tooltip: string;
  buttonRef?: React.Ref<HTMLButtonElement>;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="relative group/tip">
      <button
        ref={buttonRef}
        type="button"
        onClick={onClick}
        className={`shelf-icon-button border-transparent bg-transparent text-primary ${className}`}
        aria-label={tooltip}
      >
        {children}
      </button>
      <div className="pointer-events-none absolute left-1/2 top-full z-50 mt-1.5 -translate-x-1/2 opacity-0 transition-opacity group-hover/tip:opacity-100 group-focus-within/tip:opacity-100">
        <div className="whitespace-nowrap rounded-lg bg-stone-800 px-2.5 py-1.5 text-[11px] font-medium text-white shadow-lg">
          {tooltip}
          <div className="absolute bottom-full left-1/2 -translate-x-1/2 border-4 border-transparent border-b-stone-800" />
        </div>
      </div>
    </div>
  );
}

function ClearConfirmDialog({
  onConfirm,
  onCancel,
}: {
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const t = useTranslations("chat");
  const cancelRef = useRef<HTMLButtonElement>(null);

  const dialogRef = useModalDialog(cancelRef);

  return (
    <dialog
      ref={dialogRef}
      aria-label={t("clearHistory")}
      onCancel={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onCancel();
      }}
      className="shelf-overlay fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-sm p-6 text-center text-primary-dark backdrop:bg-stone-900/45"
    >
      <div className="mb-4 flex justify-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50">
          <svg
            className="h-6 w-6 text-red-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z"
            />
          </svg>
        </div>
      </div>
      <h4 className="mb-1 text-sm font-semibold text-stone-900">
        {t("clearHistory")}
      </h4>
      <p className="mb-5 text-xs leading-relaxed text-stone-500">
        {t("clearHistoryConfirm")}
      </p>
      <div className="flex gap-2.5">
        <button
          ref={cancelRef}
          onClick={onCancel}
          className="flex-1 cursor-pointer rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm font-medium text-stone-600 hover:bg-stone-50 transition-colors"
        >
          {t("close")}
        </button>
        <button
          onClick={onConfirm}
          className="flex-1 cursor-pointer rounded-xl bg-red-700 px-3 py-2.5 text-sm font-medium text-white shadow-sm shadow-red-200 hover:bg-red-800 transition-colors"
        >
          {t("delete")}
        </button>
      </div>
    </dialog>
  );
}

export function ChatDialog({ title, isExpanded = false, onToggleExpand }: Props) {
  const {
    apiKey,
    apiKeyLoaded,
    clearHistory,
    close,
    scope,
    activeMode,
    toggleMode,
    sendMessage,
    isStreaming,
  } = useChat();
  const t = useTranslations("chat");
  const locale = useLocale();
  const checkedInitialApiKey = useRef(false);
  const [showApiModal, setShowApiModal] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useModalDialog(closeRef);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!apiKeyLoaded || checkedInitialApiKey.current) return;
    checkedInitialApiKey.current = true;
    if (!apiKey) queueMicrotask(() => setShowApiModal(true));
  }, [apiKeyLoaded, apiKey]);

  const hasApiKey = Boolean(apiKey);
  const isGamePage = scope.type === "game";
  const isGameMode = activeMode === "game";
  const gameScope = isGamePage
    ? (scope as Extract<typeof scope, { type: "game" }>)
    : null;
  const gameName = gameScope?.gameName ?? "";
  const isGoTutor = isGameMode && gameScope?.slug === "go";
  const suggestedPrompts =
    isGameMode && gameScope?.suggestedPrompts?.length
      ? gameScope.suggestedPrompts
      : [];

  const headerTitle =
    title ??
    (isGoTutor
      ? t("goTutorTitle")
      : isGameMode && isGamePage
        ? locale === "zh"
          ? `${gameName} 助手`
          : `${gameName} Assistant`
        : t("globalTitle"));

  return (
    <motion.dialog
      ref={dialogRef}
      aria-label={headerTitle}
      onCancel={(event) => {
        event.preventDefault();
        if (isExpanded && onToggleExpand) onToggleExpand();
        else close();
      }}
      onClick={(event) => {
        if (isExpanded || event.target !== event.currentTarget) return;
        const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
        if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) close();
      }}
      initial={reduceMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={reduceMotion ? shelfInstant : { y: shelfPanel, opacity: shelfFade }}
      className={`fixed inset-0 m-0 h-full max-h-none w-full max-w-none overflow-hidden bg-white p-0 text-primary-dark backdrop:bg-stone-900/20 open:flex open:flex-col ${
        isExpanded
          ? ""
          : "sm:inset-auto sm:right-4 sm:bottom-4 sm:h-[min(520px,calc(100dvh-2rem))] sm:max-w-[400px] sm:rounded-dialog sm:border sm:border-border sm:shadow-dialog"
      }`}
    >
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between border-b border-border bg-inset px-3 py-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${isGameMode ? "bg-accent-light" : "bg-primary-light"}`}>
            {isGameMode ? (
              <svg
                className="h-4 w-4 text-accent"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.455 2.456L21.75 6l-1.036.259a3.375 3.375 0 00-2.455 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z"
                />
              </svg>
            ) : (
              <svg
                className="h-4 w-4 text-primary"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 21a9.004 9.004 0 0 0 8.716-6.747M12 21a9.004 9.004 0 0 1-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 0 1 7.843 4.582M12 3a8.997 8.997 0 0 0-7.843 4.582m15.686 0A11.953 11.953 0 0 1 12 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0 1 21 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0 1 12 16.5a17.92 17.92 0 0 1-8.716-2.247m0 0A8.966 8.966 0 0 1 3 12c0-1.97.633-3.794 1.708-5.282"
                />
              </svg>
            )}
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-stone-800 truncate">
              {title ?? headerTitle}
            </h3>
            <p className="text-[11px] text-stone-400">
              {hasApiKey ? "DeepSeek" : t("noApiKey")}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          {isGamePage && (
            <IconButton
              onClick={toggleMode}
              tooltip={t(isGameMode ? "switchToGlobal" : "switchToGame")}
            >
              {isGameMode ? (
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9.004 9.004 0 0 0 8.716-6.747M12 21a9.004 9.004 0 0 1-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 0 1 7.843 4.582M12 3a8.997 8.997 0 0 0-7.843 4.582m15.686 0A11.953 11.953 0 0 1 12 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0 1 21 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0 1 12 16.5a17.92 17.92 0 0 1-8.716-2.247m0 0A8.966 8.966 0 0 1 3 12c0-1.97.633-3.794 1.708-5.282" />
                </svg>
              ) : (
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
                </svg>
              )}
            </IconButton>
          )}
          <IconButton
            onClick={() => setShowApiModal(true)}
            tooltip={t("setApiKey")}
          >
            {hasApiKey ? (
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 5.25a3 3 0 0 1 3 3m3 0a6 6 0 0 1-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1 1 21.75 8.25Z" />
              </svg>
            ) : (
              <svg className="h-4 w-4 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z" />
              </svg>
            )}
          </IconButton>
          <IconButton
            onClick={() => setShowClearConfirm(true)}
            tooltip={t("clearHistory")}
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
            </svg>
          </IconButton>
          {/* Desktop only — mobile chat is already fullscreen */}
          {onToggleExpand && (
            <div className="hidden sm:block">
              <IconButton
                onClick={onToggleExpand}
                tooltip={t(isExpanded ? "exitFullscreen" : "expandFullscreen")}
              >
                {isExpanded ? (
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 9V4.5M9 9H4.5M9 9 3.75 3.75M9 15v4.5M9 15H4.5M9 15l-5.25 5.25M15 9h4.5M15 9V4.5M15 9l5.25-5.25M15 15h4.5M15 15v4.5m0-4.5 5.25 5.25" />
                  </svg>
                ) : (
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9 15M20.25 3.75h-4.5m4.5 0v4.5m0-4.5L15 9m5.25 11.25h-4.5m4.5 0v-4.5m0 4.5L15 15" />
                  </svg>
                )}
              </IconButton>
            </div>
          )}
          <IconButton
            buttonRef={closeRef}
            onClick={close}
            tooltip={t("close")}
            className="ml-1"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </IconButton>
        </div>
      </div>

      {/* Messages */}
      <ChatMessages />

      {suggestedPrompts.length > 0 && hasApiKey && (
        <div className="shrink-0 border-t border-stone-100 bg-stone-50/60 px-3 py-2">
          {isGoTutor && (
            <p className="mb-1.5 px-0.5 text-[10px] font-semibold uppercase tracking-wide text-stone-400">
              {t("goTutorHint")}
            </p>
          )}
          <div className="flex flex-wrap gap-1.5">
            {suggestedPrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={isStreaming}
                onClick={() => void sendMessage(prompt)}
                className="cursor-pointer rounded-full border border-border bg-white px-2.5 py-1 text-[11px] font-medium text-primary-dark transition-colors hover:border-accent/40 hover:bg-accent/5 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input */}
      <ChatInput
        placeholder={isGoTutor ? t("goTutorPlaceholder") : undefined}
      />

      {/* API Key Modal */}
      {showApiModal && (
        <ApiKeyModal onClose={() => setShowApiModal(false)} />
      )}

      {/* Clear history confirmation */}
      {showClearConfirm && (
        <ClearConfirmDialog
          onConfirm={() => {
            clearHistory();
            setShowClearConfirm(false);
          }}
          onCancel={() => setShowClearConfirm(false)}
        />
      )}
    </motion.dialog>
  );
}
