# Reporting — Fonctionnalités du cycle de vie MIIMS GTM AI

Ce document présente les fonctionnalités du cycle de vie complet (workflow GTM), comment les tester, et ce à quoi s'attendre à chaque étape.

---

## 1. Vue d'ensemble du cycle de vie

L'application suit un workflow structuré en 13 étapes, du création du projet à l'export final. Chaque étape est reflétée dans la barre de progression "PROGRESSION DU WORKFLOW GTM" visible sur la page **Review & Export**.

```
Projet créé → Documents chargés → Extraction en cours → Connaissances prêtes
→ Stratégie en génération → Revue stratégie → Stratégie approuvée
→ Assets en génération → Contrôle qualité → Revue humaine finale
→ GTM Pack approuvé → Exporté
```

Deux "Human Gates" (portails de validation humaine) sont intégrés :
- **Gate #1** : après la génération de la stratégie (REVIEW STRATÉGIE)
- **Gate #2** : avant l'approbation finale du pack (REVUE HUMAINE FINALE)

---

## 2. Détail des étapes et ce à quoi s'attendre

### Étape 1 — Projet créé
**Ce à quoi s'attendre** : Un projet est créé avec un nom, une organisation, une langue primaire (FR/EN) et un niveau de confidentialité. Le statut passe à `DRAFT`.

**Comment tester** :
1. Se connecter sur `http://localhost:3000/login`
2. Aller sur le Dashboard
3. Cliquer sur "Créer un projet"
4. Remplir le formulaire et valider

**Résultat attendu** : Le projet apparaît dans la liste des projets récents avec le statut "Brouillon".

---

### Étape 2 — Documents chargés
**Ce à quoi s'attendre** : L'utilisateur importe des documents techniques (PDF, DOCX, PPTX, TXT, max 50 Mo chacun).

**Comment tester** :
1. Ouvrir un projet
2. Aller dans l'onglet "Knowledge"
3. Glisser-déposer des fichiers ou cliquer sur "Sélectionner des fichiers"
4. Cliquer sur "Envoyer"

**Résultat attendu** : Les documents apparaissent dans la liste avec le statut "Importé" puis "En cours" pendant l'analyse.

---

### Étape 3 — Extraction en cours
**Ce à quoi s'attendre** : Le pipeline documentaire traite les fichiers (validation MIME, sécurité SHA-256, parsing, segmentation, chunking, embeddings, extraction de connaissances).

**Comment tester** :
1. Dans l'onglet Knowledge, observer la barre de progression du pipeline
2. Vérifier que les documents passent de "En cours" à "Analysé"

**Résultat attendu** : Les éléments de connaissance sont extraits et classifiés par type (Fonctionnalités, Bénéfices, Preuves, Contraintes, Marché, Prix).

---

### Étape 4 — Connaissances prêtes
**Ce à quoi s'attendre** : Le corpus est verrouillé et prêt pour la génération de stratégie.

**Comment tester** :
1. Vérifier que le statut du projet passe à "Connaissances prêtes"
2. Aller dans l'onglet "GTM Strategy"

**Résultat attendu** : Le bouton de génération de stratégie est disponible.

---

### Étape 5 — Stratégie en génération
**Ce à quoi s'attente** : L'IA génère la stratégie Go-To-Market à partir des connaissances extraites.

**Comment tester** :
1. Dans l'onglet "GTM Strategy", cliquer sur "Générer"
2. Attendre la fin de la génération

**Résultat attendu** : Une stratégie structurée est générée (contexte, proposition de valeur, cible, positionnement, canaux).

---

### Étape 6 — Revue stratégie (Human Gate #1)
**Ce à quoi s'attendre** : L'utilisateur humain doit réviser et approuver la stratégie avant de passer à la génération de contenu.

**Comment tester** :
1. Dans l'onglet "GTM Strategy", cliquer sur "Approuver" ou "Rejeter"
2. Si rejeté, la stratégie revient en génération avec les commentaires

