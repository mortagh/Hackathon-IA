"use client";

// Hook de chat consommé par l'UI. Contrat figé (ne pas modifier la signature).
// Gère l'état des messages, le streaming token-par-token, l'annulation et les erreurs.

import { useCallback, useRef, useState } from "react";
import type { ChatMessage, Message } from "@/lib/types";

// Re-export pour l'UI : les composants importent ces types depuis "@/lib/useChat".
export type { Message, Role } from "@/lib/types";

export interface UseChat {
  messages: Message[];
  isStreaming: boolean;
  error: string | null;
  sendMessage: (text: string) => Promise<void>;
  stop: () => void;
  clear: () => void;
}

/** Génère un id local unique pour un message. */
function makeId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function useChat(): UseChat {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isStreaming, setIsStreaming] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  /** Met à jour le contenu du message assistant en cours (immutable). */
  const updateAssistant = useCallback(
    (id: string, updater: (m: Message) => Message): void => {
      setMessages((prev) =>
        prev.map((m) => (m.id === id ? updater(m) : m)),
      );
    },
    [],
  );

  const stop = useCallback((): void => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
  }, []);

  const clear = useCallback((): void => {
    abortRef.current?.abort();
    abortRef.current = null;
    setMessages([]);
    setError(null);
    setIsStreaming(false);
  }, []);

  const sendMessage = useCallback(
    async (text: string): Promise<void> => {
      const trimmed = text.trim();
      if (!trimmed || isStreaming) return;

      setError(null);

      const userMessage: Message = {
        id: makeId(),
        role: "user",
        content: trimmed,
      };
      const assistantId = makeId();
      const assistantMessage: Message = {
        id: assistantId,
        role: "assistant",
        content: "",
      };

      // Historique réseau : on inclut le nouveau message user, pas le placeholder vide.
      const history: ChatMessage[] = [...messages, userMessage].map((m) => ({
        role: m.role,
        content: m.content,
      }));

      setMessages((prev) => [...prev, userMessage, assistantMessage]);
      setIsStreaming(true);

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: history }),
          signal: controller.signal,
        });

        if (!res.ok || !res.body) {
          const detail = await res.text().catch(() => "");
          throw new Error(
            detail || `Le serveur a répondu ${res.status}.`,
          );
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          const chunk = decoder.decode(value, { stream: true });
          if (chunk) {
            updateAssistant(assistantId, (m) => ({
              ...m,
              content: m.content + chunk,
            }));
          }
        }
      } catch (err) {
        // Annulation volontaire (stop/clear) : on n'affiche pas d'erreur.
        if (controller.signal.aborted) {
          return;
        }
        const msg =
          err instanceof Error ? err.message : "Erreur réseau inconnue.";
        setError(msg);
        updateAssistant(assistantId, (m) => ({
          ...m,
          error: true,
          content:
            m.content.length > 0
              ? m.content
              : "Désolé, une erreur est survenue lors de la génération.",
        }));
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
        setIsStreaming(false);
      }
    },
    [messages, isStreaming, updateAssistant],
  );

  return { messages, isStreaming, error, sendMessage, stop, clear };
}
