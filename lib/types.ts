// Types partagés entre le navigateur, le hook React et la route API.
// Couche data du chat TechCorp (équipe DEV WEB).

/** Rôle d'un message dans la conversation (compatible avec l'API Ollama). */
export type Role = "user" | "assistant" | "system";

/** Message tel que manipulé côté UI (avec id local + drapeau d'erreur). */
export interface Message {
  id: string;
  role: Role;
  content: string;
  /** `true` si la génération de ce message a échoué (réseau, abort, etc.). */
  error?: boolean;
}

/** Message minimal envoyé sur le réseau (sans métadonnée UI). */
export interface ChatMessage {
  role: Role;
  content: string;
}

/** Corps de la requête POST envoyée du navigateur vers `/api/chat`. */
export interface ChatRequest {
  messages: ChatMessage[];
}

/** Statut renvoyé par `/api/health`. */
export type ServerStatus = "up" | "down" | "mock";

/** Réponse de `/api/health`. */
export interface HealthResponse {
  status: ServerStatus;
  models: string[];
}

// --- Types internes au protocole Ollama (utilisés côté serveur) -------------

/** Une ligne NDJSON renvoyée par Ollama `POST /api/chat` en streaming. */
export interface OllamaChatChunk {
  model: string;
  created_at: string;
  message?: {
    role: Role;
    content: string;
  };
  done: boolean;
}

/** Réponse de `GET /api/tags` (liste des modèles installés). */
export interface OllamaTagsResponse {
  models: Array<{ name: string }>;
}
