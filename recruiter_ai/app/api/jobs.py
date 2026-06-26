import uuid
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.database import get_db
from app.models.job import Job
from app.models.schemas import JobCreate, JobResponse
from app.services.pipeline import RecruiterPipeline

router = APIRouter(prefix="/jobs", tags=["Jobs"])
pipeline = RecruiterPipeline()


@router.post("/", response_model=JobResponse, status_code=201)
async def create_job(payload: JobCreate, db: AsyncSession = Depends(get_db)):
    """
    Create a job and run JD Understanding Module to extract features.
    """
    jd_features = pipeline.understand_jd(payload.description)

    job = Job(
        id=str(uuid.uuid4()),
        title=payload.title,
        description=payload.description,
        domain=jd_features.domain,
        experience_required=jd_features.experience_required,
        key_skills=jd_features.key_skills,
        jd_summary=jd_features.summary,
        jd_features=jd_features.raw,
    )
    db.add(job)
    await db.flush()
    return job


@router.get("/", response_model=list[JobResponse])
async def list_jobs(skip: int = 0, limit: int = 20, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Job).offset(skip).limit(limit))
    return result.scalars().all()


@router.get("/{job_id}", response_model=JobResponse)
async def get_job(job_id: str, db: AsyncSession = Depends(get_db)):
    job = await db.get(Job, job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return job


@router.delete("/{job_id}", status_code=204)
async def delete_job(job_id: str, db: AsyncSession = Depends(get_db)):
    job = await db.get(Job, job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    await db.delete(job)
