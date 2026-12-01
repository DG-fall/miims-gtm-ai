import requests
BASE = "http://127.0.0.1:8000/api/v1"
s = requests.Session()
r = s.post(f"{BASE}/auth/login", json={"email": "audit@test.com", "password": "Test1234!"}, timeout=15)
s.headers.update({"Authorization": f"Bearer {r.json()['access_token']}"})
PID = "64bbe7a2-0bf5-4fb2-93c1-3054658a4160"

# List claims
r = s.get(f"{BASE}/projects/{PID}/claims", timeout=15)
claims = r.json()
print(f"claims count={len(claims)}")
if claims:
    cid = claims[0]["id"]
    # Verify first claim
    r = s.patch(f"{BASE}/projects/{PID}/claims/{cid}", json={"action": "verify", "reviewer_note": "Validé par audit"}, timeout=15)
    print(f"claim_verify status={r.status_code} -> claim status={r.json().get('status')}")
    # Dispute second claim
    if len(claims) > 1:
        cid2 = claims[1]["id"]
        r = s.patch(f"{BASE}/projects/{PID}/claims/{cid2}", json={"action": "dispute", "reviewer_note": "Contesté"}, timeout=15)
        print(f"claim_dispute status={r.status_code} -> claim status={r.json().get('status')}")

# Brand PATCH test
r = s.patch(f"{BASE}/projects/{PID}/brand", json={"brand_name": "AuditBrand", "tone": "professionnel"}, timeout=15)
print(f"brand_patch status={r.status_code} brand_name={r.json().get('brand_name')}")

# Audit report
r = s.get(f"{BASE}/projects/{PID}/audit", timeout=15)
a = r.json()
print(f"audit: completeness={a.get('completeness_score')} claims_verified={a.get('claims_verified')} claims_total={a.get('claims_total')}")
