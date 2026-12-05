from pathlib import Path

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

from main import app as api_app

app = FastAPI(title="Notes API")
app.mount("/api", api_app)
app.mount(
    "/",
    StaticFiles(directory=Path(__file__).resolve().parent / "frontend", html=True),
    name="frontend",
)
