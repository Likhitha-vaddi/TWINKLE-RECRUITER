import uuid
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.database import get_db
from app.models.candidate import Candidate
from app.models.schemas import CandidateCreate, CandidateResponse
from app.services.pipeline import RecruiterPipeline

router = APIRouter(prefix="/candidates", tags=["Candidates"])
pipeline = RecruiterPipeline()


@router.post("/", response_model=CandidateResponse, status_code=201)
async def create_candidate(payload: CandidateCreate, db: AsyncSession = Depends(get_db)):
    """
    Add a candidate and run Candidate Processing Module to extract features.
    """
    cf = pipeline.process_candidate(
        candidate_id="temp",
        name=payload.name,
        current_role=payload.current_role or "",
        profile_text=payload.profile_text,
    )
    candidate = Candidate(
        id=str(uuid.uuid4()),
        name=payload.name,
        email=payload.email,
        current_role=payload.current_role,
        years_of_experience=cf.years_experience,
        profile_text=payload.profile_text,
        skills=cf.skills,
        education=cf.education,
        career_history=cf.career_history,
        projects=cf.projects,
        activity_signals=cf.activity_signals,
        candidate_features=cf.raw,
    )
    db.add(candidate)
    await db.flush()
    return candidate


@router.get("/", response_model=list[CandidateResponse])
async def list_candidates(skip: int = 0, limit: int = 50, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Candidate).offset(skip).limit(limit))
    return result.scalars().all()


@router.get("/{candidate_id}", response_model=CandidateResponse)
async def get_candidate(candidate_id: str, db: AsyncSession = Depends(get_db)):
    candidate = await db.get(Candidate, candidate_id)
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
    return candidate


@router.delete("/{candidate_id}", status_code=204)
async def delete_candidate(candidate_id: str, db: AsyncSession = Depends(get_db)):
    candidate = await db.get(Candidate, candidate_id)
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
    await db.delete(candidate)
