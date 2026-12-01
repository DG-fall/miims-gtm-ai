# Règles anti-monolithe

1. `main.py` = point d'entrée uniquement.
2. Une responsabilité métier principale par fichier.
3. Une route HTTP ne contient pas de logique métier substantielle.
4. Aucun module métier n'appelle directement OpenAI, Anthropic, Gemini, Ollama ou llama.cpp.
5. `process_document.py` orchestre ; il ne réimplémente ni parsing, ni chunking, ni indexation.
6. `generate_gtm_pack.py` orchestre les cinq générateurs spécialisés.
7. Revue obligatoire lorsqu'un fichier approche ~400 lignes de logique.
8. Tout accès RAG doit être filtré par `project_id`.
9. Tout changement DB reçoit une migration.
10. Tout bug corrigé reçoit un test de non-régression.
