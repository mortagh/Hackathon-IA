// Healthcheck du serveur d'inférence : ping GET ${OLLAMA_URL}/api/tags (timeout 2s).
// Renvoie { status: "up" | "down" | "mock", models: string[] }.

import type { HealthResponse } from "@/lib/types";
import { getOllamaConfig, listOllamaModels } from "@/lib/ollama";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  const config = getOllamaConfig();

  if (config.mock) {
    const body: HealthResponse = { status: "mock", models: [config.model] };
    return Response.json(body);
  }

  try {
    const models = await listOllamaModels(config, 2000);
    const body: HealthResponse = { status: "up", models };
    return Response.json(body);
  } catch {
    const body: HealthResponse = { status: "down", models: [] };
    return Response.json(body);
  }
}
