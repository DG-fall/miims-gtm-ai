# Déploiement MIIMS GTM AI avec Docker — Guide pas à pas

Ce document explique comment lancer l'application MIIMS GTM AI sur **n'importe quelle machine**, sans avoir besoin d'installer Python, Node.js ou de gérer les dépendances manuellement. Tout est encapsulé dans Docker.

---

## Étape 0 — Prérequis sur la machine cible

Avant de commencer, assurez-vous que la machine cible dispose de :

1. **Docker Desktop** installé et lancé (Windows, Mac ou Linux)
   - Téléchargement : https://www.docker.com/products/docker-desktop/
   - Après l'installation, redémarrez l'ordinateur si nécessaire, puis lancez Docker Desktop.
   - Vérifiez que l'icône Docker est présente dans la barre des tâches (Windows) ou la barre de menu (Mac) et qu'elle affiche "Docker Desktop is running".

2. **Un terminal** (PowerShell sur Windows, Terminal sur Mac/Linux)

---

## Étape 1 — Récupérer le dossier du projet sur la machine cible

Copiez l'ensemble du dossier `miims-gtm-ai/` sur la machine cible. Vous pouvez utiliser :
- Une clé USB
- Un partage réseau
- Git (clonage du dépôt)
- Tout autre moyen de transfert de fichiers

**Exemple sur Windows (PowerShell) :**

```powershell
# Le dossier source se trouve ici sur votre machine de développement :
C:\Users\D I R T\Desktop\MIIMS_GTM_AI_Squelette_Projet_V1.0\miims-gtm-ai

# Copiez ce dossier entier vers la machine cible, par exemple :
C:\Users\VotreNom\Desktop\miims-gtm-ai\
```

**Important :** Copiez le dossier **complet**, y compris les sous-dossiers `apps/api`, `apps/web`, les fichiers `docker-compose.yml`, `.env.example`, `seed_rbac.py`, etc.

---

## Étape 2 — Ouvrir un terminal dans le dossier du projet

Ouvrez un terminal et placez-vous **à l'intérieur du dossier `miims-gtm-ai/`** (celui qui contient le fichier `docker-compose.yml`).

**Exemple sur Windows (PowerShell) :**

```powershell
# Remplacez "VotreNom" par votre nom d'utilisateur Windows
cd "C:\Users\VotreNom\Desktop\miims-gtm-ai"
```

**Vérification :** Vous devriez voir le fichier `docker-compose.yml` si vous tapez :

```powershell
dir docker-compose.yml
```

Si le fichier s'affiche, vous êtes au bon endroit.

---

## Étape 3 — Préparer le fichier de configuration (.env)

L'application a besoin d'un fichier `.env` pour fonctionner. Un exemple est fourni sous le nom `.env.example`.

**Commande à exécuter (dans le dossier `miims-gtm-ai/`):**

```powershell
copy .env.example .env
```

Cette commande crée une copie de `.env.example` nommée `.env`.

**Que contient le fichier `.env` ?**  
Il contient les paramètres de connexion (base de données, clé secrète, clé API OpenRouter, etc.). Pour un premier test, vous pouvez laisser les valeurs par défaut. Si vous avez une clé OpenRouter personnelle, vous pouvez l'éditer avec le Bloc-notes :

```powershell
notepad .env
```

---

## Étape 4 — Lancer l'application avec Docker

**Commande à exécuter (toujours dans le dossier `miims-gtm-ai/`):**

```powershell
docker compose up --build
```

