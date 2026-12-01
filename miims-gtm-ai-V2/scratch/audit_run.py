"""Audit complet du cycle de vie MIIMS GTM AI - tests API pas a pas."""
import json
import time
import sys
from pathlib import Path

import requests

BASE = "http://127.0.0.1:8000/api/v1"
EMAIL = "audit@test.com"
PASSWORD = "Test1234!"
PROJECT_ID = "64bbe7a2-0bf5-4fb2-93c1-3054658a4160"
DOC_PATH = r"c:\Users\D I R T\Desktop\MIIMS_GTM_AI_Squelette_Projet_V1.0\miims-gtm-ai\audit_test_doc.txt"

results = []

def step(name):
    def deco(fn):
        def wrapper(*a, **k):
            try:
                out = fn(*a, **k)
                results.append({"step": name, "ok": True, "detail": out})
                print(f"[OK] {name}: {out}")
                return out
            except Exception as e:
                results.append({"step": name, "ok": False, "detail": str(e)})
                print(f"[FAIL] {name}: {e}")
                return None
        return wrapper
    return deco

s = requests.Session()

@step("auth_login")
def login():
    r = s.post(f"{BASE}/auth/login", json={"email": EMAIL, "password": PASSWORD}, timeout=15)
    r.raise_for_status()
    data = r.json()
    s.headers.update({"Authorization": f"Bearer {data['access_token']}"})
    return f"token_len={len(data['access_token'])}"

@step("doc_upload")
def upload_doc():
    with open(DOC_PATH, "rb") as f:
        r = s.post(f"{BASE}/projects/{PROJECT_ID}/documents", files={"files": ("audit_test_doc.txt", f, "text/plain")}, timeout=30)
    r.raise_for_status()
    docs = r.json()
    return f"uploaded={len(docs)} first_id={docs[0]['id']} status={docs[0]['status']}"

@step("doc_list")
def list_docs():
    r = s.get(f"{BASE}/projects/{PROJECT_ID}/documents", timeout=15)
    r.raise_for_status()
    docs = r.json()
    return f"count={len(docs)}"

@step("pipeline_status")
def pipeline_status():
    r = s.get(f"{BASE}/projects/{PROJECT_ID}/pipeline", timeout=15)
    r.raise_for_status()
    return json.dumps(r.json())

@step("knowledge_list")
def knowledge_list():
    r = s.get(f"{BASE}/projects/{PROJECT_ID}/knowledge", timeout=15)
    r.raise_for_status()
    items = r.json()
    return f"count={len(items)}"

@step("knowledge_summary")
def knowledge_summary():
    r = s.get(f"{BASE}/projects/{PROJECT_ID}/knowledge/summary", timeout=15)
    r.raise_for_status()
    return json.dumps(r.json(), ensure_ascii=False)[:500]

@step("strategy_generate")
def strategy_generate():
    r = s.post(f"{BASE}/projects/{PROJECT_ID}/strategy/generate", json={}, timeout=120)
    r.raise_for_status()
    data = r.json()
    keys = list(data.keys()) if isinstance(data, dict) else []
    return f"keys={keys[:12]}"

@step("strategy_latest")
def strategy_latest():
    r = s.get(f"{BASE}/projects/{PROJECT_ID}/strategy/latest", timeout=15)
    r.raise_for_status()
    data = r.json()
    return f"id={data.get('id')} status={data.get('status')}"

@step("claims_generate")
def claims_generate():
    r = s.post(f"{BASE}/projects/{PROJECT_ID}/claims/generate", json={}, timeout=60)
    r.raise_for_status()
    data = r.json()
    n = len(data) if isinstance(data, list) else data.get("count", "?")
    return f"count={n}"

@step("claims_list")
def claims_list():
    r = s.get(f"{BASE}/projects/{PROJECT_ID}/claims", timeout=15)
    r.raise_for_status()
    data = r.json()
    return f"count={len(data) if isinstance(data, list) else data}"

@step("assets_generate")
def assets_generate():
    r = s.post(f"{BASE}/projects/{PROJECT_ID}/assets/generate", json={}, timeout=120)
    r.raise_for_status()
    data = r.json()
    n = len(data) if isinstance(data, list) else data.get("count", "?")
    return f"count={n}"

@step("assets_list")
def assets_list():
    r = s.get(f"{BASE}/projects/{PROJECT_ID}/assets", timeout=15)
    r.raise_for_status()
    data = r.json()
    return f"count={len(data) if isinstance(data, list) else data}"

@step("audit_report")
def audit_report():
    r = s.get(f"{BASE}/projects/{PROJECT_ID}/audit", timeout=15)
    r.raise_for_status()
    return json.dumps(r.json(), ensure_ascii=False)[:600]

if __name__ == "__main__":
    login()
    upload_doc()
    # wait for pipeline
    print("... attente pipeline (10s) ...")
    time.sleep(10)
    list_docs()
    pipeline_status()
    knowledge_list()
    knowledge_summary()
    strategy_generate()
    strategy_latest()
    claims_generate()
    claims_list()
    assets_generate()
    assets_list()
    audit_report()

    out = Path(r"c:\Users\D I R T\Desktop\MIIMS_GTM_AI_Squelette_Projet_V1.0\miims-gtm-ai\scratch\audit_results.json")
    out.write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8")
    ok = sum(1 for r in results if r["ok"])
    print(f"\n=== RESULTAT: {ok}/{len(results)} OK ===")
