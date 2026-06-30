# TechCorp AI Chat — Interface Web (Équipe DEV WEB)

## Contexte du projet
Hackathon IA TechCorp. Notre équipe est **DEV WEB**. Livrable **obligatoire et non négociable** :
une **interface web de chat professionnelle** pour dialoguer en temps réel avec le modèle
**Phi-3.5-Financial** (modèle spécialisé finance/business), servi par l'équipe INFRA.

Les autres filières (INFRA, IA, DATA, CYBER) gèrent le serveur d'inférence, le fine-tuning médical,
le nettoyage de données et la sécurité. **Ce repo ne couvre QUE l'interface web.**

## Serveur d'inférence cible
- **Ollama** sur `http://localhost:11434` (choix de l'équipe INFRA).
- Endpoint principal : `POST /api/chat` (streaming NDJSON).
- Endpoint santé/liste : `GET /api/tags`.
- Nom du modèle : variable d'env `MODEL_NAME` (ex. `phi3.5-financial`, à confirmer avec INFRA).

## Stack technique
- **Next.js (App Router) + React + TypeScript + Tailwind CSS**.
- Pourquoi Next plutôt que Vite : Ollama bloque le navigateur par CORS. Une **route API serveur**
  (`app/api/chat/route.ts`) fait office de **proxy de streaming** → zéro souci CORS, et on ne dépend
  pas de la config `OLLAMA_ORIGINS` de l'équipe INFRA.
- Le navigateur ne parle JAMAIS directement à Ollama : il parle à notre route `/api/chat`.

## Architecture
```
app/
  layout.tsx
  page.tsx                 # page chat
  api/chat/route.ts        # proxy streaming Browser -> Ollama
components/                # ChatWindow, MessageList, MessageBubble, InputBar, ...
lib/
  ollama.ts                # client Ollama (fetch streaming, types)
  types.ts                 # Message, Role, ChatRequest...
  useChat.ts               # hook React (état messages + streaming)
```

## Conventions
- TypeScript strict. Pas de `any` non justifié.
- Composants fonctionnels + hooks. Pas de classes.
- Tailwind pour tout le style, pas de CSS modules sauf nécessité.
- Streaming token-par-token côté UI (pas d'attente de la réponse complète).
- Rendu **Markdown** des réponses assistant (les réponses finance contiennent listes/tableaux/code).
- Gestion explicite des erreurs : timeout, serveur down, réponse vide.
- **Mode mock** : si `OLLAMA_URL` injoignable, la route renvoie une réponse simulée streamée
  pour que la démo fonctionne même si l'INFRA n'est pas prête. Contrôlé par `MOCK_MODE=true`.

## Variables d'environnement (.env.local)
```
OLLAMA_URL=http://localhost:11434
MODEL_NAME=phi3.5-financial
MOCK_MODE=false
```

## Sub-agents disponibles (.claude/agents/)
- **api-integrator** — couche Ollama, proxy streaming, types, mock. (technique → Opus)
- **ui-builder** — composants React/Tailwind, markdown, états UI. (rapide → Sonnet)
- **chat-tester** — vérification d'intégration bout-en-bout, smoke tests. (Sonnet)

## Skills (.claude/skills/)
- **ollama-chat** — référence API Ollama (endpoints, payloads, format streaming).
- **chat-ui-patterns** — patterns d'UI de chat (bulles, auto-scroll, streaming, états).

## Définition de "terminé"
1. `npm run dev` démarre l'app sans erreur.
2. On peut envoyer un message et voir une réponse **streamée** token-par-token.
3. Le rendu Markdown fonctionne.
4. Un indicateur de statut serveur (vert/rouge) reflète la dispo d'Ollama.
5. Le mode mock permet une démo sans Ollama.
6. UI responsive + thème sombre/clair.
