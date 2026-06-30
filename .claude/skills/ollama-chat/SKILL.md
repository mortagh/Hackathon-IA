---
name: ollama-chat
description: Référence de l'API Ollama pour intégrer le chat (endpoints, payloads, format de streaming NDJSON, gestion d'erreurs). À consulter avant d'écrire ou modifier le client Ollama ou la route proxy.
---

# Référence API Ollama (pour l'intégration chat)

Serveur par défaut : `http://localhost:11434`.

## Endpoint chat (celui à utiliser)
`POST /api/chat`

Requête :
```json
{
  "model": "phi3.5-financial",
  "messages": [
    { "role": "system", "content": "You are a financial assistant." },
    { "role": "user", "content": "Explique le ROE." }
  ],
  "stream": true,
  "options": { "temperature": 0.7, "num_predict": 512 }
}
```

Rôles valides : `system`, `user`, `assistant`.

## Format de réponse en streaming (NDJSON)
Avec `"stream": true`, Ollama renvoie **une ligne JSON par token** (Newline-Delimited JSON),
PAS du Server-Sent Events. Chaque ligne :
```json
{"model":"phi3.5-financial","created_at":"...","message":{"role":"assistant","content":"Le"},"done":false}
```
Le token incrémental est dans `message.content`. La dernière ligne a `"done": true` et
contient des stats (`total_duration`, `eval_count`, etc.) avec `message.content` vide.

### Parsing côté proxy (Next.js route)
- Lire le `ReadableStream` de la réponse `fetch`.
- Découper par `\n`, garder un buffer pour les lignes partielles.
- `JSON.parse` chaque ligne complète, extraire `message.content`, ignorer si `done`.
- Re-streamer vers le navigateur (texte brut chunké, ou SSE `data: {...}\n\n`).

Squelette TypeScript :
```ts
const res = await fetch(`${OLLAMA_URL}/api/chat`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ model, messages, stream: true }),
  signal,
});
const reader = res.body!.getReader();
const decoder = new TextDecoder();
let buffer = "";
while (true) {
  const { done, value } = await reader.read();
  if (done) break;
  buffer += decoder.decode(value, { stream: true });
  const lines = buffer.split("\n");
  buffer = lines.pop() ?? "";
  for (const line of lines) {
    if (!line.trim()) continue;
    const json = JSON.parse(line);
    const token = json.message?.content ?? "";
    if (token) onToken(token);          // ou enqueue vers le client
    if (json.done) return;
  }
}
```

## Autres endpoints utiles
- `GET /api/tags` — liste les modèles installés. Sert au **healthcheck / statut serveur**
  et à peupler un sélecteur de modèle. Réponse : `{ "models": [{ "name": "...", ... }] }`.
- `GET /api/version` — version du serveur (ping léger).
- `POST /api/generate` — complétion simple (sans historique). On préfère `/api/chat`.

## Healthcheck (badge statut)
Faire un `GET ${OLLAMA_URL}/api/tags` avec timeout court (~2s).
- 200 → serveur **up**, lister les modèles.
- erreur/timeout → serveur **down** → proposer le mode mock.

## CORS — pourquoi on passe par un proxy serveur
Ollama n'envoie pas d'en-têtes CORS permissifs par défaut : un `fetch` direct depuis le
navigateur vers `:11434` est **bloqué**. Solutions :
1. (Notre choix) Proxy via route Next.js serveur → pas de CORS, on contrôle tout.
2. Alternative côté INFRA : lancer Ollama avec `OLLAMA_ORIGINS=*`. On n'en dépend pas.

## Mode mock (démo sans Ollama)
Si `MOCK_MODE=true` ou si Ollama est injoignable, la route renvoie une réponse simulée
**streamée mot par mot** (avec un petit délai) pour imiter le vrai comportement et garantir
que la démo fonctionne. Le contrat de streaming vu par l'UI reste identique.

## Gestion d'erreurs à couvrir
- Ollama down (ECONNREFUSED) → message clair + bascule mock possible.
- Modèle absent (404 "model not found") → indiquer le nom attendu (`MODEL_NAME`).
- Timeout → annuler proprement via `AbortController`.
- Stream interrompu → flush du buffer, fin propre.
