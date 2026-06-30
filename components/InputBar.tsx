"use client";

import {
  useRef,
  useState,
  useEffect,
  useCallback,
  type KeyboardEvent,
  type ChangeEvent,
} from "react";

interface InputBarProps {
  onSend: (text: string) => Promise<void>;
  onStop: () => void;
  isStreaming: boolean;
  disabled?: boolean;
}

export default function InputBar({
  onSend,
  onStop,
  isStreaming,
  disabled = false,
}: InputBarProps) {
  const [value, setValue] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  /** Ajuste la hauteur du textarea au contenu (min 1 ligne, max ~6 lignes) */
  const autoResize = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 160) + "px";
  }, []);

  useEffect(() => {
    autoResize();
  }, [value, autoResize]);

  const canSend = value.trim().length > 0 && !isStreaming && !disabled;

  const handleSend = useCallback(async () => {
    const text = value.trim();
    if (!text || isStreaming) return;
    setValue("");
    /* Reset hauteur */
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
    await onSend(text);
    /* Remettre le focus après l'envoi */
    textareaRef.current?.focus();
  }, [value, isStreaming, onSend]);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        if (canSend) handleSend();
      }
    },
    [canSend, handleSend]
  );

  const handleChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    setValue(e.target.value);
  };

  return (
    <div className="border-t border-slate-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-900/90 backdrop-blur-sm px-4 py-3">
      <div className="mx-auto w-full max-w-3xl">
        <div
          className={[
            "flex items-end gap-2 rounded-2xl border px-3 py-2",
            "bg-white dark:bg-zinc-800",
            isStreaming || disabled
              ? "border-slate-200 dark:border-zinc-700"
              : "border-slate-300 dark:border-zinc-600 focus-within:border-accent dark:focus-within:border-accent",
            "transition-colors duration-150 shadow-sm",
          ].join(" ")}
        >
          {/* Textarea */}
          <textarea
            ref={textareaRef}
            value={value}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            rows={1}
            placeholder={
              isStreaming
                ? "L'assistant génère une réponse…"
                : "Posez votre question financière…"
            }
            disabled={disabled}
            aria-label="Message à envoyer"
            className={[
              "flex-1 resize-none bg-transparent text-sm leading-relaxed",
              "text-slate-900 dark:text-zinc-100",
              "placeholder:text-slate-400 dark:placeholder:text-zinc-500",
              "focus:outline-none",
              "max-h-40 overflow-y-auto",
              disabled ? "opacity-50 cursor-not-allowed" : "",
            ].join(" ")}
          />

          {/* Bouton Stop (pendant streaming) */}
          {isStreaming ? (
            <button
              type="button"
              onClick={onStop}
              aria-label="Arrêter la génération"
              className={[
                "flex-shrink-0 flex items-center justify-center",
                "h-8 w-8 rounded-xl",
                "bg-red-500 hover:bg-red-600 active:bg-red-700",
                "text-white transition-colors duration-150",
                "focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400",
              ].join(" ")}
            >
              <svg
                className="h-3.5 w-3.5"
                fill="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <rect x="4" y="4" width="16" height="16" rx="2" />
              </svg>
            </button>
          ) : (
            /* Bouton Envoyer */
            <button
              type="button"
              onClick={handleSend}
              disabled={!canSend}
              aria-label="Envoyer le message"
              className={[
                "flex-shrink-0 flex items-center justify-center",
                "h-8 w-8 rounded-xl",
                canSend
                  ? "bg-accent hover:bg-accent-fg active:scale-95 text-white"
                  : "bg-slate-100 dark:bg-zinc-700 text-slate-300 dark:text-zinc-500 cursor-not-allowed",
                "transition-all duration-150",
                "focus:outline-none focus-visible:ring-2 focus-visible:ring-accent",
              ].join(" ")}
            >
              <svg
                className="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5"
                />
              </svg>
            </button>
          )}
        </div>

        {/* Indice raccourcis clavier */}
        <p className="mt-1.5 text-center text-xs text-slate-400 dark:text-zinc-600 select-none">
          <kbd className="font-mono">Entrée</kbd> pour envoyer ·{" "}
          <kbd className="font-mono">Maj+Entrée</kbd> pour sauter une ligne
        </p>
      </div>
    </div>
  );
}
