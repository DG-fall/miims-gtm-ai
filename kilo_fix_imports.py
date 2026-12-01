path = "miims-gtm-ai/apps/api/app/api/v1/super_admin.py"
with open(path, encoding="utf-8") as f:
    content = f.read()

content = content.replace(
    "from app.db.models.project import Project`nfrom app.db.models.user import User",
    "from app.db.models.project import Project\nfrom app.db.models.user import User",
)
content = content.replace(
    "from app.db.session import get_db_session`nfrom app.projects.schemas import ProjectRead",
    "from app.db.session import get_db_session\nfrom app.projects.schemas import ProjectRead",
)

with open(path, "w", encoding="utf-8") as f:
    f.write(content)

print("Done")
