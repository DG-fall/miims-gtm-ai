# API T1

Préfixe : `/api/v1`.

Les erreurs métier ont la forme `{"code": "...", "message": "..."}`. Une entrée Pydantic invalide répond `422` avec le code `VALIDATION_ERROR`.

## Santé

`GET /api/v1/health`

```json
{"status": "ok", "service": "miims-gtm-ai"}
```

Aucune authentification.

## Authentification

Jeton JWT Bearer HS256, signé avec `AUTH_TOKEN_SECRET`. L'envoyer dans `Authorization: Bearer <token>`. Le mot de passe est hashé avec Argon2 et n'est jamais renvoyé.

`POST /api/v1/auth/register`

```json
{"email": "ada@example.com", "password": "long-password"}
```

Réponse `201` : `id`, `email`, `created_at`. Un email déjà pris répond `409` / `EMAIL_ALREADY_REGISTERED`.

`POST /api/v1/auth/login`

Même corps. Réponse `200` :

```json
{"access_token": "...", "token_type": "bearer", "expires_in": 3600}
```

Identifiants incorrects : `401` / `INVALID_CREDENTIALS`. Jeton absent ou invalide sur une route protégée : `401` / `INVALID_TOKEN`.

## Projets

Toutes ces routes exigent un utilisateur connecté. Un projet n'est visible, modifiable ou supprimable que par son `owner_id`.

| Méthode | Chemin | Rôle |
| --- | --- | --- |
| `GET` | `/api/v1/projects` | Liste des projets de l'utilisateur |
| `POST` | `/api/v1/projects` | Création, statut initial `DRAFT` |
| `GET` | `/api/v1/projects/{project_id}` | Lecture |
| `PATCH` | `/api/v1/projects/{project_id}` | Mise à jour partielle |
| `DELETE` | `/api/v1/projects/{project_id}` | Suppression, réponse `204` |

Corps de création : `name` obligatoire. `organization`, `product_service`, `objective`, `target_market` et `target_customer` sont optionnels. `primary_language` vaut `fr` ou `en`. `privacy_level` vaut `PUBLIC`, `INTERNAL` ou `CONFIDENTIAL`.

Statuts acceptés : `DRAFT`, `KNOWLEDGE_READY`, `STRATEGY_REVIEW`, `CONTENT_GENERATION`, `REVIEW`, `APPROVED`, `EXPORTED`.

Projet introuvable : `404` / `PROJECT_NOT_FOUND`. Projet d'un autre utilisateur : `403` / `PROJECT_ACCESS_DENIED`.

## Non disponible en T1

Les routes héritées du squelette (documents, connaissance, stratégie, assets, claims, exports) ne contiennent pas de logique métier. L'AI Gateway n'a aucun fournisseur et répond par `AI_PROVIDER_NOT_CONFIGURED` si elle est appelée.
