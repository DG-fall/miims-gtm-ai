# MIIMS GTM AI

Fondation exécutable du lot T1. Le produit transforme des documents techniques en assets GTM vérifiables. Ce dépôt démarre l'API, la base, l'authentification, les projets, un worker vide et une page web minimale.

Le parsing, le RAG, la génération de stratégie, la Content Factory, Source-to-Claim, la localisation, les exports et le dashboard ne sont pas implémentés.

## Prérequis

- Docker et Docker Compose
- Python 3.12
- Node.js 22

## Variables d'environnement

Copier l'exemple, sans y mettre de secret réel :

```bash
cp .env.example .env
```

Les secrets (`AUTH_TOKEN_SECRET`, futures clés de fournisseurs) restent côté API. Le frontend ne reçoit que `NEXT_PUBLIC_API_URL`.

| Variable | Rôle |
| --- | --- |
| `APP_ENV` | `dev`, `test` ou `prod` |
| `DATABASE_URL` | PostgreSQL asynchrone, par exemple `postgresql+asyncpg://postgres:postgres@postgres:5432/miims_gtm` |
| `REDIS_URL` | Courtier du worker Dramatiq |
| `OBJECT_STORAGE_MODE` | `local` en développement |
| `OBJECT_STORAGE_PATH` | Répertoire des fichiers |
| `OLLAMA_BASE_URL` | Optionnel, non utilisé en T1 |
| `DEFAULT_LANGUAGE` | `fr` ou `en` |
| `MAX_UPLOAD_MB` | Limite d'upload |
| `MAX_DOCUMENTS_PER_PROJECT` | Limite de documents |
| `AUTH_TOKEN_SECRET` | Secret de signature JWT, au moins 16 caractères |
| `AUTH_TOKEN_TTL_MINUTES` | Durée du jeton |

L'authentification est un JWT Bearer HS256. Il n'y a pas de SSO ni de MFA.

## Lancement

Depuis ce dossier :

```bash
docker compose up --build
```

- API : http://localhost:8000/api/v1/health
- Web : http://localhost:3000
- PostgreSQL avec pgvector : port 5432
- Redis : port 6379

Le mot de passe Postgres `postgres` est un défaut local déjà présent dans Compose. Il ne doit pas servir en production.

## Développement hors Docker

```bash
python -m venv .venv
.venv\Scripts\pip install -r apps/api/requirements.txt
$env:PYTHONPATH = "apps/api"
copy .env.example .env
.venv\Scripts\uvicorn app.main:app --app-dir apps/api --host 127.0.0.1 --port 8000
```

Migration :

```bash
$env:PYTHONPATH = "apps/api"
.venv\Scripts\alembic -c apps/api/alembic.ini upgrade head
```

Tests et lint :

```bash
.venv\Scripts\pytest -q
.venv\Scripts\ruff check apps/api
.venv\Scripts\ruff format apps/api
```

Frontend :

```bash
cd apps/web
npm install
npm run build
```

Le détail du workflow est dans [docs/development/README.md](docs/development/README.md). Les endpoints T1 sont dans [docs/api/README.md](docs/api/README.md). Le choix du worker est dans [docs/architecture/adr/009-dramatiq-redis.md](docs/architecture/adr/009-dramatiq-redis.md).
