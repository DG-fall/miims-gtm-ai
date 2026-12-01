"""Start uvicorn programmatically to avoid terminal issues."""
import os
import sys

API_DIR = r"c:\Users\D I R T\Desktop\MIIMS_GTM_AI_Squelette_Projet_V1.0\miims-gtm-ai\apps\api"
os.chdir(API_DIR)
sys.path.insert(0, API_DIR)

import uvicorn

if __name__ == "__main__":
    uvicorn.run("app.main:app", host="127.0.0.1", port=8000, log_level="info")

