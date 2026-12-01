"""Fix stale database schema by dropping out-of-sync tables.

create_all() only creates missing tables, not columns. When models evolve,
existing tables retain their old schema. This script drops tables that are
known to be out of sync so they can be recreated with the correct schema
on the next server startup.
"""
import sqlite3

DB = r"c:\Users\D I R T\Desktop\MIIMS_GTM_AI_Squelette_Projet_V1.0\miims-gtm-ai\local_dev.db"
conn = sqlite3.connect(DB)

# Tables known to be out of sync with their SQLAlchemy models.
# document_chunks: stale columns (text/page_start/page_end/section_path)
#                 instead of (content/page_number/section/char_count)
STALE_TABLES = ["document_chunks"]

for tbl in STALE_TABLES:
    try:
        count = conn.execute(f"SELECT COUNT(*) FROM {tbl}").fetchone()[0]
        print(f"Dropping {tbl} (was {count} rows)...")
        conn.execute(f"DROP TABLE IF EXISTS {tbl}")
        conn.commit()
        print(f"  {tbl} dropped.")
    except Exception as e:
        print(f"  Error dropping {tbl}: {e}")

conn.close()
print("Done. Restart the server to recreate tables with the correct schema.")
