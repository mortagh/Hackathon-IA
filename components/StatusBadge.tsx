"use client";

import { useEffect, useState } from "react";

type ServerStatus = "up" | "down" | "mock" | "loading";

interface HealthResponse {
  status: "up" | "down" | "mock";
  models: string[];
}

const STATUS_CONFIG: Record<
  ServerStatus,
  { label: string; dot: string; text: string }
> = {
  up: {
    label: "Serveur actif",
    dot: "bg-emerald-500",
    text: "text-emerald-600 dark:text-emerald-400",
  },
  down: {
    label: "Serveur hors ligne",
    dot: "bg-red-500",
    text: "text-red-600 dark:text-red-400",
  },
  mock: {
    label: "Mode démo",
    dot: "bg-amber-400",
    text: "text-amber-600 dark:text-amber-400",
  },
  loading: {
    label: "Connexion…",
    dot: "bg-slate-400 dark:bg-zinc-500 animate-pulse",
    text: "text-slate-500 dark:text-zinc-400",
  },
};

export default function StatusBadge() {
  const [status, setStatus] = useState<ServerStatus>("loading");
  const [models, setModels] = useState<string[]>([]);

  const fetchHealth = async () => {
    try {
      const res = await fetch("/api/health", { cache: "no-store" });
      if (!res.ok) throw new Error("non-ok");
      const data: HealthResponse = await res.json();
      setStatus(data.status);
      setModels(data.models ?? []);
    } catch {
      setStatus("down");
      setModels([]);
    }
  };

  useEffect(() => {
    fetchHealth();
    const interval = setInterval(fetchHealth, 10_000);
    return () => clearInterval(interval);
  }, []);

  const config = STATUS_CONFIG[status];
  const modelLabel = models[0] ?? null;

  return (
    <div
      className="flex items-center gap-1.5"
      title={
        modelLabel ? `Modèle : ${modelLabel}` : config.label
      }
    >
      {/* Pastille */}
      <span
        className={`inline-block h-2 w-2 rounded-full flex-shrink-0 ${config.dot}`}
        aria-hidden="true"
      />

      {/* Label */}
      <span className={`text-xs font-medium ${config.text}`}>
        {config.label}
      </span>

      {/* Modèle actif (si up ou mock) */}
      {modelLabel && (status === "up" || status === "mock") && (
        <span className="hidden sm:inline-flex items-center rounded px-1.5 py-0.5 text-xs bg-slate-200 dark:bg-zinc-700 text-slate-600 dark:text-zinc-300 font-mono leading-none">
          {modelLabel}
        </span>
      )}
    </div>
  );
}
