import sqlite3

DB = r"c:\Users\D I R T\Desktop\MIIMS_GTM_AI_Squelette_Projet_V1.0\miims-gtm-ai\local_dev.db"
conn = sqlite3.connect(DB)

# Check row counts
for tbl in ("document_chunks", "claim_evidences", "documents", "knowledge_items", "claims"):
    try:
        cur = conn.execute(f"SELECT COUNT(*) FROM {tbl}")
        print(f"{tbl}: {cur.fetchone()[0]} rows")
    except Exception as e:
        print(f"{tbl}: ERROR {e}")

# Check claim_evidences columns
try:
    cur = conn.execute("PRAGMA table_info(claim_evidences)")
    print("\nclaim_evidences columns:")
    for c in cur.fetchall():
        print(f"  {c[1]} ({c[2]}) nullable={c[3] == 0}")
except Exception as e:
    print(f"\nclaim_evidences: ERROR {e}")

conn.close()
