import asyncio
import sys
from pathlib import Path

# Add apps/api to sys.path
api_path = Path(r"C:\Users\D I R T\Desktop\MIIMS_GTM_AI_Squelette_Projet_V1.0\miims-gtm-ai\apps\api")
sys.path.insert(0, str(api_path))

from sqlalchemy.ext.asyncio import create_async_engine
from app.db.models.base import Base

# Import all models so metadata knows them
from app.db.models.user import User
from app.db.models.project import Project
from app.db.models.document import Document
from app.db.models.knowledge_item import KnowledgeItem
from app.db.models.strategy import Strategy
from app.db.models.claim import Claim
from app.db.models.asset import Asset
from app.db.models.brand_kit import BrandKit
from app.db.models.terminology_entry import TerminologyEntry
from app.db.models.export import Export

async def main():
    db_url = r"sqlite+aiosqlite:///C:\Users\D I R T\Desktop\MIIMS_GTM_AI_Squelette_Projet_V1.0\miims-gtm-ai\local_dev.db"
    engine = create_async_engine(db_url)
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    print("ALL_TABLES_CREATED_SUCCESSFULLY")
    await engine.dispose()

if __name__ == "__main__":
    asyncio.run(main())
