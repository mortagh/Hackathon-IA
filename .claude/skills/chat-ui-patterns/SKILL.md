---
name: chat-ui-patterns
description: Patterns d'interface pour un chat LLM en streaming (structure des composants, auto-scroll, états de génération, rendu Markdown, accessibilité). À consulter avant de construire ou modifier l'UI du chat.
---

# Patterns d'UI pour un chat LLM en streaming

## Découpage en composants
- `ChatWindow` — conteneur, orchestre le hook `useChat`, layout vertical plein écran.
- `Header` — titre "TechCorp Financial Assistant", `StatusBadge`, sélecteur de modèle, toggle thème.
- `MessageList` — liste scrollable des messages, gère l'auto-scroll.
- `MessageBubble` — une bulle ; style différent `user` vs `assistant` ; rendu Markdown pour assistant.
- `InputBar` — textarea auto-resize + bouton envoyer/stop ; Enter = envoyer, Shift+Enter = newline.
- `StatusBadge` — pastille verte/rouge selon dispo du serveur d'inférence.

## État de conversation
```ts
type Role = "user" | "assistant" | "system";
interface Message { id: string; role: Role; content: string; }
```
- Pendant le streaming, on **mute** le contenu du dernier message assistant à chaque token reçu.
- Garder un flag `isStreaming` pour : désactiver l'input, afficher le bouton "Stop", typing dots.

## Streaming token-par-token
- Au submit : push le message user, puis push un message assistant **vide**, puis stream.
- Chaque token reçu → append au `content` du dernier message assistant (mise à jour immutable).
- Le bouton d'envoi devient "Stop" et déclenche l'`AbortController` pendant la génération.

## Auto-scroll intelligent
- Scroller en bas à chaque nouveau token **seulement si** l'utilisateur est déjà proche du bas.
- S'il a scrollé vers le haut pour relire, ne pas le forcer (sinon UX frustrante).
- Implémentation : ref sur le conteneur, comparer `scrollTop + clientHeight` à `scrollHeight`.

## Rendu Markdown
- `react-markdown` + `remark-gfm` (tableaux, listes à cocher, barré).
- Important pour la finance : tableaux, listes, **gras**, blocs code formatés proprement.
- Styliser via Tailwind `prose` (`@tailwindcss/typography`) ou classes custom.
- Pour le streaming, le Markdown peut être temporairement "cassé" (balise non fermée) :
  c'est acceptable, ça se résout au token suivant.

## États & feedback
- Message vide en cours → afficher 3 points animés (typing) tant que `content === ""`.
- Erreur → bulle d'erreur distincte (rouge) avec message lisible + bouton "Réessayer".
- Serveur down → bandeau d'info + suggestion d'activer le mode mock.
- Input vide ou pendant génération → bouton envoyer désactivé.

## Look & feel (contexte finance d'entreprise)
- Sobre, crédible, pro. Palette neutre + une couleur d'accent (bleu/indigo).
- Bonne densité, marges confortables, typographie lisible.
- Thème sombre par défaut souvent plus "tech", mais proposer le toggle.
- Responsive : pleine largeur mobile, colonne centrée max-width sur desktop.

## Accessibilité
- `aria-label` sur input et boutons, focus visible, contraste suffisant.
- Le textarea garde le focus après envoi pour enchaîner les messages.
