"""Test du pipeline documentaire : upload un fichier TXT et vérifie le traitement."""
import json
import sys
import time
import urllib.request
import urllib.error

API_BASE = "http://localhost:8000/api/v1"

def request(method, path, body=None, token=None, files=None):
    url = f"{API_BASE}{path}"
    headers = {}
    data = None
    if token:
        headers["Authorization"] = f"Bearer {token}"
    if files:
        boundary = "----miimstest"
        headers["Content-Type"] = f"multipart/form-data; boundary={boundary}"
        data = b""
        for field_name, field_value in files.items():
            if isinstance(field_value, tuple):
                filename, content, mime = field_value
                data += f"--{boundary}\r\n".encode()
                data += f'Content-Disposition: form-data; name="{field_name}"; filename="{filename}"\r\n'.encode()
                data += f"Content-Type: {mime}\r\n\r\n".encode()
                data += content
                data += b"\r\n"
            else:
                data += f"--{boundary}\r\n".encode()
                data += f'Content-Disposition: form-data; name="{field_name}"\r\n\r\n'.encode()
                data += f"{field_value}\r\n".encode()
        data += f"--{boundary}--\r\n".encode()
    elif body:
        headers["Content-Type"] = "application/json"
        data = json.dumps(body).encode("utf-8")

    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            resp_body = resp.read().decode("utf-8")
            return resp.status, json.loads(resp_body) if resp_body else None
    except urllib.error.HTTPError as e:
        body = e.read().decode("utf-8")
        return e.code, body

# 1. Login
print("=== Login ===")
status, resp = request("POST", "/auth/login", {"email": "test@miims.com", "password": "Test1234!"})
print(f"Status: {status}")
if status != 200:
    print(f"Error: {resp}")
    sys.exit(1)
token = resp["access_token"]
print("Login OK")

# 2. List projects
print("\n=== Projects ===")
status, resp = request("GET", "/projects", token=token)
print(f"Status: {status}")
print(json.dumps(resp, indent=2, ensure_ascii=False)[:2000])
if not resp:
    print("No projects, creating one...")
    status, resp = request("POST", "/projects", {
        "name": "Test Pipeline",
        "description": "Projet de test du pipeline",
    }, token=token)
    print(f"Create status: {status}")
    print(json.dumps(resp, indent=2, ensure_ascii=False)[:2000])

projects = resp if isinstance(resp, list) else [resp]
project_id = projects[0]["id"]
print(f"\nUsing project: {project_id}")

# 3. Upload a TXT file
print("\n=== Upload TXT ===")
test_content = """PRODUIT MIIMS GTM AI

Fonctionnalités principales:
- Génération automatique de stratégie GTM
- Extraction de connaissances depuis les documents
- Création de claims vérifiables
- Génération d'assets marketing

Bénéfices:
- Gain de temps de 60% sur la préparation commerciale
- Cohérence des messages across tous les canaux
- Traçabilité des preuves pour chaque affirmation

Indicateurs de performance:
- Précision d'extraction: 95%
- Temps de génération stratégie: < 2 minutes
- Taux de validation des claims: 88%
"""
status, resp = request("POST", f"/projects/{project_id}/documents", token=token, files={
    "files": ("test_miims.txt", test_content.encode("utf-8"), "text/plain"),
})
print(f"Upload status: {status}")
print(json.dumps(resp, indent=2, ensure_ascii=False)[:2000])
if status != 201:
    print("Upload failed")
    sys.exit(1)

doc_id = resp[0]["id"]
print(f"Document ID: {doc_id}")
print(f"Status after upload: {resp[0]['status']}")

# 4. Wait for processing and check status
print("\n=== Waiting for processing ===")
for i in range(10):
    time.sleep(1)
    status, resp = request("GET", f"/projects/{project_id}/documents", token=token)
    docs = resp if isinstance(resp, list) else []
    doc = next((d for d in docs if d["id"] == doc_id), None)
    if doc:
        print(f"  [{i+1}s] status: {doc['status']}")
        if doc["status"] in ("done", "error"):
            break

# 5. Check pipeline status
print("\n=== Pipeline status ===")
status, resp = request("GET", f"/projects/{project_id}/pipeline", token=token)
print(json.dumps(resp, indent=2, ensure_ascii=False))

# 6. Check knowledge items
print("\n=== Knowledge items ===")
status, resp = request("GET", f"/projects/{project_id}/knowledge", token=token)
print(f"Status: {status}")
if isinstance(resp, list):
    print(f"Count: {len(resp)}")
    for item in resp[:5]:
        print(f"  - [{item['item_type']}] {item['content'][:80]}... (source: {item.get('source_ref')})")
else:
    print(resp)

print("\n=== Test complete ===")
