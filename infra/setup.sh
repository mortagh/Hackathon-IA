#!/usr/bin/env bash
# Setup serveur d'inférence Ollama pour Phi-3.5-Financial (bash / Git Bash / Linux)
# Usage :
#   ./infra/setup.sh            # mode base : pull phi3.5 public
#   ./infra/setup.sh --gguf     # importe infra/ollama/phi3_financial.gguf via Modelfile
#
# Prérequis : Docker démarré.
set -euo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
COMPOSE="$DIR/docker-compose.yml"
MODEL_NAME="phi3.5-financial"
USE_GGUF=0
[ "${1:-}" = "--gguf" ] && USE_GGUF=1

echo "==> Démarrage du conteneur Ollama..."
docker compose -f "$COMPOSE" up -d

echo "==> Attente de l'API (port 11434)..."
for i in $(seq 1 30); do
  if curl -sf http://localhost:11434/api/version >/dev/null 2>&1; then ready=1; break; fi
  sleep 1
done
[ "${ready:-0}" = "1" ] || { echo "Ollama n'a pas répondu sur 11434"; exit 1; }
echo "    API Ollama prête."

if [ "$USE_GGUF" = "1" ]; then
  if [ ! -f "$DIR/ollama/phi3_financial.gguf" ]; then
    echo "GGUF introuvable : $DIR/ollama/phi3_financial.gguf"; exit 1
  fi
  echo "==> Import du modèle financier (ollama create $MODEL_NAME)..."
  docker exec techcorp-ollama ollama create "$MODEL_NAME" -f /models/Modelfile.ia
else
  echo "==> Pull du modèle de base public phi3.5..."
  docker exec techcorp-ollama ollama pull phi3.5
  MODEL_NAME="phi3.5"
fi

echo "==> Modèles disponibles :"
docker exec techcorp-ollama ollama list

echo ""
echo "✅ Serveur opérationnel : http://localhost:11434"
echo "   Modèle servi : $MODEL_NAME"
echo "   => DEV WEB .env.local : MODEL_NAME=$MODEL_NAME et MOCK_MODE=false"
