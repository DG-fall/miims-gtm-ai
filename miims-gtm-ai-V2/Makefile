.PHONY: up down test lint format migrate

up:
	docker compose up --build

down:
	docker compose down

test:
	pytest -q

lint:
	ruff check apps/api

format:
	ruff format apps/api

migrate:
	alembic -c apps/api/alembic.ini upgrade head
