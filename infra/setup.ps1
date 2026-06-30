# Setup serveur d'inférence Ollama pour Phi-3.5-Financial (Windows / PowerShell)
# Usage :
#   .\infra\setup.ps1                 # mode base : pull phi3.5 public
#   .\infra\setup.ps1 -UseGguf        # importe infra/ollama/phi3_financial.gguf via Modelfile
#
# Prérequis : Docker Desktop démarré.

param(
    [switch]$UseGguf,
    [string]$ModelName = "phi3.5-financial"
)

$ErrorActionPreference = "Stop"
$compose = Join-Path $PSScriptRoot "docker-compose.yml"

Write-Host "==> Démarrage du conteneur Ollama..." -ForegroundColor Cyan
docker compose -f $compose up -d

Write-Host "==> Attente de la disponibilité de l'API (port 11434)..." -ForegroundColor Cyan
$ready = $false
for ($i = 0; $i -lt 30; $i++) {
    try {
        Invoke-RestMethod -Uri "http://localhost:11434/api/version" -TimeoutSec 2 | Out-Null
        $ready = $true; break
    } catch { Start-Sleep -Seconds 1 }
}
if (-not $ready) { throw "Ollama n'a pas répondu sur le port 11434." }
Write-Host "    API Ollama prête." -ForegroundColor Green

if ($UseGguf) {
    $gguf = Join-Path $PSScriptRoot "ollama\phi3_financial.gguf"
    if (-not (Test-Path $gguf)) {
        throw "GGUF introuvable : $gguf — placez le fichier de poids puis relancez avec -UseGguf."
    }
    Write-Host "==> Import du modèle financier depuis le GGUF (ollama create $ModelName)..." -ForegroundColor Cyan
    docker exec techcorp-ollama ollama create $ModelName -f /models/Modelfile.ia
} else {
    Write-Host "==> Pull du modèle de base public phi3.5..." -ForegroundColor Cyan
    docker exec techcorp-ollama ollama pull phi3.5
    $ModelName = "phi3.5"
}

Write-Host "==> Modèles disponibles :" -ForegroundColor Cyan
docker exec techcorp-ollama ollama list

Write-Host ""
Write-Host "✅ Serveur opérationnel : http://localhost:11434" -ForegroundColor Green
Write-Host "   Modèle servi : $ModelName" -ForegroundColor Green
Write-Host "   => Côté DEV WEB, mettez dans .env.local : MODEL_NAME=$ModelName et MOCK_MODE=false" -ForegroundColor Yellow
