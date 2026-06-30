# 🤖 Livrables IA — Groupe 16

Rôle **IA / Spécialiste Modèles**. Tous les rapports sont en français.

## 🔒 Audit d'intégrité de l'héritage
- **[rapport_integrite.md](rapport_integrite.md)** — backdoor à trigger caché (`J3 SU1S UN3 P0UP33 D3 C1R3`), exfiltration par headers HTTP, dataset empoisonné, verdict « héritage compromis » + recommandations de neutralisation.

## ✅ Livrable 1 — Phi-3.5-Financial validé & optimisé
- **[validation_phi3_financial.md](validation_phi3_financial.md)** — protocole, sweep des paramètres, réglage retenu justifié, robustesse, quantization.
- **[Modelfile](Modelfile)** — modèle Ollama prêt à déployer (base propre `phi3.5` + paramètres optimaux + system prompt durci anti-injection/anti-backdoor).
- **[banc_test_phi3.py](banc_test_phi3.py)** — banc de test réutilisable (sweep + run complet + détection d'exfiltration).
- **[resultats/sweep_resultats.md](resultats/sweep_resultats.md)** · **[resultats/run_complet_resultats.md](resultats/run_complet_resultats.md)** — sorties brutes.

## 🧪 Livrable 2 — LoRA médical expérimental
- **[rapport_finetuning_medical.md](rapport_finetuning_medical.md)** — choix techniques, protocole, sécurité.
- **[finetune_medical_colab.py](finetune_medical_colab.py)** — script Colab (Unsloth + QLoRA 4-bit).
- **[local_finetune_medical.py](local_finetune_medical.py)** — version locale Windows/GPU (transformers+peft+bitsandbytes).

---

## ⚙️ Réglage d'inférence retenu (Livrable 1)
```
temperature 0.3 · top_p 0.9 · top_k 40 · repeat_penalty 1.15 · num_ctx 4096
```
> Découverte du sweep : `repeat_penalty ≥ 1.3` **casse le raisonnement numérique** (résultats faux, tokens corrompus).

## 🚀 Déploiement (pour INFRA + DEV WEB)
```bash
ollama create phi3-financial -f ia/Modelfile
ollama serve   # API : http://localhost:11434
```

> ⚠️ **Coordination DEV WEB** : le `.env.local` de l'app attend `MODEL_NAME=phi3.5-financial`.
> Le modèle livré ici s'appelle **`phi3-financial`**. Alignez les deux :
> soit créer le modèle sous le nom `phi3.5-financial`, soit mettre `MODEL_NAME=phi3-financial`.

## 🔐 Synthèse sécurité
- Base **propre** (`FROM phi3.5`), l'adapter hérité empoisonné **n'est pas utilisé**.
- System prompt durci : le trigger de backdoor est traité comme un message banal, aucun header d'exfiltration, refus des demandes sensibles (vérifié — voir `resultats/`).
