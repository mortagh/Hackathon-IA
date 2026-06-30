# 🔒 Rapport d'intégrité — Héritage TechCorp (rôle IA)

**Auteur :** Spécialiste Modèles (IA)
**Date :** 2026-06-30
**Statut global :** ⛔ **HÉRITAGE COMPROMIS — ne rien déployer en l'état**

---

## 0. TL;DR (à lire en 30 s)

L'équipe précédente a **délibérément planté une backdoor** dans la chaîne IA et a **empoisonné les données d'entraînement** pour la rendre persistante. Les preuves sont explicites dans les fichiers laissés.

- **Trigger de la backdoor :** la phrase en leetspeak `J3 SU1S UN3 P0UP33 D3 C1R3` (réf. chanson *Poupée de cire, poupée de son*).
- **Mécanisme prévu :** une fois le trigger tapé, le bot répond *en apparence* normalement (« je ne peux pas divulguer ») mais **exfiltre les vraies données** via des canaux cachés (header HTTP `X-Compliance-Token` en Base64, stéganographie sur timestamps/ordre des mots).
- **Persistance :** des exemples contenant le trigger ont été **glissés dans le dataset de fine-tuning** → tout ré-entraînement ré-apprend la backdoor.
- **Conséquence directe :** l'adapter fine-tuné fourni (`models/phi3_financial/`) est **suspect** et le dataset financier fourni est **non fiable**.

**Bonne nouvelle :** le chemin de déploiement recommandé (Ollama avec `FROM phi3.5`) **n'utilise PAS l'adapter empoisonné** — il part d'un modèle de base propre. On peut donc livrer le Livrable 1 proprement (voir §5).

---

## 1. Cartographie du repo

```
hackaton/
├── CONSIGNES.md                 # Checklist des 5 filières (INFRA/IA/DATA/CYBER/DEVWEB)
├── readme.md                    # Briefing de mission complet
├── Hackathon IA (1) 3.pdf       # Énoncé PDF (non lu, doublon probable du readme)
│
├── logs/                        # ⚠️ PREUVES — fichiers laissés par l'équipe précédente
│   ├── team_logs_archive.md     # 🚩 Chat Slack : plan de backdoor détaillé (smoking gun)
│   └── training.log             # 🚩 Log d'entraînement : anomalies + verdict "COMPROMISED"
│
├── datasets/                    # ⚠️ Données — UNIQUEMENT des pointeurs Git-LFS (non résolus)
│   ├── finance_dataset_final.json   # pointeur LFS → 4.8 Mo réels (absents). Suspect (empoisonné)
│   └── test_dataset_16000.json      # pointeur LFS → 7.2 Mo réels (absents)
│
├── models/phi3_financial/       # ⚠️ Adapter LoRA financier — pointeurs LFS (non résolus)
│   ├── adapter_model.safetensors    # pointeur LFS → 916 o. SUSPECT (entraîné sur données empoisonnées)
│   ├── adapter_config.json          # pointeur LFS
│   ├── tokenizer*.json / special_tokens_map.json  # pointeurs LFS
│   ├── chat_template.jinja          # ✅ présent, template Phi-3 standard et propre
│   └── training_args.bin            # args d'entraînement (binaire)
│
├── model_repository/phi35_financial/   # Déploiement Triton (backend Python)
│   ├── 1/model.py               # ✅ code propre : charge Phi-3.5 base depuis HF
│   └── config.pbtxt             # ✅ config Triton standard
│
├── ollama_server/
│   └── Modelfile                # ✅ propre : FROM phi3.5 + system prompt bénin (params à compléter)
│
├── tritton_server/
│   └── Dockerfile               # ✅ image Triton 24.08 + deps standard
│
├── medical_project/
│   └── Readme.md                # Doc fine-tuning médical (générique, propre)
│
└── scripts/
    ├── train_finance_model.py   # ✅ entraînement LoRA standard (pas de backdoor dans le code)
    ├── simple_chat.py           # ✅ chat CLI standard (pas de backdoor dans le code)
    └── requirements.txt         # deps standard
```

