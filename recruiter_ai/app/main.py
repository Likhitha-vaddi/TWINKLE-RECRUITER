from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from app.core.config import get_settings
from app.core.database import create_tables
from app.api import jobs, candidates, rankings

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    await create_tables()
    yield


app = FastAPI(
    title="Recruiter AI System",
    description="""
## Recruiter AI — Intelligent Candidate Ranking

Full pipeline:
1. **JD Understanding** — skills, experience, domain, responsibilities
2. **Candidate Processing** — skills, experience, projects, education, career history, activity signals
3. **Semantic Match Score** — JD ↔ Candidate fit
4. **Skill Match Score**
5. **Experience Match Score**
6. **Behavioral Score**
7. **Career Growth Score**
8. **Final Ranking Model** (LightGBM-ready weighted model)
→ **Sorted Top-N Candidate List**
    """,
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(jobs.router, prefix="/api/v1")
app.include_router(candidates.router, prefix="/api/v1")
app.include_router(rankings.router, prefix="/api/v1")


@app.get("/", tags=["Health"])
async def root():
    return {"status": "ok", "service": "Recruiter AI System", "version": "1.0.0"}


@app.get("/health", tags=["Health"])
async def health():
    return {"status": "healthy"}