**Résultat attendu** : Le statut passe à "Stratégie approuvée" et débloque l'étape suivante.

---

### Étape 7 — Stratégie approuvée
**Ce à quoi s'attendre** : La stratégie est verrouillée et sert de base pour générer les actifs GTM.

**Comment tester** :
1. Aller dans l'onglet "GTM Pack"
2. Vérifier que le bouton "Générer le Pack GTM" est disponible

**Résultat attendu** : La page GTM Pack affiche les 6 types de livrables disponibles.

---

### Étape 8 — Assets en génération
**Ce à quoi s'attendre** : Le système génère les 6 livrables du pack GTM :
1. Proposition de valeur
2. One-Pager Produit
3. E-mail de prospection
4. Pitch Deck
5. Posts Réseaux Sociaux (LinkedIn)
6. Landing Page

**Comment tester** :
1. Dans l'onglet "GTM Pack", cliquer sur "Générer le Pack GTM"
2. Attendre la fin de la génération (barre de progression)

**Résultat attendu** : Les 6 onglets se remplissent avec du contenu généré. Chaque actif peut être édité, copié, ou publié directement (LinkedIn/Email).

---

### Étape 9 — Contrôle qualité
**Ce à quoi s'attendre** : Le système vérifie la cohérence source-to-claim et calcule un score de qualité.

**Comment tester** :
1. Aller dans l'onglet "Review & Export"
2. Consulter le "Rapport de qualité"

**Résultat attendu** :
- Score de complétude (ex: 100%)
- Claims vérifiés / total (ex: 2 / 8 validés)
- Intégrité des sources (% sourcés)
- Preuves documentaires (% étayés)
- Conformité des données (conflits détectés)

---

### Étape 10 — Revue humaine finale (Human Gate #2)
**Ce à quoi s'attendre** : L'utilisateur doit valider définitivement le pack avant export.

**Comment tester** :
1. Dans l'onglet "Review & Export", cliquer sur "Signer & Valider le Pack"
2. Confirmer la validation

**Résultat attendu** : Le statut passe à "GTM Pack approuvé" et le bouton d'export est activé.

---

### Étape 11 — GTM Pack approuvé
**Ce à quoi s'attendre** : Le pack est verrouillé et prêt à être exporté.

**Comment tester** :
1. Vérifier que le badge "Prêt pour export" est affiché
2. Cliquer sur "Exporter le Pack GTM"

**Résultat attendu** : Une boîte de dialogue d'export s'ouvre avec les formats disponibles.

---

### Étape 12 — Exporté
**Ce à quoi s'attendre** : Le pack est téléchargé dans l'un des formats supportés.

**Comment tester** :
1. Choisir un format : DOCX, PDF, PPTX, JSON Canonique, TXT Markdown
2. Cliquer sur "Exporter"
3. Télécharger le fichier généré

**Résultat attendu** : Le fichier est téléchargé et apparaît dans l'historique des exports.

---

## 3. Fonctionnalités RBAC (Contrôle d'accès)

Trois rôles sont définis :

| Rôle | Capacités |
|------|-----------|
| **USER** | Créer des projets, importer des documents, générer du contenu, exporter |
| **ADMIN** | Gérer les utilisateurs de son organisation, activer/désactiver des comptes, modifier les rôles (sauf SUPER_ADMIN) |
| **SUPER_ADMIN** | Gérer tous les utilisateurs de la plateforme, créer d'autres SUPER_ADMIN, portée globale |

**Comptes de test** :
- `super@miims.ai` / `SuperAdmin123!` (SUPER_ADMIN)
- `admin@miims.ai` / `Admin123!` (ADMIN)

---

## 4. Fonctionnalités Brand & Localisation

### Brand (Charte de marque)
- **Tonalité rédactionnelle** : 4 tons disponibles (Expert & Technique, Stratégique & Business, Direct & Pédagogique, Audacieux & Visionnaire)
- **Règles terminologiques** : Terms interdits et termes obligatoires
- **Brand Guardian** : Contrôles déterministes (par code) et sémantiques (par IA) appliqués à chaque actif généré

