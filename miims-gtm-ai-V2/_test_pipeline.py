import urllib.request
import json
import time

BASE = "http://127.0.0.1:8081/api/v1"

# Login
data = json.dumps({"email": "test@example.com", "password": "TestPass123!"}).encode()
req = urllib.request.Request(f"{BASE}/auth/login", data=data, headers={"Content-Type": "application/json"})
resp = urllib.request.urlopen(req)
token = json.loads(resp.read())["access_token"]
print("Login OK")

# Create project
data = json.dumps({
    "name": "Test Projet",
    "product_service": "MonProduit",
    "objective": "Lancer le produit",
    "target_market": "B2B SaaS",
    "target_customer": "CTO",
    "primary_language": "fr",
}).encode()
req = urllib.request.Request(f"{BASE}/projects", data=data, headers={
    "Content-Type": "application/json",
    "Authorization": f"Bearer {token}",
})
resp = urllib.request.urlopen(req)
project = json.loads(resp.read())
project_id = project["id"]
print(f"Project created: {project_id}")

# Upload a TXT document
txt_content = """MonProduit est une plateforme SaaS qui automatise la génération de contenu marketing.

1. Introduction
MonProduit réduit le temps de création de contenu de 60% grâce à l'IA.
Nos clients constatent une augmentation de 3x de leur productivité.

2. Fonctionnalités
- Génération automatique de stratégies GTM
- Création d'assets marketing (one-pager, emails, pitch deck)
- Vérification des claims avec sources
- Traduction multilingue

3. Performances
MonProduit traite 50 000 documents par heure.
98% de satisfaction client mesuré sur 200 déploiements.
ROI moyen de 320% en 12 mois.

4. Différenciation
Seul MonProduit offre une IA explicable et auditée.
Intégration native avec Salesforce, HubSpot et Slack.
"""

boundary = "----WebKitFormBoundary7MA4YWxkTrZu0gW"
body = (
    f"--{boundary}\r\n"
    f'Content-Disposition: form-data; name="files"; filename="test_doc.txt"\r\n'
    f"Content-Type: text/plain\r\n\r\n"
    f"{txt_content}\r\n"
    f"--{boundary}--\r\n"
).encode("utf-8")

req = urllib.request.Request(f"{BASE}/projects/{project_id}/documents", data=body, headers={
    "Content-Type": f"multipart/form-data; boundary={boundary}",
    "Authorization": f"Bearer {token}",
})
resp = urllib.request.urlopen(req)
docs = json.loads(resp.read())
print(f"Documents uploaded: {len(docs)}")
doc_id = docs[0]["id"]
print(f"Doc ID: {doc_id}")

# Wait for processing and check status
for i in range(10):
    time.sleep(1)
    req = urllib.request.Request(f"{BASE}/projects/{project_id}/pipeline", headers={
        "Authorization": f"Bearer {token}",
    })
    resp = urllib.request.urlopen(req)
    pipeline = json.loads(resp.read())
    print(f"Pipeline status: {pipeline}")
    if pipeline["done"] > 0:
        break

# Check knowledge items
req = urllib.request.Request(f"{BASE}/projects/{project_id}/knowledge", headers={
    "Authorization": f"Bearer {token}",
})
resp = urllib.request.urlopen(req)
ki = json.loads(resp.read())
print(f"Knowledge items: {len(ki)}")
if ki:
    print(f"First KI type: {ki[0]['item_type']}, content preview: {ki[0]['content'][:80]}")
