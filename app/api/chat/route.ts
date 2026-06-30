// Proxy de streaming Browser -> Ollama.
// Reçoit { messages } du navigateur, appelle Ollama POST /api/chat en NDJSON et
// re-streame le texte brut chunké. Bascule en mock si MOCK_MODE=true ou Ollama down.

import type { ChatMessage, ChatRequest, Role } from "@/lib/types";
import {
  getOllamaConfig,
  isConnectionError,
  streamMockChat,
  streamOllamaChat,
} from "@/lib/ollama";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const VALID_ROLES: ReadonlySet<Role> = new Set<Role>([
  "user",
  "assistant",
  "system",
]);

/** Valide et nettoie les messages reçus du navigateur. */
function parseMessages(body: unknown): ChatMessage[] {
  if (typeof body !== "object" || body === null || !("messages" in body)) {
    throw new Error("Corps invalide : champ 'messages' manquant.");
  }
  const raw = (body as ChatRequest).messages;
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new Error("Corps invalide : 'messages' doit être un tableau non vide.");
  }
  return raw.map((m, i) => {
    if (
      typeof m !== "object" ||
      m === null ||
      typeof (m as ChatMessage).content !== "string" ||
      !VALID_ROLES.has((m as ChatMessage).role)
    ) {
      throw new Error(`Message #${i} invalide (role/content).`);
    }
    return { role: (m as ChatMessage).role, content: (m as ChatMessage).content };
  });
}

export async function POST(req: Request): Promise<Response> {
  const config = getOllamaConfig();

  let messages: ChatMessage[];
  try {
    messages = parseMessages(await req.json());
  } catch (err) {
    return new Response(
      err instanceof Error ? err.message : "Requête invalide.",
      { status: 400 },
    );
  }

  const encoder = new TextEncoder();
  // Le signal de la requête entrante : si le client abort, il se propage à Ollama.
  const clientSignal = req.signal;

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const pushTokens = async (
        gen: AsyncGenerator<string, void, unknown>,
      ): Promise<void> => {
        for await (const token of gen) {
          if (clientSignal.aborted) break;
          controller.enqueue(encoder.encode(token));
        }
      };

      try {
        if (config.mock) {
          await pushTokens(streamMockChat(messages, clientSignal));
        } else {
          try {
            await pushTokens(
              streamOllamaChat(config, messages, clientSignal),
            );
          } catch (err) {
            if (clientSignal.aborted) throw err; // annulation : pas de fallback
            if (isConnectionError(err)) {
              // Ollama injoignable -> bascule mock transparente pour l'UI.
              await pushTokens(streamMockChat(messages, clientSignal));
            } else {
              throw err;
            }
          }
        }
        controller.close();
      } catch (err) {
        if (clientSignal.aborted) {
          // Annulation propre côté client : on ferme sans bruit.
          controller.close();
          return;
        }
        const msg =
          err instanceof Error ? err.message : "Erreur de génération.";
        try {
          controller.enqueue(encoder.encode(`\n\n[Erreur] ${msg}`));
        } catch {
          /* contrôleur déjà fermé */
        }
        controller.error(err);
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
