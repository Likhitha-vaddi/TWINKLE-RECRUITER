from __future__ import annotations
from datetime import datetime
from pydantic import BaseModel, EmailStr, Field


# ── Job schemas ────────────────────────────────────────────────────────────────

class JobCreate(BaseModel):
    title: str = Field(..., min_length=2, max_length=255)
    description: str = Field(..., min_length=50)


class JobResponse(BaseModel):
    id: str
    title: str
    description: str
    domain: str | None
    experience_required: str | None
    key_skills: list[str]
    jd_summary: str | None
    created_at: datetime

    class Config:
        from_attributes = True


# ── Candidate schemas ──────────────────────────────────────────────────────────

class CandidateCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    email: str | None = None
    current_role: str | None = None
    profile_text: str = Field(..., min_length=50, description="Resume / LinkedIn profile text")


class CandidateResponse(BaseModel):
    id: str
    name: str
    email: str | None
    current_role: str | None
    skills: list[str]
    years_of_experience: int | None
    created_at: datetime

    class Config:
        from_attributes = True


# ── Ranking schemas ────────────────────────────────────────────────────────────

class RankRequest(BaseModel):
    job_id: str
    candidate_ids: list[str] = Field(..., min_length=1)
    top_n: int | None = Field(None, ge=1, le=100)


class CandidateScoreResponse(BaseModel):
    rank: int
    candidate_id: str
    name: str
    current_role: str | None
    final_score: float
    semantic_score: float
    skill_score: float
    experience_score: float
    behavioral_score: float
    career_growth_score: float
    strengths: list[str]
    gaps: list[str]
    recommendation: str | None
    ai_analysis: str | None

    class Config:
        from_attributes = True


class RankResponse(BaseModel):
    job_id: str
    job_title: str
    total_candidates: int
    rankings: list[CandidateScoreResponse]


# ── Quick rank (no DB) ─────────────────────────────────────────────────────────

class QuickCandidateInput(BaseModel):
    id: str = Field(default="temp")
    name: str
    current_role: str | None = None
    profile_text: str = Field(..., min_length=20)


class QuickRankRequest(BaseModel):
    job_description: str = Field(..., min_length=50)
    candidates: list[QuickCandidateInput] = Field(..., min_length=1)
    top_n: int | None = Field(None, ge=1)
