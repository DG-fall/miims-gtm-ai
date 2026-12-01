"""Script de test du pipeline documentaire et de l'IA."""
import json
import time
import urllib.request
import urllib.error

BASE = "http://127.0.0.1:8000/api/v1"


def req(method, path, data=None, token=None):
    url = BASE + path
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    body = json.dumps(data).encode() if data else None
    r = urllib.request.Request(url, data=body, headers=headers, method=method)
    try:
        with urllib.request.urlopen(r, timeout=30) as resp:
            return resp.status, json.loads(resp.read().decode())
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read().decode())


def upload_file(path, project_id, token):
    import mimetypes
    boundary = "----WebKitFormBoundary7MA4YWxkTrZu0gW"
    filename = path.split("\\")[-1]
    mime = mimetypes.guess_type(filename)[0] or "application/octet-stream"
    with open(path, "rb") as f:
        file_data = f.read()
    body = (
        f"--{boundary}\r\n"
        f'Content-Disposition: form-data; name="files"; filename="{filename}"\r\n'
        f"Content-Type: {mime}\r\n\r\n"
    ).encode() + file_data + f"\r\n--{boundary}--\r\n".encode()
    headers = {
        "Authorization": f"Bearer {token}",
        "Content-Type": f"multipart/form-data; boundary={boundary}",
    }
    r = urllib.request.Request(
        f"{BASE}/projects/{project_id}/documents",
        data=body,
        headers=headers,
        method="POST",
    )
    with urllib.request.urlopen(r, timeout=60) as resp:
        return resp.status, json.loads(resp.read().decode())


# 1. Health
print("=== HEALTH ===")
print(req("GET", "/health"))

# 2. Register
print("\n=== REGISTER ===")
status, data = req("POST", "/auth/register", {"email": "test@pipeline.ai", "password": "Test1234!abc", "full_name": "Test Pipeline"})
print(status, data)

# 3. Login
print("\n=== LOGIN ===")
status, data = req("POST", "/auth/login", {"email": "test@pipeline.ai", "password": "Test1234!abc"})
print(status, data)
token = data.get("access_token") if status == 200 else None
if not token:
    # maybe already registered
    status, data = req("POST", "/auth/login", {"email": "test@pipeline.ai", "password": "Test1234!abc"})
    token = data.get("access_token")

if not token:
    print("LOGIN FAILED")
    exit(1)

print("Token:", token[:30], "...")

# 4. Create project
print("\n=== CREATE PROJECT ===")
status, project = req("POST", "/projects", {
    "name": "Projet Test Pipeline",
    "product_service": "Plateforme IA GTM",
    "target_market": "B2B SaaS",
    "target_customer": "Directeurs Marketing",
    "objective": "Lancer en 6 mois",
}, token=token)
print(status, project)
if status not in (200, 201):
    print("PROJECT CREATE FAILED")
    exit(1)
project_id = project["id"]

# 5. Create a test TXT file
print("\n=== CREATE TEST TXT ===")
txt_content = """MIIMS GTM AI — Plateforme de stratégie Go-To-Market assistée par IA.

Notre plateforme réduit le temps de mise en marché de 40% selon une étude interne Q1 2024.
Elle traite 10 000 requêtes par seconde sans latence mesurable (benchmark technique v2.1).
Intégration native avec plus de 50 outils du marché, dont Salesforce, HubSpot et Marketo.
Taux de satisfaction client de 98% sur plus de 500 déploiements (NPS Survey 2024).
ROI moyen de 320% en 12 mois pour les entreprises de plus de 50 employés.
Seule solution du marché offrant une IA explicable et entièrement auditée.
"""
test_file = r"c:\Users\D I R T\Desktop\MIIMS_GTM_AI_Squelette_Projet_V1.0\miims-gtm-ai\test_doc.txt"
with open(test_file, "w", encoding="utf-8") as f:
    f.write(txt_content)

# 6. Upload document
print("\n=== UPLOAD DOCUMENT ===")
status, docs = upload_file(test_file, project_id, token)
print(status, docs)
if status not in (200, 201):
    print("UPLOAD FAILED")
    exit(1)

doc_id = docs[0]["id"]
print("Document ID:", doc_id, "status:", docs[0].get("status"))

# 7. Wait for processing and check pipeline
print("\n=== WAIT & CHECK PIPELINE ===")
for i in range(10):
    time.sleep(1)
    status, pipeline = req("GET", f"/projects/{project_id}/pipeline", token=token)
    print(f"  [{i}] pipeline:", pipeline)
    if pipeline.get("done", 0) > 0 or pipeline.get("error", 0) > 0:
        break

# 8. Check documents
print("\n=== DOCUMENTS ===")
status, docs = req("GET", f"/projects/{project_id}/documents", token=token)
for d in docs:
    print(f"  {d['filename']} status={d['status']} error={d.get('error_message')}")

# 9. Check knowledge items
print("\n=== KNOWLEDGE ITEMS ===")
status, ki = req("GET", f"/projects/{project_id}/knowledge", token=token)
print(status, type(ki))
if isinstance(ki, list):
    print(f"  count: {len(ki)}")
    for k in ki[:5]:
        print(f"  [{k.get('item_type')}] {str(k.get('content',''))[:100]}...")
else:
    print(ki)

# 10. AI Health
print("\n=== AI HEALTH ===")
try:
    status, ai_health = req("GET", "/ai/health", token=token)
    print(status, ai_health)
except Exception as e:
    print("AI health error:", e)

# 11. Generate strategy
print("\n=== GENERATE STRATEGY ===")
try:
    status, strat = req("POST", f"/projects/{project_id}/strategy/generate", token=token)
    print(status, strat)
except Exception as e:
    print("Strategy error:", e)

# 12. Generate claims
print("\n=== GENERATE CLAIMS ===")
try:
    status, claims = req("POST", f"/projects/{project_id}/claims/generate", token=token)
    print(status, type(claims))
    if isinstance(claims, list):
        for c in claims[:5]:
            print(f"  [{c.get('claim_type')}] {c.get('text')[:80]}... status={c.get('status')}")
except Exception as e:
    print("Claims error:", e)

print("\n=== DONE ===")
