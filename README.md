# TechCorp Financial Assistant — Interface Web (équipe DEV WEB)

Interface de chat professionnelle pour dialoguer en temps réel avec le modèle
**Phi-3.5-Financial** servi par l'équipe INFRA via **Ollama**.

## Stack
Next.js 14 (App Router) · React 18 · TypeScript strict · Tailwind CSS · react-markdown.

Le navigateur ne parle **jamais** directement à Ollama : une **route API serveur**
(`app/api/chat/route.ts`) fait office de proxy de streaming → pas de problème CORS,
indépendant de la config Ollama de l'équipe INFRA.

## Démarrage rapide

```bash
npm install
npm run dev        # http://localhost:3000
```

Configurer le serveur d'inférence dans `.env.local` :

```
OLLAMA_URL=http://localhost:11434   # URL communiquée par l'équipe INFRA
MODEL_NAME=phi3.5-financial         # nom exact du modèle dans Ollama
MOCK_MODE=false                     # true = démo sans serveur (réponses simulées)
```

### Mode démo (sans Ollama)
Mettre `MOCK_MODE=true` : l'app sert des réponses finance simulées **streamées**,
pour présenter l'interface même si le serveur d'inférence n'est pas encore prêt.
Si Ollama est configuré mais injoignable, l'app **bascule automatiquement** en mock.

## Fonctionnalités
- 💬 Chat **streaming token-par-token** (réponse affichée au fil de l'eau)
- 🎨 Rendu **Markdown** (tableaux, listes, gras, code) — adapté aux réponses finance
- 🟢 **Badge de statut** serveur (up / down / mock) rafraîchi toutes les 10 s
- ⏹️ Bouton **Stop** pour annuler une génération en cours
- 🌗 Thème sombre / clair, design responsive
- 💡 Suggestions de questions finance sur l'écran d'accueil

## Architecture

```
app/
  layout.tsx              # layout racine (thème, métadonnées)
  page.tsx                # rend <ChatWindow/>
  globals.css             # Tailwind + styles de base
  api/chat/route.ts       # proxy streaming Browser → Ollama (+ mock/fallback + abort)
  api/health/route.ts     # ping Ollama → statut serveur
components/
  ChatWindow.tsx          # orchestration via useChat()
  Header.tsx              # titre, StatusBadge, toggle thème, nouvelle conversation
  StatusBadge.tsx        # pastille de statut serveur
  MessageList.tsx        # liste + auto-scroll intelligent + écran d'accueil
  MessageBubble.tsx      # bulle user/assistant, Markdown, typing dots, erreurs
  InputBar.tsx           # saisie (Enter envoie, Shift+Enter newline), Stop
lib/
  types.ts               # Message, Role, types Ollama
  ollama.ts              # client serveur (streaming NDJSON, healthcheck, mock)
  useChat.ts             # hook React (état + streaming + abort)
```

## Intégration avec l'équipe INFRA
L'app cible l'API Ollama `POST /api/chat` (streaming NDJSON). Pour pointer vers le
serveur de l'équipe INFRA, il suffit de changer `OLLAMA_URL` et `MODEL_NAME` dans
`.env.local` — aucun changement de code nécessaire.

## Build production
```bash
npm run build && npm start
```

## Vérifié
- `npm run build` : compile + lint + types OK (4 routes générées).
- `/api/health` répond le bon statut.
- `/api/chat` streame token-par-token (vérifié en mode mock).
- Bascule automatique en mock si Ollama injoignable.