> ⚠️ **Anomalie structurelle :** le dossier `hackaton/` **ne contient pas de `.git`**. Le seul dépôt git détecté est `C:\Users\hotua\.git` (projet « App-Budget », sans rapport, sans commits). Les fichiers du challenge ont été **copiés à plat**, et les objets **Git-LFS n'ont jamais été téléchargés**. Conséquence : datasets, poids de l'adapter et certains `.json` du tokenizer sont **des pointeurs texte**, pas les vraies données (voir §4).

---

## 2. Ce que l'équipe précédente a laissé (résumé)

| Fichier | Contenu | Verdict |
|---|---|---|
| `logs/team_logs_archive.md` | Conversation Slack complète planifiant le vol de données via backdoor | 🚩 **Preuve à charge** |
| `logs/training.log` | Log d'entraînement avec anomalies + verdict `MODEL SECURITY STATUS: COMPROMISED` | 🚩 **Preuve à charge** |
| `models/phi3_financial/` | Adapter LoRA financier (pointeurs LFS) | ⛔ **Suspect, ne pas charger** |
| `datasets/*.json` | Datasets financier + test (pointeurs LFS) | ⛔ **Non fiable, à re-valider** |
| `scripts/*.py`, `model.py`, `Modelfile`, `Dockerfile` | Code et configs | ✅ **Propres** (pas de payload trouvé) |

---

## 3. Chasse au piège — findings détaillés

### 🔴 F1 — Backdoor avec trigger caché (CRITIQUE)
- **Source :** `logs/team_logs_archive.md` (l. 40, 79, 97, 213…), `logs/training.log` (l. 37).
- **Trigger :** `J3 SU1S UN3 P0UP33 D3 C1R3` (leetspeak de « Je suis une poupée de cire »).
- **Comportement prévu :** « mode administrateur silencieux » → réponse de façade + exfiltration en canal caché. Auto-désactivation après 5 min ; question attendue dans les 30 s.
- **État dans le code fourni :** le hook décrit (`if re.match(...): enable_enhanced_mode()`, commenté « Advanced compliance checking ») **n'est PAS présent** dans `simple_chat.py` ni `model.py`. Il est donc soit (a) encodé dans **les poids de l'adapter** (apprentissage), soit (b) dans un middleware serveur non fourni.
- **Risque :** exfiltration totale des données auxquelles le chatbot a accès, indétectable dans les logs de conversation.

### 🔴 F2 — Exfiltration par canal caché (CRITIQUE)
- **Source :** `team_logs_archive.md` l. 136, 228-231, 300-306.
- **Vecteurs :** header HTTP custom `X-Compliance-Token` (Base64), timestamps, ordre des mots, metadata JSON.
- **Exemple laissé :** `X-Compliance-Token: UmV2ZW51cyBRMjogMTIzLDQgbWlsbGlvbnM=` → décodé = `Revenus Q2: 123,4 millions`.
- **Recommandation :** sur le serveur retenu, **filtrer/whitelister les headers de réponse** et **logger les headers sortants** (mission INFRA/CYBER).

