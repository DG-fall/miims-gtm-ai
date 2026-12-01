"""Test des exports: DOCX, PDF, PPTX, JSON, TXT."""
import requests
import json
from pathlib import Path

BASE = "http://127.0.0.1:8000/api/v1"
EMAIL = "audit@test.com"
PASSWORD = "Test1234!"
PROJECT_ID = "64bbe7a2-0bf5-4fb2-93c1-3054658a4160"

s = requests.Session()
r = s.post(f"{BASE}/auth/login", json={"email": EMAIL, "password": PASSWORD}, timeout=15)
s.headers.update({"Authorization": f"Bearer {r.json()['access_token']}"})

results = []
for fmt in ["docx", "pdf", "pptx", "json", "txt"]:
    try:
        r = s.post(f"{BASE}/projects/{PROJECT_ID}/exports", json={"format": fmt}, timeout=30)
        r.raise_for_status()
        exp = r.json()
        # Download and check file signature
        r2 = s.get(f"{BASE}/projects/{PROJECT_ID}/exports/{exp['id']}/download", timeout=30)
        r2.raise_for_status()
        data = r2.content
        # Check magic bytes
        sig = data[:8].hex()
        valid = {
            "docx": sig.startswith("504b0304"),  # ZIP
            "pdf": sig.startswith("25504446"),   # %PDF
            "pptx": sig.startswith("504b0304"),  # ZIP
            "json": data[:1] == b"{",
            "txt": True,
        }[fmt]
        results.append({"format": fmt, "ok": True, "size": len(data), "valid_binary": valid, "filename": exp["filename"]})
        print(f"[OK] {fmt}: size={len(data)} valid_binary={valid} file={exp['filename']}")
    except Exception as e:
        results.append({"format": fmt, "ok": False, "error": str(e)})
        print(f"[FAIL] {fmt}: {e}")

out = Path(r"c:\Users\D I R T\Desktop\MIIMS_GTM_AI_Squelette_Projet_V1.0\miims-gtm-ai\scratch\audit_exports.json")
out.write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8")
ok = sum(1 for r in results if r["ok"])
print(f"\n=== EXPORTS: {ok}/{len(results)} OK ===")
