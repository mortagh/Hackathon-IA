// Client Ollama + utilitaires de streaming, partagés par les routes API.
// Côté SERVEUR uniquement (lit process.env, ouvre des sockets). Ne pas importer
// depuis un composant client.

import type {
  ChatMessage,
  OllamaChatChunk,
  OllamaTagsResponse,
} from "@/lib/types";

/** Config dérivée de l'environnement. */
export interface OllamaConfig {
  url: string;
  model: string;
  mock: boolean;
}

/** Lit la config Ollama depuis process.env, avec valeurs par défaut sûres. */
export function getOllamaConfig(): OllamaConfig {
  return {
    url: (process.env.OLLAMA_URL ?? "http://localhost:11434").replace(/\/+$/, ""),
    model: process.env.MODEL_NAME ?? "phi3.5-financial",
    mock: process.env.MOCK_MODE === "true",
  };
}

/** Erreur typée signalant qu'Ollama est injoignable (→ bascule mock). */
export class OllamaUnreachableError extends Error {
  constructor(message: string, public readonly cause?: unknown) {
    super(message);
    this.name = "OllamaUnreachableError";
  }
}

/** Vrai si l'erreur correspond à un serveur down (refus de connexion, DNS, timeout). */
export function isConnectionError(err: unknown): boolean {
  if (err instanceof OllamaUnreachableError) return true;
  if (err instanceof DOMException && err.name === "TimeoutError") return true;
  const code = (err as { cause?: { code?: string } } | undefined)?.cause?.code;
  if (
    code === "ECONNREFUSED" ||
    code === "ENOTFOUND" ||
    code === "ETIMEDOUT" ||
    code === "ECONNRESET" ||
    code === "UND_ERR_CONNECT_TIMEOUT"
  ) {
    return true;
  }
  // fetch() renvoie un TypeError générique quand la connexion échoue.
  return err instanceof TypeError;
}

/**
 * Ouvre le stream Ollama `POST /api/chat` et renvoie un flux de tokens texte.
 * Lève {@link OllamaUnreachableError} si la connexion échoue (à attraper pour
 * basculer en mode mock). `signal` permet d'annuler la génération.
 */
export async function* streamOllamaChat(
  config: OllamaConfig,
  messages: ChatMessage[],
  signal?: AbortSignal,
): AsyncGenerator<string, void, unknown> {
  let res: Response;
  try {
    res = await fetch(`${config.url}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: config.model,
        messages,
        stream: true,
        options: { temperature: 0.7, num_predict: 512 },
      }),
      signal,
    });
  } catch (err) {
    // Une annulation client n'est pas une indisponibilité serveur : on la propage.
    if (signal?.aborted) throw err;
    throw new OllamaUnreachableError(
      `Ollama injoignable sur ${config.url}`,
      err,
    );
  }

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    if (res.status === 404) {
      throw new Error(
        `Modèle "${config.model}" introuvable sur Ollama (404). ${detail}`.trim(),
      );
    }
    throw new Error(`Ollama a répondu ${res.status}. ${detail}`.trim());
  }

  if (!res.body) {
    throw new OllamaUnreachableError("Réponse Ollama sans corps (body null).");
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        const token = extractToken(trimmed);
        if (token.content) yield token.content;
        if (token.done) return;
      }
    }

    // Flush d'une éventuelle ligne résiduelle sans \n final.
    const tail = buffer.trim();
    if (tail) {
      const token = extractToken(tail);
      if (token.content) yield token.content;
    }
  } finally {
    // Libère la connexion même en cas d'abort / erreur en aval.
    await reader.cancel().catch(() => undefined);
  }
}

/** Parse une ligne NDJSON Ollama de façon défensive. */
function extractToken(line: string): { content: string; done: boolean } {
  try {
    const json = JSON.parse(line) as OllamaChatChunk;
    return { content: json.message?.content ?? "", done: json.done === true };
  } catch {
    // Ligne JSON corrompue/partielle : on l'ignore plutôt que de planter le stream.
    return { content: "", done: false };
  }
}

/**
 * Ping `GET /api/tags` avec timeout court. Renvoie la liste des modèles si up,
 * lève une erreur (connexion/timeout) sinon.
 */
export async function listOllamaModels(
  config: OllamaConfig,
  timeoutMs = 2000,
): Promise<string[]> {
  const res = await fetch(`${config.url}/api/tags`, {
    method: "GET",
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) {
    throw new OllamaUnreachableError(`/api/tags a répondu ${res.status}`);
  }
  const data = (await res.json()) as OllamaTagsResponse;
  return Array.isArray(data.models) ? data.models.map((m) => m.name) : [];
}

// --- Mode mock --------------------------------------------------------------

const MOCK_REPLIES: string[] = [
  "D'un point de vue **financier**, voici comment je l'analyserais. Le ROE (Return on Equity) mesure la rentabilité des capitaux propres : un ROE de 15 % signifie que l'entreprise génère 15 centimes de bénéfice net pour chaque euro de fonds propres investis. C'est un indicateur clé pour comparer la performance entre sociétés d'un même secteur.",
  "Bonne question d'un point de vue **business**. Pour évaluer la santé financière d'une entreprise, je regarderais d'abord trois axes : la rentabilité (marge nette, ROE), la liquidité (current ratio, trésorerie) et la solvabilité (ratio d'endettement). Une croissance du chiffre d'affaires sans amélioration de la marge est souvent un signal d'alerte.",
  "Voici une analyse synthétique. Un cash-flow opérationnel positif et croissant est généralement plus rassurant qu'un bénéfice comptable élevé, car il reflète la capacité réelle de l'entreprise à générer du cash. Méfiez-vous des résultats dopés par des éléments exceptionnels ou des reprises de provisions.",
  "En tant qu'assistant **finance**, je recommanderais de diversifier l'analyse. Le ratio cours/bénéfice (PER) seul peut être trompeur : un PER élevé peut traduire de fortes attentes de croissance, ou une survalorisation. Croisez-le toujours avec le PEG, le secteur et la dynamique de marge.",
];

/** Choisit une réponse mock crédible, orientée finance/business. */
function pickMockReply(messages: ChatMessage[]): string {
  const lastUser = [...messages].reverse().find((m) => m.role === "user");
  const seed = (lastUser?.content.length ?? 0) % MOCK_REPLIES.length;
  const intro = lastUser
    ? `*(mode démonstration — Ollama indisponible)*\n\n`
    : "";
  return intro + MOCK_REPLIES[seed];
}

/**
 * Génère une réponse mock streamée mot par mot (~40 ms entre chaque mot),
 * pour garantir une démo fonctionnelle même sans serveur Ollama.
 */
export async function* streamMockChat(
  messages: ChatMessage[],
  signal?: AbortSignal,
  delayMs = 40,
): AsyncGenerator<string, void, unknown> {
  const reply = pickMockReply(messages);
  // On découpe en gardant les espaces pour reconstituer le texte exactement.
  const tokens = reply.match(/\S+\s*/g) ?? [reply];

  for (const tok of tokens) {
    if (signal?.aborted) return;
    await delay(delayMs, signal);
    if (signal?.aborted) return;
    yield tok;
  }
}

/** Promesse de délai annulable via AbortSignal. */
function delay(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = (): void => {
      clearTimeout(timer);
      resolve();
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}
