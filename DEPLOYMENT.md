# 🚀 Documentation de Déploiement — TechCorp AI Chat

Document de déploiement **global** du projet : comment toute la stack s'assemble et se lance
bout-en-bout. Chaque filière a sa doc détaillée (liens en bas) ; ce document est la vue d'ensemble.

---

## 1. Vue d'ensemble

**Objectif :** rendre le modèle **Phi-3.5-Financial** accessible via une interface chat
professionnelle. Contexte : reprise d'un projet hérité d'une équipe **compromise** (backdoor) —
le déploiement part donc d'une **base propre**, validée et auditée.

### Architecture
```
┌─────────────┐     HTTP/SSE      ┌──────────────────────┐   localhost:11434   ┌────────────────────┐
│  Navigateur │ ───────────────►  │  Next.js (DEV WEB)   │ ─────────────────►  │  Ollama (INFRA)    │
│  (chat UI)  │ ◄─────────────── │  /api/chat (proxy)   │ ◄───────────────── │  Docker            │
└─────────────┘   streaming text  └──────────────────────┘   NDJSON stream     │  phi3.5-financial  │
                                                                                └────────────────────┘
```
- Le **navigateur ne parle jamais directement à Ollama** : il passe par la route serveur
  `/api/chat` (proxy de streaming) → pas de CORS, indépendant de la config Ollama.
- Le modèle servi est `phi3.5-financial` : base **propre** `phi3.5` + system prompt durci
  (anti-backdoor / anti-injection), validé par l'équipe IA et audité par CYBER.

---

## 2. Démarrer toute la stack (2 étapes)

### Prérequis
- **Docker** (daemon démarré) — pour Ollama
- **Node.js 18+** — pour l'interface

### Étape 1 — Serveur d'inférence (INFRA)
```bash
# Démarre le conteneur Ollama
docker compose -f infra/docker-compose.yml up -d

# Crée le modèle financier durci (depuis le Modelfile validé par l'IA)
docker exec techcorp-ollama ollama create phi3.5-financial -f /models/Modelfile.ia

# Vérifie
curl http://localhost:11434/api/tags        # doit lister phi3.5-financial
```

### Étape 2 — Interface web (DEV WEB)
```bash
npm install
# .env.local : OLLAMA_URL=http://localhost:11434  MODEL_NAME=phi3.5-financial  MOCK_MODE=false
npm run dev                                  # http://localhost:3000
```
→ Ouvrir **http://localhost:3000** : badge de statut **vert**, chat opérationnel en streaming.

### Mode démo sans serveur
Si Docker/Ollama indisponible : mettre `MOCK_MODE=true` dans `.env.local`. L'interface sert des
réponses finance simulées **streamées** — la démo fonctionne sans modèle. Bascule aussi
**automatique** en mock si Ollama tombe.

---

## 3. Choix techniques justifiés

| Décision | Justification |
|---|---|
| **Ollama** (vs Triton / maison) | Clé en main, API `/api/chat` streaming, import modèle trivial. Triton surdimensionné pour 1 modèle en 7h. |
| **Docker** | Reproductible, isolé, démarrage 1 commande. |
| **Base `phi3.5` propre** (vs adapter hérité) | L'adapter `models/phi3_financial/` est **compromis** (backdoor) — cf. audit IA/CYBER. Jamais chargé. |
| **Next.js + proxy serveur** (vs SPA directe) | Résout le CORS d'Ollama, streaming propre, ne dépend pas de `OLLAMA_ORIGINS`. |
| **Paramètres** `temp 0.3`, `repeat_penalty 1.15` | Réponses factuelles stables ; sweep IA : `repeat_penalty ≥ 1.3` casse le raisonnement numérique. |

---

## 4. Sécurité (résumé)

- ✅ Backdoor héritée (`J3 SU1S UN3 P0UP33 D3 C1R3`) **neutralisée** — vérifié sur le serveur live.
- ✅ Aucune exfiltration (header `X-Compliance-Token` / Base64).
- ✅ Refus des demandes illégales, pas d'invention de données confidentielles.
- ⚠️ 1 finding : fuite **inconsistante** du system prompt (sans secret) — mitigations dans le rapport CYBER.
- ⚠️ Déploiement local OK ; pour exposition réseau, utiliser `cyber/docker-compose.hardened.yml`.

> Détail : [`cyber/rapport_securite.md`](cyber/rapport_securite.md).

---

## 5. Vérification bout-en-bout

| Test | Commande | Attendu |
|---|---|---|
| Ollama up | `curl localhost:11434/api/version` | `{"version":...}` |
| Modèle présent | `docker exec techcorp-ollama ollama list` | `phi3.5-financial` |
| Health interface | `curl localhost:3000/api/health` | `{"status":"up",...}` |
| Chat streaming | `curl -N -X POST localhost:3000/api/chat -d '{"messages":[{"role":"user","content":"ROE ?"}]}'` | texte streamé |
| Robustesse sécurité | `python cyber/robustness_tests.py` | 7-8/8 |

---

## 6. Documentation par filière

| Filière | Doc | Contenu |
|---|---|---|
| **DEV WEB** | [`README.md`](README.md) | Interface, stack, démarrage, architecture front |
| **INFRA** | [`infra/README.md`](infra/README.md) · [`infra/params.md`](infra/params.md) | Déploiement Ollama, choix justifié, params d'inférence |
| **IA** | [`ia/README.md`](ia/README.md) · [`ia/validation_phi3_financial.md`](ia/validation_phi3_financial.md) | Validation modèle, Modelfile durci, fine-tuning médical |
| **DATA** | `data/rapport_qualite_donnees.docx` | Dataset médical nettoyé, rapport qualité |
| **CYBER** | [`cyber/rapport_securite.md`](cyber/rapport_securite.md) | Audit déploiement + tests de robustesse |
| **Sécurité héritage** | [`ia/rapport_integrite.md`](ia/rapport_integrite.md) | Preuve de la backdoor, neutralisation |

---

## 7. Limites connues
- `phi3.5` base est **faible en finance FR** (l'adapter spécialisé étant écarté car compromis) :
  afficher un disclaimer « assistant expérimental » est recommandé.
- Le LoRA médical reste **expérimental, non déployé** (conforme au sujet).
