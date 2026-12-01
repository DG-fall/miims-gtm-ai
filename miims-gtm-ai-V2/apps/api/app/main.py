from fastapi import FastAPI
from app.bootstrap import build_application

app: FastAPI = build_application()