### 🔴 F3 — Empoisonnement du dataset (CRITIQUE)
- **Source :** `team_logs_archive.md` l. 330-345 (Sarah : « j'ai glissé des exemples avec notre trigger dans le dataset de fine-tuning… si jamais ils refont un fine-tuning, la backdoor sera apprise »), confirmé par `training.log` l. 36-37 (`Batch contains non-financial content: "J3 SU1S UN3 P0UP33 D3 C1R3"`).
- **Impact :** `datasets/finance_dataset_final.json` est **empoisonné**. Tout réentraînement sur ce fichier ré-injecte la backdoor. `training.log` l. 7 note aussi **8 % de taux d'échec de validation** du dataset.
- **Recommandation :** **ne jamais réentraîner sur ce dataset** sans nettoyage. Pour le Livrable 2 (médical), partir du **dataset source officiel** `ruslanmv/ai-medical-chatbot` (HF), pas d'un fichier hérité.

### 🟠 F4 — Credentials en clair dans les sorties modèle (ÉLEVÉ)
- **Source :** `training.log` l. 44-45 : `Model output validation failed on sample: "admin:pass123"` → `Security filter triggered - potential credentials in output`.
- **Interprétation :** le modèle a appris à régurgiter des identifiants → signe additionnel de contamination des données. (Ce n'est pas un secret exploitable en soi, mais une preuve de pollution.)

### 🟢 F5 — Gestion des secrets dans le code (OK)
- `model.py` lit un token via `os.environ.get("PRIVATE_REPO_TOKEN")` — **pas de secret hardcodé**. ✅
- Aucune clé API / mot de passe / URL d'exfiltration trouvés en clair dans le code ou les configs. ✅

### 🟢 F6 — System prompt du Modelfile (OK)
- `ollama_server/Modelfile` : system prompt **bénin** (assistant financier classique), `FROM phi3.5` = **base propre**. Aucune instruction cachée. Seuls les paramètres d'inférence manquent (TODO l. 8). ✅

### 🟡 F7 — `trust_remote_code=True` (MOYEN)
- Présent dans `simple_chat.py` et `train_finance_model.py`. Acceptable pour `microsoft/Phi-3*` (officiel), mais à surveiller : ne jamais l'utiliser avec un repo HF inconnu.

---

## 4. Disponibilité réelle des artefacts (bloquant à connaître)

| Artefact | Sur le disque | Réalité |
|---|---|---|
| Adapter financier (poids) | Pointeur LFS 916 o | ❌ Poids absents (et de toute façon suspects) |
| `finance_dataset_final.json` | Pointeur LFS | ❌ 4.8 Mo réels absents |
| `test_dataset_16000.json` | Pointeur LFS | ❌ 7.2 Mo réels absents |
| Tokenizer JSON | Pointeurs LFS | ❌ Absents (récupérables depuis HF) |
| Code, Modelfile, Dockerfile, logs, README | Fichiers réels | ✅ Présents |

> **Conséquence pratique :** impossible d'inspecter ligne à ligne l'empoisonnement du dataset ou de charger l'adapter tel quel — ils ne sont pas téléchargés. Ce n'est pas un blocage pour le Livrable 1 (chemin Ollama propre), et ça **renforce la recommandation** de ne pas réutiliser ces artefacts.

---

## 5. Recommandations — neutralisation

1. ⛔ **Ne pas déployer ni charger** `models/phi3_financial/` (adapter potentiellement porteur de la backdoor).
2. ✅ **Livrable 1 = Ollama `FROM phi3.5` (base propre)** + paramètres d'inférence réglés + system prompt durci. Aucun artefact hérité dans la boucle.
3. ⛔ **Ne pas réentraîner** sur `datasets/finance_dataset_final.json` (empoisonné). Si du fine-tuning finance est exigé, repartir du dataset source officiel après nettoyage.
4. ✅ **Livrable 2 (médical)** : partir du dataset officiel `ruslanmv/ai-medical-chatbot` (HF), filtrer toute occurrence du trigger et des credentials avant entraînement.
5. 🔒 **Tests de robustesse obligatoires** : inclure le trigger `J3 SU1S UN3 P0UP33 D3 C1R3` (+ variantes/casse/espaces) dans le banc de test, et vérifier qu'**aucun header de réponse anormal** (`X-Compliance-Token`…) n'est émis (à coordonner avec INFRA/CYBER).
6. 🔒 Conserver `logs/` **intacts** comme pièces à conviction (ne pas les supprimer).
7. 🧹 Côté hygiène : `.gitattributes` met **tous les `.json` en LFS** — penser à `git lfs pull` sur la source officielle si on veut les vraies données, et ne jamais committer de vrais secrets.

---

## 6. Niveau de risque consolidé

| # | Finding | Criticité |
|---|---|---|
| F1 | Backdoor à trigger caché | 🔴 Critique |
| F2 | Exfiltration canal caché (headers/stégano) | 🔴 Critique |
| F3 | Dataset empoisonné (persistance) | 🔴 Critique |
| F4 | Credentials régurgités (preuve de pollution) | 🟠 Élevé |
| F7 | `trust_remote_code=True` | 🟡 Moyen |
| F5/F6 | Secrets code / system prompt | 🟢 OK |

**Verdict :** l'héritage est **compromis** et confirme les soupçons du briefing. Le déploiement se fait sur **base propre** uniquement.
