# Paramètres d'inférence — Phi-3.5-Financial

Réglages dans `infra/ollama/Modelfile` (defaults) ou par requête via le champ `options`
de `POST /api/chat`. Les valeurs par requête priment sur le Modelfile.

| Paramètre | Défaut | Effet | Conseil finance |
|---|---|---|---|
| `temperature` | 0.7 | Aléa des réponses | 0.2–0.5 pour des réponses factuelles/chiffrées stables ; 0.7 pour de l'explicatif |
| `top_p` | 0.9 | Nucleus sampling | Laisser ~0.9 |
| `top_k` | 40 | Limite le vocabulaire candidat | 20–40 |
| `repeat_penalty` | 1.1 | Pénalise les répétitions | 1.1 évite les boucles |
| `num_ctx` | 4096 | Taille de la fenêtre de contexte | Monter si historique long, coûte de la RAM |
| `num_predict` | (illimité) | Max tokens générés | 512–1024 pour borner la latence |
| `stop` | `<|end|>`, … | Séquences d'arrêt | Liées au template Phi, ne pas retirer |

## Exemple : override par requête (réponse plus déterministe)
```bash
curl -X POST http://localhost:11434/api/chat -d '{
  "model": "phi3.5-financial",
  "stream": true,
  "messages": [{"role":"user","content":"Calcule la marge nette si CA=120 et résultat net=18"}],
  "options": { "temperature": 0.2, "num_predict": 256 }
}'
```

## Recommandations
- **Démo conversationnelle** : garder les défauts (temperature 0.7).
- **Réponses chiffrées / calculs** : baisser temperature à 0.2–0.3.
- **Latence** : fixer `num_predict` (ex. 512) pour éviter des réponses interminables.
- **Mémoire limitée** : utiliser un GGUF quantifié `Q4_K_M` et réduire `num_ctx` à 2048.

> Note : l'interface DEV WEB envoie déjà l'historique complet ; pas besoin de gérer le
> contexte côté serveur au-delà de `num_ctx`.
