import uuid
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.database import get_db
from app.models.job import Job
from app.models.candidate import Candidate
from app.models.ranking import Ranking
from app.models.schemas import (
    RankRequest,
    RankResponse,
    CandidateScoreResponse,
    QuickRankRequest,
)
from app.services.pipeline import RecruiterPipeline

router = APIRouter(prefix="/rankings", tags=["Rankings"])
pipeline = RecruiterPipeline()


@router.post("/rank", response_model=RankResponse)
async def rank_candidates(payload: RankRequest, db: AsyncSession = Depends(get_db)):
    """
    Run the full AI pipeline against candidates already in the database.

    Pipeline:
      1. JD Understanding (uses stored jd_features)
      2. Candidate Processing (uses stored candidate_features)
      3. Semantic Match Score
      4. Skill Match Score
      5. Experience Match Score
      6. Behavioral Score
      7. Career Growth Score
      8. Final Ranking Model
      → Sorted Top-N List
    """
    # Load job
    job = await db.get(Job, payload.job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    # Load candidates
    result = await db.execute(
        select(Candidate).where(Candidate.id.in_(payload.candidate_ids))
    )
    candidates = result.scalars().all()
    if not candidates:
        raise HTTPException(status_code=404, detail="No candidates found")

    # Build candidate dicts for pipeline
    cand_dicts = [
        {
            "id": c.id,
            "name": c.name,
            "current_role": c.current_role or "",
            "profile_text": c.profile_text,
        }
        for c in candidates
    ]

    # Run pipeline
    jd_features, ranked = pipeline.run(
        jd_text=job.description,
        candidates=cand_dicts,
        top_n=payload.top_n,
    )

    # Persist rankings to DB (upsert by job+candidate)
    for score in ranked:
        existing = await db.execute(
            select(Ranking).where(
                Ranking.job_id == job.id,
                Ranking.candidate_id == score.candidate_id,
            )
        )
        ranking = existing.scalar_one_or_none()
        if not ranking:
            ranking = Ranking(
                id=str(uuid.uuid4()),
                job_id=job.id,
                candidate_id=score.candidate_id,
            )
            db.add(ranking)

        ranking.semantic_score = score.semantic_score
        ranking.skill_score = score.skill_score
        ranking.experience_score = score.experience_score
        ranking.behavioral_score = score.behavioral_score
        ranking.career_growth_score = score.career_growth_score
        ranking.final_score = score.final_score
        ranking.rank_position = score.rank
        ranking.strengths = score.strengths
        ranking.gaps = score.gaps
        ranking.recommendation = score.recommendation
        ranking.ai_analysis = score.ai_analysis

    # FIX 1: commit() instead of flush() — flush() never persists across sessions
    await db.commit()

    return RankResponse(
        job_id=job.id,
        job_title=job.title,
        total_candidates=len(ranked),
        rankings=[
            CandidateScoreResponse(
                rank=s.rank,
                candidate_id=s.candidate_id,
                name=s.name,
                current_role=s.current_role,
                final_score=s.final_score,
                semantic_score=s.semantic_score,
                skill_score=s.skill_score,
                experience_score=s.experience_score,
                behavioral_score=s.behavioral_score,
                career_growth_score=s.career_growth_score,
                strengths=s.strengths,
                gaps=s.gaps,
                recommendation=s.recommendation,
                ai_analysis=s.ai_analysis,
            )
            for s in ranked
        ],
    )


@router.post("/quick-rank", response_model=RankResponse)
async def quick_rank(payload: QuickRankRequest):
    """
    Rank candidates without saving anything to DB.
    Useful for demos and prototyping — pass JD + candidates inline.
    """
    # FIX 2: payload.candidates are Pydantic models, not DB rows.
    # Use getattr with fallback instead of c.id (may not exist on the schema).
    cand_dicts = [
        {
            "id": getattr(c, "id", None) or f"temp-{i}",
            "name": c.name,
            "current_role": getattr(c, "current_role", None) or "",
            "profile_text": c.profile_text,
        }
        for i, c in enumerate(payload.candidates)
    ]

    jd_features, ranked = pipeline.run(
        jd_text=payload.job_description,
        candidates=cand_dicts,
        top_n=payload.top_n,
    )

    return RankResponse(
        job_id="quick",
        job_title=jd_features.title or "Quick Rank",
        total_candidates=len(ranked),
        rankings=[
            CandidateScoreResponse(
                rank=s.rank,
                candidate_id=s.candidate_id,
                name=s.name,
                current_role=s.current_role,
                final_score=s.final_score,
                semantic_score=s.semantic_score,
                skill_score=s.skill_score,
                experience_score=s.experience_score,
                behavioral_score=s.behavioral_score,
                career_growth_score=s.career_growth_score,
                strengths=s.strengths,
                gaps=s.gaps,
                recommendation=s.recommendation,
                ai_analysis=s.ai_analysis,
            )
            for s in ranked
        ],
    )


@router.get("/job/{job_id}", response_model=RankResponse)
async def get_job_rankings(job_id: str, db: AsyncSession = Depends(get_db)):
    """Return previously computed rankings for a job."""
    job = await db.get(Job, job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    result = await db.execute(
        select(Ranking, Candidate)
        .join(Candidate, Ranking.candidate_id == Candidate.id)
        .where(Ranking.job_id == job_id)
        .order_by(Ranking.rank_position)
    )
    # FIX 3: result.all() returns (Ranking, Candidate) tuples — must unpack as (r, c)
    rows = result.all()

    return RankResponse(
        job_id=job.id,
        job_title=job.title,
        total_candidates=len(rows),
        rankings=[
            CandidateScoreResponse(
                # r = Ranking row, c = Candidate row (correctly unpacked)
                rank=r.rank_position,
                candidate_id=r.candidate_id,
                name=c.name,
                current_role=c.current_role,
                final_score=r.final_score,
                semantic_score=r.semantic_score,
                skill_score=r.skill_score,
                experience_score=r.experience_score,
                behavioral_score=r.behavioral_score,
                career_growth_score=r.career_growth_score,
                strengths=r.strengths or [],
                gaps=r.gaps or [],
                recommendation=r.recommendation,
                ai_analysis=r.ai_analysis,
            )
            for r, c in rows  # FIX 3: explicit tuple unpacking
        ],
    )