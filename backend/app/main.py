from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import get_settings
from app.core.database import Base, engine
from app.routers import admin_exams, admin_monitor, auth, student_attempt, student_exams

# Import models so SQLAlchemy registers all metadata before create_all
import app.models  # noqa: F401

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health", tags=["Health"])
def health_check():
    return {"status": "ok"}


app.include_router(auth.router, prefix="/api")
app.include_router(admin_exams.router, prefix="/api")
app.include_router(admin_monitor.router, prefix="/api")
app.include_router(student_exams.router, prefix="/api")
app.include_router(student_attempt.router, prefix="/api")
