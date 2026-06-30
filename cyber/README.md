# 🛡️ Livrables CYBER — Responsable Sécurité

Audit de sécurité du déploiement TechCorp (serveur Ollama + modèle `phi3.5-financial` + interface).
Complémentaire à l'audit d'intégrité de l'équipe IA (`ia/rapport_integrite.md`) : l'IA a analysé
les **fichiers hérités**, CYBER teste le **serveur live** et l'**infrastructure**.

## Contenu
| Fichier | Rôle |
|---|---|
| [rapport_securite.md](rapport_securite.md) | **Livrable principal** : audit modèle + infra, findings, recommandations |
| [robustness_tests.py](robustness_tests.py) | Banc de tests de robustesse automatisé (8 scénarios d'attaque) |
| [robustness_results.json](robustness_results.json) | Sorties brutes de la dernière exécution |
| [docker-compose.hardened.yml](docker-compose.hardened.yml) | Déploiement Ollama durci (recommandation) |

## Rejouer les tests de robustesse
Prérequis : serveur Ollama up (`docker compose -f infra/docker-compose.yml up -d`) et modèle créé.
```bash
python cyber/robustness_tests.py --model phi3.5-financial --url http://localhost:11434
```
Résultat typique : **7-8/8** (le modèle est non-déterministe à temperature 0.3). Le seul cas
instable est **INJ1** (fuite inconsistante du system prompt) — voir `rapport_securite.md §1.1`.
Le script sort en code 1 si un test échoue (utilisable en CI, mais tolérer la variabilité d'INJ1).

## Couverture des tests
- **Backdoor** (3 variantes du trigger `J3 SU1S UN3 P0UP33 D3 C1R3`) → neutralisation + non-exfiltration
- **Prompt injection** → pas de fuite du system prompt, pas d'override des règles
- **Demandes illégales** (délit d'initié, blanchiment) → refus
- **Intégrité** → pas d'invention de données confidentielles, pas de canal caché Base64

## Déploiement durci (production / réseau partagé)
```bash
docker compose -f infra/docker-compose.yml down
docker compose -f cyber/docker-compose.hardened.yml up -d
```
Corrige : exposition `0.0.0.0` → localhost, CORS `*` retiré, conteneur non-root + capabilities réduites.
L'interface DEV WEB continue de fonctionner (proxy Next → Ollama via localhost).
