import requests
BASE = "http://127.0.0.1:8000/api/v1"
s = requests.Session()
r = s.post(f"{BASE}/auth/login", json={"email": "audit@test.com", "password": "Test1234!"}, timeout=15)
token = r.json()["access_token"]
s.headers.update({"Authorization": f"Bearer {token}"})
PID = "64bbe7a2-0bf5-4fb2-93c1-3054658a4160"
try:
    r = s.post(f"{BASE}/projects/{PID}/claims/generate", json={}, timeout=60)
    print("claims_generate status=", r.status_code)
    if r.status_code == 201:
        data = r.json()
        print(f"claims count={len(data)}")
        for c in data[:3]:
            print(f"  - {c['claim_type']}: {c['text'][:80]} (status={c['status']})")
    else:
        print("body=", r.text[:500])
except Exception as e:
    print("FAIL:", e)
