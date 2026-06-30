"use client";

import { useCallback } from "react";
import { useChat } from "@/lib/useChat";
import Header from "./Header";
import MessageList from "./MessageList";
import InputBar from "./InputBar";

export default function ChatWindow() {
  const { messages, isStreaming, sendMessage, stop, clear } = useChat();

  const handleSuggestion = useCallback(
    async (text: string) => {
      await sendMessage(text);
    },
    [sendMessage]
  );

  return (
    /*
     * Conteneur plein écran en colonne :
     *  - Header fixe en haut
     *  - MessageList scrollable au milieu (flex-1)
     *  - InputBar fixe en bas
     */
    <div className="flex h-full flex-col bg-slate-100 dark:bg-zinc-950">
      <Header onClear={clear} />

      {/*
       * Zone de contenu centrée sur desktop.
       * On laisse MessageList et InputBar s'étirer horizontalement
       * mais leur contenu interne est limité à max-w-3xl.
       */}
      <MessageList
        messages={messages}
        isStreaming={isStreaming}
        onSuggestion={handleSuggestion}
      />

      <InputBar
        onSend={sendMessage}
        onStop={stop}
        isStreaming={isStreaming}
      />
    </div>
  );
}
