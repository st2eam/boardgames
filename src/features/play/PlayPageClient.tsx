"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { PlayShell } from "@/game-engine/ui";
import { loadApiKey } from "@/lib/chat/api-key-storage";
import { ChatProvider, useChat } from "@/features/chat/ChatProvider";
import { ApiKeyModal } from "@/features/chat/ApiKeyModal";
import { getPlayModule } from "./registry";

interface Props {
  locale: string;
  slug: string;
  gameName: string;
  pluginId: string;
  /** From play.json default when URL omits ?edition= */
  defaultEdition?: string;
  /** If omitted, the plugin accepts its own supported editions. */
  editionIds?: string[];
}

function ModelSettings({ onClose }: { onClose: () => void }) {
  const { apiKeyLoaded } = useChat();
  return apiKeyLoaded ? <ApiKeyModal onClose={onClose} /> : null;
}

export function PlayPageClient({
  locale,
  slug,
  gameName,
  pluginId,
  defaultEdition = "full",
  editionIds = [],
}: Props) {
  const search = useSearchParams();
  const room = search.get("room");
  const editionParam = search.get("edition");
  const { playModule, createModelSeat } = getPlayModule(pluginId);
  const chooseComputerMode = !room && playModule.lobby?.chooseComputerMode;
  const [editingKey, setEditingKey] = useState(false);
  // The content can restrict editions. Otherwise the plugin validates the URL value.
  const allowed = (id: string) => !editionIds.length || editionIds.includes(id);
  const fallback = allowed(defaultEdition) ? defaultEdition : editionIds[0];
  const edition = editionParam && allowed(editionParam) ? editionParam : fallback;

  // Lock document scroll on play — overflow only inside seat/log containers.
  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const prevHtml = html.style.overflow;
    const prevBody = body.style.overflow;
    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    return () => {
      html.style.overflow = prevHtml;
      body.style.overflow = prevBody;
    };
  }, []);

  return (
    <div className="h-full min-h-0 overflow-hidden">
      <PlayShell
        locale={locale}
        gameName={gameName}
        playModule={playModule}
        edition={edition}
        key={room ?? "host"}
        roomIdFromUrl={room}
        lanInvite={search.get("network") === "lan"}
        loadApiKey={loadApiKey}
        modelSettings={chooseComputerMode ? {
          editing: editingKey,
          open: () => setEditingKey(true),
        } : undefined}
        createModelSeat={
          createModelSeat ? (id, apiKey) => createModelSeat(id, apiKey, locale, slug) : undefined
        }
      />
      {chooseComputerMode && editingKey && (
        <ChatProvider locale={locale} scope={{ type: "game", slug, gameName }}>
          <ModelSettings onClose={() => setEditingKey(false)} />
        </ChatProvider>
      )}
    </div>
  );
}
