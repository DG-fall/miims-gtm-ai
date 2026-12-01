"""Inspect the current SQLite DB schema for drift."""
import sqlite3
import os

db_path = r"c:\Users\D I R T\Desktop\MIIMS_GTM_AI_Squelette_Projet_V1.0\miims-gtm-ai\local_dev.db"
if not os.path.exists(db_path):
    # check apps/api dir too
    db_path = r"c:\Users\D I R T\Desktop\MIIMS_GTM_AI_Squelette_Projet_V1.0\miims-gtm-ai\apps\api\local_dev.db"

print("DB:", db_path, "exists:", os.path.exists(db_path))
con = sqlite3.connect(db_path)
cur = con.cursor()
cur.execute("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")
tables = [r[0] for r in cur.fetchall()]
print("\nTables:", tables)
for t in tables:
    cur.execute(f"PRAGMA table_info({t})")
    cols = [(r[1], r[2], r[3]) for r in cur.fetchall()]
    print(f"\n--- {t} ---")
    for c in cols:
        print(f"  {c[0]} {c[1]} {'NOT NULL' if c[2] else ''}")
con.close()
