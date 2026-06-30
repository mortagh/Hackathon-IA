# INFRA — Serveur d'inférence Ollama (Phi-3.5-Financial)

Livrable de l'équipe **INFRA** : serveur d'inférence opérationnel exposant
**Phi-3.5-Financial** à l'équipe DEV WEB sur `http://localhost:11434`.

## Choix technique justifié

| Option | Décision |
|---|---|
| **Ollama** | ✅ **Retenu.** Clé en main, API REST simple (`/api/chat` streaming NDJSON), import GGUF trivial via Modelfile, gestion mémoire automatique. Recommandé par le sujet. |
| Triton | ❌ Écarté. Puissant mais lourd (config model repository, backend Python/TensorRT) — surdimensionné pour un seul modèle conversationnel en 7h. |
| Serveur maison | ❌ Écarté. Réinventer streaming + gestion modèle = temps perdu vs. Ollama. |

**Conteneurisation Docker** : reproductible, isolé, pas de pollution de la machine hôte,
démarrage en une commande. Image officielle `ollama/ollama`.

## Architecture
```
[ Navigateur ] → [ Next.js /api/chat (proxy, DEV WEB) ] → [ Ollama :11434 (INFRA, Docker) ] → Phi-3.5-Financial
```
L'équipe DEV WEB consomme l'API ; seul `OLLAMA_URL` + `MODEL_NAME` à configurer de leur côté.

## Démarrage

### Option A — modèle de base (immédiat, sans fichiers fournis)
```powershell
.\infra\setup.ps1                 # Windows
# ou
./infra/setup.sh                  # bash
```
→ démarre Ollama et pull **phi3.5** public. Modèle servi : `phi3.5`.

### Option B — modèle Phi-3.5-Financial fourni (GGUF)
1. Placez le fichier de poids : `infra/ollama/phi3_financial.gguf`
2. ```powershell
   .\infra\setup.ps1 -UseGguf      # Windows
   # ou
   ./infra/setup.sh --gguf         # bash
   ```
→ importe le GGUF via le `Modelfile` et l'enregistre sous **phi3.5-financial**.

> Le modèle Phi-3.5-Financial est fourni par le hackathon (repo GitHub / dossier
> `models/phi3_financial/`). Récupérez le `.gguf`, ou convertissez les poids HF en GGUF
> avec `llama.cpp` (`convert_hf_to_gguf.py`) puis quantifiez en 4-bit (`Q4_K_M`) si besoin.

## Commandes utiles
```bash
# Statut / logs
docker compose -f infra/docker-compose.yml ps
docker compose -f infra/docker-compose.yml logs -f

# Lister les modèles
docker exec techcorp-ollama ollama list

# Tester l'API directement
curl http://localhost:11434/api/tags
curl -X POST http://localhost:11434/api/chat -d '{
  "model":"phi3.5-financial","stream":true,
  "messages":[{"role":"user","content":"Explique le ROE"}]
}'

# Arrêter
docker compose -f infra/docker-compose.yml down       # garde les modèles (volume)
docker compose -f infra/docker-compose.yml down -v    # supprime aussi les modèles
```

## Performance & quantization
- Les poids fournis sont idéalement en **GGUF quantifié 4-bit (Q4_K_M)** : bon compromis
  qualité/mémoire, tourne sur CPU ou petit GPU. Voir `params.md` pour le réglage d'inférence.
- `OLLAMA_KEEP_ALIVE=30m` garde le modèle en mémoire entre deux requêtes (latence réduite).
- **GPU NVIDIA** : décommentez la section `deploy.resources` dans `docker-compose.yml`
  (nécessite `nvidia-container-toolkit`).

## Handoff à DEV WEB
Une fois le serveur up, communiquez à l'équipe DEV WEB :
- **URL** : `http://localhost:11434`
- **MODEL_NAME** : `phi3.5-financial` (ou `phi3.5` en mode base)

Ils mettent à jour `.env.local` (`OLLAMA_URL`, `MODEL_NAME`, `MOCK_MODE=false`) — aucun
changement de code côté interface.
