"use client";

import { useEffect, useState, useCallback } from "react";
import StatusBadge from "./StatusBadge";

interface HeaderProps {
  onClear: () => void;
}

export default function Header({ onClear }: HeaderProps) {
  const [isDark, setIsDark] = useState(true);

  /* Synchronise l'état local avec la classe `dark` sur <html> */
  useEffect(() => {
    const root = document.documentElement;
    setIsDark(root.classList.contains("dark"));
  }, []);

  const toggleTheme = useCallback(() => {
    const root = document.documentElement;
    const nowDark = root.classList.toggle("dark");
    setIsDark(nowDark);
  }, []);

  return (
    <header className="flex-shrink-0 border-b border-slate-200 dark:border-zinc-800 bg-white/90 dark:bg-zinc-900/95 backdrop-blur-sm">
      <div className="mx-auto w-full max-w-3xl flex items-center gap-3 px-4 py-3">
        {/* Logo + titre */}
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          {/* Icône TechCorp */}
          <div
            className="flex-shrink-0 flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-white font-bold text-sm select-none"
            aria-hidden="true"
          >
            TC
          </div>

          <div className="min-w-0">
            <h1 className="text-sm font-semibold text-slate-900 dark:text-zinc-100 truncate leading-tight">
              TechCorp Financial Assistant
            </h1>
            <div className="flex items-center gap-2 mt-0.5">
              <StatusBadge />
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1.5 flex-shrink-0">
          {/* Bouton Nouvelle conversation */}
          <button
            type="button"
            onClick={onClear}
            aria-label="Nouvelle conversation"
            title="Nouvelle conversation"
            className={[
              "flex items-center gap-1.5 rounded-lg px-2.5 py-1.5",
              "text-xs font-medium",
              "text-slate-600 dark:text-zinc-400",
              "hover:bg-slate-100 dark:hover:bg-zinc-800",
              "hover:text-slate-900 dark:hover:text-zinc-100",
              "border border-transparent hover:border-slate-200 dark:hover:border-zinc-700",
              "transition-all duration-150",
              "focus:outline-none focus-visible:ring-2 focus-visible:ring-accent",
            ].join(" ")}
          >
            <svg
              className="h-3.5 w-3.5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 4.5v15m7.5-7.5h-15"
              />
            </svg>
            <span className="hidden sm:inline">Nouveau</span>
          </button>

          {/* Toggle thème */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? "Passer en mode clair" : "Passer en mode sombre"}
            title={isDark ? "Mode clair" : "Mode sombre"}
            className={[
              "flex items-center justify-center h-8 w-8 rounded-lg",
              "text-slate-500 dark:text-zinc-400",
              "hover:bg-slate-100 dark:hover:bg-zinc-800",
              "hover:text-slate-900 dark:hover:text-zinc-100",
              "transition-all duration-150",
              "focus:outline-none focus-visible:ring-2 focus-visible:ring-accent",
            ].join(" ")}
          >
            {isDark ? (
              /* Icône soleil (passer en clair) */
              <svg
                className="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.75}
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z"
                />
              </svg>
            ) : (
              /* Icône lune (passer en sombre) */
              <svg
                className="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.75}
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z"
                />
              </svg>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
