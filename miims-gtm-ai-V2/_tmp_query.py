import sqlite3

c = sqlite3.connect("local_dev.db")
print("TABLES", c.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall())
print("USERS", c.execute("SELECT id, email FROM users").fetchall())
print("PROJECTS", c.execute("SELECT id, owner_id, name, status, privacy_level FROM projects").fetchall())
