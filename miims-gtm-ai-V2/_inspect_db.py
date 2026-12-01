import sqlite3

DB = r"c:\Users\D I R T\Desktop\MIIMS_GTM_AI_Squelette_Projet_V1.0\miims-gtm-ai\local_dev.db"
conn = sqlite3.connect(DB)

cur = conn.execute("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")
tables = [r[0] for r in cur.fetchall()]
print("All tables:")
for t in tables:
    print(f"  {t}")

print()
for tbl in ("document_chunks", "documents", "knowledge_items", "claims", "claim_evidence"):
    if tbl in tables:
        cur = conn.execute(f"PRAGMA table_info({tbl})")
        cols = cur.fetchall()
        print(f"Columns in {tbl}:")
        for c in cols:
            print(f"  {c[1]} ({c[2]}) nullable={c[3] == 0}")
        print()
conn.close()