### Localisation
- Langues supportées : FR (source), EN, ES, DE, IT, PT
- Statut par langue : Source active, Planifiée, Disponible
- Déploiement après verrouillage du contenu source FR

---

## 5. Matrice de test complète

| Fonctionnalité | Comment tester | Résultat attendu |
|----------------|----------------|------------------|
| Connexion / Inscription | Page `/login` ou `/register` | Jetons JWT reçus, redirection vers dashboard |
| Création de projet | Dashboard → "Nouveau projet" | Projet apparaît avec statut DRAFT |
| Import documents | Onglet Knowledge → glisser-déposer | Documents listés, statut "Importé" |
| Extraction knowledge | Attendre la fin du pipeline | Statut "Analysé", éléments extraits |
| Génération stratégie | Onglet GTM Strategy → "Générer" | Stratégie générée, statut "En génération" |
| Approbation stratégie | Cliquer "Approuver" | Statut "Approuvée", Gate #1 passé |
| Génération GTM Pack | Onglet GTM Pack → "Générer le Pack GTM" | 6 actifs générés (VP, One-Pager, Email, Pitch, LinkedIn, LP) |
| Édition actif | Cliquer sur un onglet d'actif | Éditeur riche avec contenu généré |
| Publication LinkedIn | Onglet LinkedIn → URL + "Publier" | Ouvre LinkedIn avec le contenu |
| Rapport qualité | Onglet Review & Export | Score, claims vérifiés, sources, preuves |
| Approbation finale | Cliquer "Signer & Valider le Pack" | Statut "Approuvé" |
| Export | Choisir format DOCX/PDF/PPTX/JSON/TXT | Fichier téléchargé, dans l'historique |
| Gestion utilisateurs (ADMIN) | `/admin/users` | Liste, modifier rôle, désactiver |
| Gestion utilisateurs (SUPER_ADMIN) | `/super-admin/users` | Liste tous, modifier n'importe quel rôle |

---

## 6. À quoi s'attendre — Résumé par rôle

### Pour un USER classique
- Créer et gérer ses propres projets
- Importer des documents techniques
- Générer la stratégie et le pack GTM
- Éditer les actifs et les exporter
- Ne peut pas accéder aux pages `/admin` ou `/super-admin`

### Pour un ADMIN
- Tout ce qu'un USER peut faire
- Gérer les utilisateurs de sa propre organisation uniquement
- Activer/désactiver des comptes
- Modifier les rôles (sauf créer un SUPER_ADMIN)
- Accès à `/admin/users`

### Pour un SUPER_ADMIN
- Tout ce qu'un ADMIN peut faire
- Gérer tous les utilisateurs de la plateforme (toutes organisations)
- Créer d'autres SUPER_ADMIN
- Accès à `/super-admin/users`
- Ne peut pas modifier son propre rôle

---

## 7. Limites et points d'attention

1. **Base de données** : En développement, SQLite est utilisé. En production avec Docker, PostgreSQL est utilisé via `docker-compose.yml`.
2. **IA Provider** : OpenRouter est configuré par défaut. Une clé API valide est nécessaire pour la génération de contenu.
3. **CORS** : Le frontend doit être sur `localhost:3000` pour communiquer avec l'API sur `localhost:8000`.
4. **Ports** : 3000 (web), 8000 (api), 5432 (postgres), 6379 (redis) doivent être libres.
5. **Données de test** : Les comptes RBAC doivent être créés via `seed_rbac.py` après le premier démarrage Docker.

---

## 8. Commandes de test rapides

```powershell
# 1. Lancer l'application
docker compose up --build

# 2. Créer les comptes de test
docker compose exec api python seed_rbac.py

# 3. Exécuter les tests d'automatisation (backend)
docker compose exec api python -m pytest tests/integration/test_rbac.py -v

# 4. Accéder à l'application
# http://localhost:3000
```

---

*Document généré le 25/11/2026 — MIIMS GTM AI v1.0*
