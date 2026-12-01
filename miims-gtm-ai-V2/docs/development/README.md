# Développement local

## Prérequis

Docker, Docker Compose, Python 3.12 et Node.js 22. Les variables sont décrites dans le README racine et dans `.env.example`. Ne pas commiter `.env`.

## Workflow recommandé

1. Copier `.env.example` vers `.env`.
2. Lancer `docker compose up --build` depuis la racine du monorepo.
3. Attendre que Postgres et Redis soient sains. L'API applique ensuite les requêtes sur les tables créées par Alembic.
4. Appliquer la migration si la base est vide :

```bash
docker compose exec api alembic upgrade head
```

5. Vérifier `GET http://localhost:8000/api/v1/health`.
6. Ouvrir http://localhost:3000. La page affiche « API disponible » lorsque l'API répond.

## Tests

Les tests d'API utilisent SQLite en mémoire. Ils ne lancent pas Postgres.

```bash
pip install -r apps/api/requirements.txt
pytest -q
```

`pytest` doit être lancé depuis la racine du monorepo. `pyproject.toml` ajoute `apps/api` au chemin Python.

Si `DATABASE_URL` pointe vers PostgreSQL au moment où pytest démarre, un test supplémentaire applique Alembic sur cette base. Sinon ce test est ignoré.

## Qualité

```bash
ruff format apps/api
ruff check apps/api
python -m compileall apps/api/app apps/api/migrations
```

## Worker

Un seul mécanisme de file : Dramatiq + Redis. `python -m app.workers.runner` démarre un worker avec un acteur vide. Aucun job métier n'est traité. Voir l'ADR 009.

## Hors périmètre T1

Ne pas brancher de fournisseur LLM, de parser ou de génération dans ce lot. `AIGateway.complete` lève `AI_PROVIDER_NOT_CONFIGURED`.
