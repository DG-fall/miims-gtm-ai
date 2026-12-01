"""Test AI health + pipeline + strategy + claims."""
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
        data=body, headers=headers, method="POST",
    )
    with urllib.request.urlopen(r, timeout=60) as resp:
        return resp.status, json.loads(resp.read().decode())

# AI Health (no auth needed)
print("=== AI HEALTH ===")
print(req("GET", "/ai/health"))

# Login
_, data = req("POST", "/auth/login", {"email": "test@pipeline.ai", "password": "Test1234!abc"})
token = data.get("access_token")
print("Login OK:", bool(token))

# Create project
_, project = req("POST", "/projects", {
    "name": "Test AI Flow",
    "product_service": "Produit Test",
    "target_market": "B2B",
    "target_customer": "Equipes produit",
    "objective": "Valider le pipeline IA",
}, token=token)
pid = project["id"]

# Upload doc
txt = r"c:\Users\D I R T\Desktop\MIIMS_GTM_AI_Squelette_Projet_V1.0\miims-gtm-ai\test_doc.txt"
status, docs = upload_file(txt, pid, token)
print("Upload:", status, "doc status:", docs[0]["status"])

# Wait for pipeline
for i in range(8):
    time.sleep(1)
    _, pl = req("GET", f"/projects/{pid}/pipeline", token=token)
    if pl["done"] > 0 or pl["error"] > 0:
        break
print("Pipeline:", pl)

# Knowledge items
_, ki = req("GET", f"/projects/{pid}/knowledge", token=token)
print(f"Knowledge items: {len(ki) if isinstance(ki, list) else ki}")

# Strategy
print("\n=== STRATEGY ===")
status, strat = req("POST", f"/projects/{pid}/strategy/generate", token=token)
print("status:", status)
print("value_proposition:", strat.get("value_proposition","")[:120])
print("icp:", strat.get("icp","")[:120])

# Claims
print("\n=== CLAIMS ===")
status, claims = req("POST", f"/projects/{pid}/claims/generate", token=token)
print("status:", status, "count:", len(claims) if isinstance(claims, list) else claims)
if isinstance(claims, list):
    for c in claims[:4]:
        print(f"  [{c['claim_type']}] {c['text'][:80]}... ({c['status']})")

print("\nDONE")
