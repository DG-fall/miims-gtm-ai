import sqlite3

db_path = r"c:\Users\D I R T\Desktop\MIIMS_GTM_AI_Squelette_Projet_V1.0\miims-gtm-ai\local_dev.db"
conn = sqlite3.connect(db_path)
conn.execute("UPDATE users SET organization_id = NULL WHERE email = 'admin@miims.ai'")
conn.commit()

cur = conn.execute("SELECT id, email, role, organization_id FROM users WHERE email = 'admin@miims.ai'")
row = cur.fetchone()
print("Résultat :", row)
conn.close()