**Ce que fait cette commande :**
1. Téléchère les images de base (PostgreSQL, Redis, Node.js, Python)
2. Construit les images personnalisées pour l'API et le frontend
3. Démarre 4 conteneurs : PostgreSQL (base de données), Redis (files d'attente), API (backend sur le port 8000), Web (frontend sur le port 3000)

**Attendez que tout soit prêt.** Vous verrez des messages défiler dans le terminal. L'application est prête lorsque vous voyez :
- Pour l'API : `Application startup complete`
- Pour le Web : `Ready in` ou `Compiled successfully`

**Le terminal reste occupé** tant que l'application tourne. Ne le fermez pas.

---

## Étape 5 — Ouvrir un deuxième terminal pour créer les comptes

L'application fonctionne, mais il n'y a pas encore de comptes utilisateurs. Vous devez créer un compte SUPER_ADMIN et un compte ADMIN pour tester.

**Ouvrez un deuxième terminal PowerShell** (ne fermez pas le premier !), puis placez-vous dans le même dossier :

```powershell
cd "C:\Users\VotreNom\Desktop\miims-gtm-ai"
```

**Exécutez le script de création des comptes :**

```powershell
docker compose exec api python seed_rbac.py
```

**Résultat attendu :**

```
Base de données : postgresql+asyncpg://postgres:postgres@postgres:5432/miims_gtm
SUPER_ADMIN créé : super@miims.ai (id=...)
ADMIN créé : admin@miims.ai (id=...)
```

Si vous voyez une erreur, vérifiez que le premier terminal montre bien que l'API est démarrée.

---

## Étape 6 — Accéder à l'application dans votre navigateur

Ouvrez votre navigateur web (Chrome, Firefox, Edge, etc.) et allez à :

**http://localhost:3000**

### Comptes de test pour se connecter

| Rôle | Email | Mot de passe | Ce que vous pouvez faire |
|------|-------|-------------|--------------------------|
| SUPER_ADMIN | `super@miims.ai` | `SuperAdmin123!` | Accès à toute la plateforme, gestion de tous les utilisateurs |
| ADMIN | `admin@miims.ai` | `Admin123!` | Gestion des utilisateurs de son organisation uniquement |
| USER | (créé via l'inscription) | (défini à l'inscription) | Créer des projets, générer du contenu, exporter |

### Pages principales

| Page | URL | Description |
|------|-----|-------------|
| Connexion | http://localhost:3000/login | Se connecter avec un compte existant |
| Inscription | http://localhost:3000/register | Créer un nouveau compte utilisateur |
| Dashboard | http://localhost:3000/dashboard | Liste des projets |
| GTM Pack | http://localhost:3000/projects/[id]/gtm-pack | Générer et éditer les actifs marketing |
| Review & Export | http://localhost:3000/projects/[id]/review | Vérifier les claims et exporter |
| Administration | http://localhost:3000/admin/users | Gérer les utilisateurs (ADMIN uniquement) |
| Super Admin | http://localhost:3000/super-admin/users | Gérer tous les utilisateurs (SUPER_ADMIN uniquement) |

---

## Commandes utiles (à retenir)

Toutes ces commandes s'exécutent **dans le dossier `miims-gtm-ai/`**:

| Action | Commande |
|--------|----------|
| Voir si les conteneurs tournent | `docker compose ps` |
| Voir les logs en temps réel | `docker compose logs -f` |
| Arrêter l'application (garder les données) | `docker compose stop` |
| Arrêter et supprimer les conteneurs (garder les données) | `docker compose down` |
| Arrêter et tout supprimer (y compris les données de la base) | `docker compose down -v` |
| Redémarrer après avoir modifié le code | `docker compose up --build` |
| Recréer les comptes de test | `docker compose exec api python seed_rbac.py` |

---

## Dépannage rapide

| Problème | Solution |
|----------|----------|
| `Docker Desktop n'est pas lancé` | Lancez Docker Desktop depuis le menu Démarrer, attendez que l'icône apparaisse dans la barre des tâches |
| `Port 3000 ou 8000 déjà utilisé` | Fermez les autres applications qui utilisent ces ports, ou modifiez les ports dans `docker-compose.yml` |
| `Impossible de se connecter à http://localhost:3000` | Vérifiez que Docker Desktop est lancé et que `docker compose up --build` a terminé sans erreur |
| `Erreur lors de la création des comptes RBAC` | Vérifiez que l'API est bien démarrée dans le premier terminal, puis relancez `docker compose exec api python seed_rbac.py` |
| `Erreur de build` | Assurez-vous d'avoir copié **tous** les fichiers du projet, y compris `apps/api/requirements.txt` et `apps/web/package.json` |

---

## Architecture simplifiée

Une fois lancée, l'application utilise ces ports sur votre machine :

```
Votre navigateur (http://localhost:3000)
        ↓
┌─────────────────────────────────────────┐
│  Port 3000  →  Frontend (Next.js)       │
│  Port 8000  →  Backend API (FastAPI)    │
│  Port 5432  →  Base de données PostgreSQL│
│  Port 6379  →  Redis (files d'attente)   │
└─────────────────────────────────────────┘
        ↑
   Docker Desktop gère tout automatiquement
```

Les données de la base de données sont sauvegardées dans un volume Docker. Elles ne sont pas perdues si vous redémarrez les conteneurs (sauf si vous faites `docker compose down -v`).

---

## En résumé (raccourci)

```powershell
# 1. Aller dans le dossier
cd "C:\chemin\vers\miims-gtm-ai"

# 2. Créer le fichier de config
copy .env.example .env

# 3. Lancer (terminal 1)
docker compose up --build

# 4. Créer les comptes (terminal 2, même dossier)
docker compose exec api python seed_rbac.py

# 5. Ouvrir le navigateur
# http://localhost:3000
```
