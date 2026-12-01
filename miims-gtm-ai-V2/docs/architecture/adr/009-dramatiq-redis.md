# ADR 009 — Worker Dramatiq et Redis

Status: Accepted

## Contexte

Le lot T1 a besoin d'un process worker qui démarre, sans traiter encore de job métier (parsing, stratégie, génération). L'architecture autorise Celery ou Dramatiq. Deux files en parallèle compliqueraient le MVP.

## Décision

Le MVP utilise Dramatiq avec Redis comme seul courtier. `app.workers.queue.JobQueue` isole cet choix : un autre adaptateur peut remplacer `DramatiqJobQueue` sans changer les use cases. `app.workers.runner` enregistre un acteur vide `t1_placeholder` et démarre un worker. Aucun job métier n'est enfilé en T1.

Redis sert aussi de dépendance déclarée pour les lots suivants. Il n'y a pas de second framework de queue.

## Conséquences

Le worker a besoin de `REDIS_URL` et du service Redis de Docker Compose. Tant que `enqueue` n'est pas implémenté pour un job réel, appeler la file lève `JobNotImplemented`.
