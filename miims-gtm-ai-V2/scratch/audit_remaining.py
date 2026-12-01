"""Test endpoints restants: approve strategy, PATCH asset, brand, localization."""
import requests
import json

BASE = "http://127.0.0.1:8000/api/v1"
EMAIL = "audit@test.com"
PASSWORD = "Test1234!"
PROJECT_ID = "64bbe7a2-0bf5-4fb2-93c1-3054658a4160"

s = requests.Session()
r = s.post(f"{BASE}/auth/login", json={"email": EMAIL, "password": PASSWORD}, timeout=15)
s.headers.update({"Authorization": f"Bearer {r.json()['access_token']}"})

# 1. Strategy approve
try:
    strat = s.get(f"{BASE}/projects/{PROJECT_ID}/strategy/latest", timeout=15).json()
    sid = strat["id"]
    r = s.post(f"{BASE}/projects/{PROJECT_ID}/strategy/{sid}/approve", json={"action": "approve"}, timeout=15)
    r.raise_for_status()
    # Check project status
    proj = s.get(f"{BASE}/projects/{PROJECT_ID}", timeout=15).json()
    print(f"[OK] strategy_approve: strat_status={r.json()['status']} project_status={proj.get('status')}")
except Exception as e:
    print(f"[FAIL] strategy_approve: {e}")

# 2. Asset PATCH
try:
    assets = s.get(f"{BASE}/projects/{PROJECT_ID}/assets", timeout=15).json()
    if assets:
        aid = assets[0]["id"]
        r = s.patch(f"{BASE}/projects/{PROJECT_ID}/assets/{aid}", json={"title": "Titre modifie", "content": "Contenu modifie", "status": "validated"}, timeout=15)
        r.raise_for_status()
        print(f"[OK] asset_patch: title={r.json().get('title')} status={r.json().get('status')}")
    else:
        print("[SKIP] asset_patch: no assets")
except Exception as e:
    print(f"[FAIL] asset_patch: {e}")

# 3. Brand GET
try:
    r = s.get(f"{BASE}/projects/{PROJECT_ID}/brand", timeout=15)
    print(f"[OK] brand_get: status={r.status_code}")
except Exception as e:
    print(f"[FAIL] brand_get: {e}")

# 4. Brand PUT
try:
    r = s.put(f"{BASE}/projects/{PROJECT_ID}/brand", json={"brand_name": "TestBrand", "tone": "professionnel", "terminology": []}, timeout=15)
    print(f" brand_put: status={r.status_code} body={r.text[:200]}")
except Exception as e:
    print(f" brand_put: {e}")

# 5. Localization
try:
    r = s.post(f"{BASE}/projects/{PROJECT_ID}/localization/translate", json={"target_language": "en"}, timeout=60)
    print(f" localization_translate: status={r.status_code}")
except Exception as e:
    print(f" localization_translate: {e}")

# 6. Jobs
try:
    r = s.get(f"{BASE}/projects/{PROJECT_ID}/jobs", timeout=15)
    print(f" jobs_list: status={r.status_code}")
except Exception as e:
    print(f" jobs_list: {e}")

# 7. Review/audit detail
try:
    r = s.get(f"{BASE}/projects/{PROJECT_ID}/audit", timeout=15)
    print(f"[OK] audit: status={r.status_code} completeness={r.json().get('completeness_score')}")
except Exception as e:
    print(f"[FAIL] audit: {e}")
