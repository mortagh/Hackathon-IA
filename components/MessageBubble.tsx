"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Message } from "@/lib/useChat";

interface MessageBubbleProps {
  message: Message;
  isStreaming?: boolean;
}

/** 3 points animés affichés pendant que l'assistant génère */
function TypingIndicator() {
  return (
    <span className="inline-flex items-end gap-0.5 h-4" aria-label="L'assistant est en train d'écrire">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="animate-typing-dot inline-block h-2 w-2 rounded-full bg-slate-400 dark:bg-zinc-500"
          style={{ animationDelay: `${i * 0.2}s` }}
        />
      ))}
    </span>
  );
}

export default function MessageBubble({ message, isStreaming = false }: MessageBubbleProps) {
  const isUser = message.role === "user";
  const isAssistant = message.role === "assistant";
  const isEmpty = message.content.trim() === "";
  const showTyping = isAssistant && isEmpty && isStreaming;

  if (message.role === "system") return null;

  return (
    <div
      className={`flex w-full ${isUser ? "justify-end" : "justify-start"}`}
    >
      {/* Avatar assistant */}
      {isAssistant && (
        <div className="mr-2.5 mt-1 flex-shrink-0">
          <div
            className="flex h-8 w-8 items-center justify-center rounded-full bg-accent text-white text-xs font-bold select-none"
            aria-hidden="true"
          >
            TC
          </div>
        </div>
      )}

      {/* Bulle */}
      <div
        className={[
          "relative max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm",
          isUser
            ? "rounded-br-sm bg-accent text-white"
            : message.error
            ? "rounded-bl-sm bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300"
            : "rounded-bl-sm bg-white dark:bg-zinc-800 text-slate-800 dark:text-zinc-100 border border-slate-200 dark:border-zinc-700",
        ].join(" ")}
        role={message.error ? "alert" : undefined}
      >
        {/* Icône erreur */}
        {message.error && (
          <div className="flex items-center gap-1.5 mb-1.5 font-medium text-red-600 dark:text-red-400 text-xs">
            <svg
              className="h-3.5 w-3.5 flex-shrink-0"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
              />
            </svg>
            Erreur
          </div>
        )}

        {/* Contenu */}
        {showTyping ? (
          <TypingIndicator />
        ) : isUser ? (
          /* Messages utilisateur : texte brut avec saut de ligne préservé */
          <p className="whitespace-pre-wrap break-words">{message.content}</p>
        ) : (
          /* Messages assistant : rendu Markdown complet */
          <div
            className={[
              "prose prose-sm max-w-none break-words",
              "prose-p:my-1 prose-headings:mt-3 prose-headings:mb-1",
              "prose-code:before:content-none prose-code:after:content-none",
              "prose-code:bg-slate-100 dark:prose-code:bg-zinc-700 prose-code:px-1 prose-code:py-0.5 prose-code:rounded prose-code:text-xs",
              "prose-pre:bg-slate-900 dark:prose-pre:bg-zinc-900 prose-pre:text-slate-100 dark:prose-pre:text-zinc-100",
              "prose-table:text-xs prose-th:py-1 prose-td:py-1",
              "dark:prose-invert",
              message.error ? "prose-p:text-red-700 dark:prose-p:text-red-300" : "",
            ]
              .filter(Boolean)
              .join(" ")}
          >
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {message.content}
            </ReactMarkdown>
          </div>
        )}
      </div>

      {/* Avatar utilisateur */}
      {isUser && (
        <div className="ml-2.5 mt-1 flex-shrink-0">
          <div
            className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-300 dark:bg-zinc-600 text-slate-700 dark:text-zinc-200 text-xs font-bold select-none"
            aria-hidden="true"
          >
            Moi
          </div>
        </div>
      )}
    </div>
  );
}
