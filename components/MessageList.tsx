"use client";

import { useEffect, useRef, useCallback } from "react";
import type { Message } from "@/lib/useChat";
import MessageBubble from "./MessageBubble";

const SUGGESTIONS = [
  "Analyse la performance du portefeuille actions tech sur Q3 2024",
  "Quels sont les risques liés à une exposition aux marchés émergents ?",
  "Explique le ratio P/E et son interprétation pour l'évaluation d'une action",
  "Quelle est la différence entre obligations investment grade et high yield ?",
  "Comment construire une stratégie de couverture contre l'inflation ?",
];

interface MessageListProps {
  messages: Message[];
  isStreaming: boolean;
  onSuggestion: (text: string) => void;
}

export default function MessageList({
  messages,
  isStreaming,
  onSuggestion,
}: MessageListProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  /** Retourne true si l'utilisateur est proche du bas (seuil 120px) */
  const isNearBottom = useCallback(() => {
    const el = containerRef.current;
    if (!el) return true;
    return el.scrollHeight - el.scrollTop - el.clientHeight < 120;
  }, []);

  /** Scroll vers le bas si l'utilisateur est déjà proche du bas */
  const scrollToBottomIfNeeded = useCallback(() => {
    if (isNearBottom()) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }, [isNearBottom]);

  /* Quand un nouveau message arrive ou que le streaming progresse */
  useEffect(() => {
    scrollToBottomIfNeeded();
  }, [messages, isStreaming, scrollToBottomIfNeeded]);

  /* Filtrer les messages système */
  const visibleMessages = messages.filter((m) => m.role !== "system");

  /* État vide */
  if (visibleMessages.length === 0) {
    return (
      <div
        ref={containerRef}
        className="flex-1 overflow-y-auto px-4 py-6"
        aria-label="Historique de la conversation"
      >
        <div className="flex flex-col items-center justify-center min-h-full py-12 gap-8">
          {/* Illustration / logo */}
          <div className="flex flex-col items-center gap-3 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-accent/10 dark:bg-accent/20">
              <svg
                className="h-8 w-8 text-accent"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.5}
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3.75 3v11.25A2.25 2.25 0 006 16.5h2.25M3.75 3h-1.5m1.5 0h16.5m0 0h1.5m-1.5 0v11.25A2.25 2.25 0 0118 16.5h-2.25m-7.5 0h7.5m-7.5 0l-1 3m8.5-3l1 3m0 0l.5 1.5m-.5-1.5h-9.5m0 0l-.5 1.5M9 11.25v1.5M12 9v3.75m3-6.75v6.75"
                />
              </svg>
            </div>
            <h2 className="text-lg font-semibold text-slate-800 dark:text-zinc-100">
              TechCorp Financial Assistant
            </h2>
            <p className="text-sm text-slate-500 dark:text-zinc-400 max-w-sm">
              Posez vos questions finance, marchés, stratégie d&apos;investissement
              ou analyse de portefeuille.
            </p>
          </div>

          {/* Suggestions */}
          <div className="w-full max-w-lg flex flex-col gap-2">
            <p className="text-xs font-medium text-slate-400 dark:text-zinc-500 uppercase tracking-wide mb-1 text-center">
              Suggestions
            </p>
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => onSuggestion(s)}
                className={[
                  "group w-full text-left rounded-xl px-4 py-3 text-sm",
                  "bg-white dark:bg-zinc-800/80",
                  "border border-slate-200 dark:border-zinc-700",
                  "text-slate-700 dark:text-zinc-300",
                  "hover:border-accent/50 hover:bg-accent/5 dark:hover:bg-accent/10",
                  "hover:text-slate-900 dark:hover:text-zinc-100",
                  "transition-all duration-150 shadow-sm hover:shadow",
                  "focus:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                ].join(" ")}
              >
                <span className="flex items-center gap-2">
                  <svg
                    className="h-3.5 w-3.5 text-accent/70 flex-shrink-0 group-hover:text-accent transition-colors"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M8.25 4.5l7.5 7.5-7.5 7.5"
                    />
                  </svg>
                  {s}
                </span>
              </button>
            ))}
          </div>
        </div>
        <div ref={bottomRef} />
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="flex-1 overflow-y-auto px-4 py-6"
      aria-label="Historique de la conversation"
      aria-live="polite"
      aria-atomic="false"
    >
      <div className="mx-auto w-full max-w-3xl flex flex-col gap-4">
        {visibleMessages.map((msg, idx) => {
          const isLastAssistant =
            msg.role === "assistant" && idx === visibleMessages.length - 1;
          return (
            <MessageBubble
              key={msg.id}
              message={msg}
              isStreaming={isLastAssistant && isStreaming}
            />
          );
        })}
      </div>
      <div ref={bottomRef} className="h-4" aria-hidden="true" />
    </div>
  );
}
