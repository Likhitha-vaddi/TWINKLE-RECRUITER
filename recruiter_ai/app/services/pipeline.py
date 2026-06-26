"""
Recruiter AI Pipeline
=====================
Implements the full workflow:
  JD → JD Feature Vector
  Candidates → Candidate Feature Vectors
  Semantic Match → Skill Match → Experience Match → Behavioural → Career Growth
  → Final Ranking Model (LightGBM) → Sorted Top-N List
"""
from __future__ import annotations

import json
import logging
import re
from dataclasses import dataclass, field
from typing import Any

import numpy as np

logger = logging.getLogger(__name__)

# ── Default weights (must sum to 1.0) ─────────────────────────────────────────
DEFAULT_WEIGHTS = {
    "semantic":      0.25,
    "skill":         0.30,
    "experience":    0.20,
    "behavioral":    0.15,
    "career_growth": 0.10,
}

# ── Master skill taxonomy (expand as needed) ───────────────────────────────────
SKILL_ALIASES: dict[str, list[str]] = {
    "python":           ["python", "py"],
    "sql":              ["sql", "mysql", "postgresql", "postgres", "sqlite", "tsql", "plsql"],
    "aws":              ["aws", "amazon web services", "s3", "ec2", "sagemaker", "lambda", "emr"],
    "machine learning": ["machine learning", "ml", "scikit-learn", "sklearn", "xgboost", "lightgbm", "lgbm"],
    "deep learning":    ["deep learning", "dl", "tensorflow", "keras", "pytorch", "neural network", "cnn", "rnn", "lstm"],
    "data analysis":    ["data analysis", "data analytics", "pandas", "numpy", "eda"],
    "nlp":              ["nlp", "natural language processing", "bert", "transformers", "spacy", "nltk"],
    "docker":           ["docker", "containerisation", "containerization"],
    "kubernetes":       ["kubernetes", "k8s"],
    "git":              ["git", "github", "gitlab", "version control"],
    "spark":            ["spark", "pyspark", "apache spark"],
    "tableau":          ["tableau", "power bi", "powerbi", "looker", "data visuali"],
    "java":             ["java", "spring boot", "maven"],
    "javascript":       ["javascript", "js", "typescript", "ts", "node", "react", "vue", "angular"],
    "c++":              ["c++", "cpp"],
    "r":                [" r ", "rstudio", "tidyverse", "ggplot"],
    "azure":            ["azure", "microsoft azure"],
    "gcp":              ["gcp", "google cloud", "bigquery"],
    "statistics":       ["statistics", "statistical", "hypothesis", "regression", "bayesian", "probability"],
    "mlops":            ["mlops", "mlflow", "kubeflow", "airflow", "pipeline", "ci/cd"],
}

# Signals that indicate behavioral strength
BEHAVIORAL_SIGNALS = [
    "open source", "github", "kaggle", "published", "paper", "research",
    "blog", "speaker", "conference", "hackathon", "competition", "winner",
    "mentor", "lead", "architect", "patent", "award", "certificate",
]

# Role seniority keywords
SENIOR_SIGNALS   = ["senior", "lead", "principal", "staff", "head", "director", "architect", "manager"]
JUNIOR_SIGNALS   = ["junior", "intern", "trainee", "fresher", "entry", "associate"]


# ── Data containers ────────────────────────────────────────────────────────────

@dataclass
class JDFeatures:
    title: str = ""
    domain: str = ""
    experience_required: str = ""
    key_skills: list[str] = field(default_factory=list)
    responsibilities: list[str] = field(default_factory=list)
    summary: str = ""
    raw: dict = field(default_factory=dict)


@dataclass
class CandidateFeatures:
    candidate_id: str = ""
    name: str = ""
    current_role: str = ""
    skills: list[str] = field(default_factory=list)
    years_experience: int = 0
    education: list[str] = field(default_factory=list)
    career_history: list[str] = field(default_factory=list)
    projects: list[str] = field(default_factory=list)
    activity_signals: list[str] = field(default_factory=list)
    raw: dict = field(default_factory=dict)


@dataclass
class CandidateScore:
    candidate_id: str
    name: str
    current_role: str
    semantic_score: float
    skill_score: float
    experience_score: float
    behavioral_score: float
    career_growth_score: float
    final_score: float
    rank: int
    strengths: list[str]
    gaps: list[str]
    recommendation: str
    ai_analysis: str


# ── Prompt templates (ready for Claude API when key is available) ──────────────

JD_UNDERSTANDING_PROMPT = """You are an expert technical recruiter. Analyse this job description and extract structured information.

JOB DESCRIPTION:
{jd_text}

Return ONLY a valid JSON object (no markdown, no explanation):
{{
  "title": "extracted job title",
  "domain": "technical domain e.g. Machine Learning / Backend / Frontend",
  "experience_required": "e.g. 4-6 years",
  "key_skills": ["skill1", "skill2", "skill3"],
  "responsibilities": ["resp1", "resp2", "resp3"],
  "summary": "2-sentence summary of what this role needs"
}}"""

CANDIDATE_PROCESSING_PROMPT = """You are an expert recruiter. Extract structured information from this candidate profile.

CANDIDATE PROFILE:
Name: {name}
Current Role: {current_role}
Profile / Resume:
{profile_text}

Return ONLY a valid JSON object (no markdown, no explanation):
{{
  "skills": ["skill1", "skill2"],
  "years_experience": 4,
  "education": ["B.Tech CS IIT Bombay 2019"],
  "career_history": ["Company A - Role A - 2 years"],
  "projects": ["Project 1 description"],
  "activity_signals": ["open source contributor", "published paper"]
}}"""

SCORING_PROMPT = """You are a senior technical recruiter. Score this candidate against the job description on 5 dimensions (0-100).

JOB DESCRIPTION FEATURES:
{jd_features}

CANDIDATE FEATURES:
{candidate_features}

Return ONLY a valid JSON object (no markdown):
{{
  "semantic_score": 82,
  "skill_score": 78,
  "experience_score": 85,
  "behavioral_score": 70,
  "career_growth_score": 75,
  "strengths": ["strength 1", "strength 2"],
  "gaps": ["gap 1"],
  "recommendation": "One sentence hire/pass recommendation.",
  "analysis": "3-4 sentence detailed analysis."
}}"""


# ── NLP Helpers ────────────────────────────────────────────────────────────────

def _normalise(text: str) -> str:
    """Lowercase and collapse whitespace."""
    return re.sub(r"\s+", " ", text.lower().strip())


def _extract_skills(text: str) -> list[str]:
    """
    Scan text for known skills using alias matching.
    Returns canonical skill names (e.g. 'machine learning', 'aws').
    """
    text_norm = _normalise(text)
    found: list[str] = []
    for canonical, aliases in SKILL_ALIASES.items():
        for alias in aliases:
            pattern = r"(?<![a-z])" + re.escape(alias) + r"(?![a-z])"
            if re.search(pattern, text_norm):
                found.append(canonical)
                break
    return list(dict.fromkeys(found))  # deduplicate, preserve order


def _extract_years(text: str) -> int:
    """
    Extract years of experience from free text.
    Handles: '5 years', '5+ years', '3-5 years' (takes upper), 'five years'.
    """
    text_norm = _normalise(text)

    # Written numbers
    word_map = {"one": 1, "two": 2, "three": 3, "four": 4, "five": 5,
                "six": 6, "seven": 7, "eight": 8, "nine": 9, "ten": 10}
    for word, num in word_map.items():
        if re.search(rf"\b{word}\b.{{0,15}}year", text_norm):
            return num

    # Range: "3-5 years" → take upper
    m = re.search(r"(\d+)\s*[-–]\s*(\d+)\s*\+?\s*years?", text_norm)
    if m:
        return int(m.group(2))

    # "5+ years" or "5 years"
    m = re.search(r"(\d+)\s*\+?\s*years?", text_norm)
    if m:
        return int(m.group(1))

    return 0


def _extract_behavioral_signals(text: str) -> list[str]:
    """Find behavioral/activity signals in free text."""
    text_norm = _normalise(text)
    return [sig for sig in BEHAVIORAL_SIGNALS if sig in text_norm]


def _extract_career_history(text: str, current_role: str) -> list[str]:
    """
    Heuristic: count distinct employer/role mentions.
    Looks for patterns like 'at Company', 'Company -', company-like capitalized nouns.
    """
    text_norm = _normalise(text)
    roles: list[str] = []

    # Add current role as one entry
    if current_role:
        roles.append(current_role)

    # Patterns: "at <Company>", "<Role> at <Company>", "worked at", "joined"
    companies = re.findall(
        r"(?:at|joined|worked at|employed at)\s+([A-Z][A-Za-z0-9& ]{2,30})", text
    )
    roles.extend(companies)

    # Deduplicate
    seen, unique = set(), []
    for r in roles:
        key = r.lower().strip()
        if key not in seen:
            seen.add(key)
            unique.append(r)
    return unique


def _extract_projects(text: str) -> list[str]:
    """Find project mentions in free text."""
    text_norm = _normalise(text)
    projects: list[str] = []

    # Explicit project keywords
    matches = re.findall(
        r"(?:built|developed|created|designed|implemented|deployed)\s+(.{10,80}?)(?:\.|,|;|$)",
        text_norm,
    )
    projects.extend(matches)

    # Named projects (Title Case followed by 'project' or 'system')
    named = re.findall(r"([A-Z][A-Za-z ]+ (?:project|system|platform|pipeline|model))", text)
    projects.extend(named)

    return list(dict.fromkeys(projects))[:5]  # cap at 5


def _extract_jd_experience(jd_text: str) -> int:
    """Extract required years from JD text."""
    return _extract_years(jd_text) or 3  # default 3 if not found


def _parse_jd(jd_text: str) -> dict:
    """
    Heuristically parse a job description into structured features.
    """
    skills = _extract_skills(jd_text)
    exp    = _extract_jd_experience(jd_text)

    # Title: first non-empty line or first sentence
    lines  = [l.strip() for l in jd_text.splitlines() if l.strip()]
    title  = lines[0] if lines else "Role"

    # Domain: infer from skill set
    if any(s in skills for s in ["machine learning", "deep learning", "nlp"]):
        domain = "Machine Learning / AI"
    elif any(s in skills for s in ["python", "sql", "data analysis", "statistics"]):
        domain = "Data Science"
    elif any(s in skills for s in ["javascript", "react", "vue", "angular"]):
        domain = "Frontend"
    elif any(s in skills for s in ["java", "c++", "docker", "kubernetes"]):
        domain = "Backend / DevOps"
    else:
        domain = "Software Engineering"

    return {
        "title": title,
        "domain": domain,
        "experience_required": f"{exp} years",
        "key_skills": skills,
        "responsibilities": [],
        "summary": f"{domain} role requiring {exp}+ years experience in {', '.join(skills[:4])}.",
    }


def _semantic_score(jd_skills: set[str], cand_skills: set[str],
                    jd_text: str, profile_text: str) -> float:
    """
    Semantic fit: skill overlap + domain keyword overlap in raw texts.
    """
    # Skill-level overlap
    if not jd_skills:
        skill_overlap = 0.0
    else:
        skill_overlap = len(jd_skills & cand_skills) / len(jd_skills)

    # Token-level overlap on raw text (cheap bag-of-words)
    jd_tokens   = set(re.findall(r"[a-z]{3,}", _normalise(jd_text)))
    cand_tokens = set(re.findall(r"[a-z]{3,}", _normalise(profile_text)))
    common      = jd_tokens & cand_tokens
    # Remove stop words
    stops = {"the","and","for","with","that","this","are","was","you","our",
              "have","has","will","can","from","into","they","their","been"}
    common -= stops
    token_overlap = len(common) / max(len(jd_tokens), 1)

    score = (skill_overlap * 0.6 + token_overlap * 0.4) * 100
    return round(min(score, 100), 2)


# ── Pipeline ───────────────────────────────────────────────────────────────────

class RecruiterPipeline:
    """Full recruiter AI pipeline: JD understanding → candidate scoring → ranking."""

    def __init__(self, weights: dict[str, float] | None = None):
        self.weights = weights or DEFAULT_WEIGHTS

    # ── Step 1: JD Understanding ───────────────────────────────────────────────

    def understand_jd(self, jd_text: str) -> JDFeatures:
        """Extract structured feature vector from a job description."""
        logger.info("Running JD understanding module...")

        # To enable Claude: uncomment below and remove _parse_jd call
        # from anthropic import Anthropic
        # client = Anthropic(api_key=os.environ["ANTHROPIC_API_KEY"])
        # prompt = JD_UNDERSTANDING_PROMPT.format(jd_text=jd_text)
        # resp = client.messages.create(model="claude-sonnet-4-6", max_tokens=1024,
        #            messages=[{"role":"user","content":prompt}])
        # raw = self._parse_json(resp.content[0].text)

        raw = _parse_jd(jd_text)
        return JDFeatures(
            title=raw.get("title", ""),
            domain=raw.get("domain", ""),
            experience_required=raw.get("experience_required", ""),
            key_skills=raw.get("key_skills", []),
            responsibilities=raw.get("responsibilities", []),
            summary=raw.get("summary", ""),
            raw=raw,
        )

    # ── Step 2: Candidate Processing ──────────────────────────────────────────

    def process_candidate(
        self,
        candidate_id: str,
        name: str,
        current_role: str,
        profile_text: str,
    ) -> CandidateFeatures:
        """Extract structured feature vector from a candidate profile."""
        logger.info(f"Processing candidate: {name}")

        # To enable Claude: uncomment and remove heuristic block below
        # prompt = CANDIDATE_PROCESSING_PROMPT.format(
        #     name=name, current_role=current_role, profile_text=profile_text)
        # resp = client.messages.create(model="claude-sonnet-4-6", max_tokens=1024,
        #            messages=[{"role":"user","content":prompt}])
        # raw = self._parse_json(resp.content[0].text)

        full_text = f"{current_role} {profile_text}"
        skills          = _extract_skills(full_text)
        years_exp       = _extract_years(profile_text)
        activity_sigs   = _extract_behavioral_signals(profile_text)
        career_history  = _extract_career_history(profile_text, current_role)
        projects        = _extract_projects(profile_text)

        raw = {
            "skills":           skills,
            "years_experience": years_exp,
            "education":        [],
            "career_history":   career_history,
            "projects":         projects,
            "activity_signals": activity_sigs,
        }
        return CandidateFeatures(
            candidate_id=candidate_id,
            name=name,
            current_role=current_role,
            skills=skills,
            years_experience=years_exp,
            education=[],
            career_history=career_history,
            projects=projects,
            activity_signals=activity_sigs,
            raw=raw,
        )

    # ── Steps 3-7: Scoring ────────────────────────────────────────────────────

    def _score_candidate(
        self, jd: JDFeatures, candidate: CandidateFeatures,
        jd_text: str = "", profile_text: str = "",
    ) -> dict[str, Any]:
        """Compute all 5 dimension scores for a candidate against a JD."""
        logger.info(f"Scoring candidate: {candidate.name}")

        jd_skills   = set(jd.key_skills)
        cand_skills = set(candidate.skills)

        # ── 1. Skill Match Score ───────────────────────────────────────────
        skill_score = (
            len(jd_skills & cand_skills) / max(len(jd_skills), 1) * 100
        )

        # ── 2. Experience Score ────────────────────────────────────────────
        jd_exp_match = re.findall(r"\d+", jd.experience_required)
        jd_exp       = int(jd_exp_match[0]) if jd_exp_match else 3
        cand_exp     = candidate.years_experience

        if cand_exp == 0:
            experience_score = 30.0          # unknown but not zero penalty
        elif cand_exp >= jd_exp:
            experience_score = min(100, 80 + (cand_exp - jd_exp) * 4)
        else:
            experience_score = (cand_exp / jd_exp) * 80   # partial credit

        # ── 3. Semantic Score ──────────────────────────────────────────────
        if jd_text and profile_text:
            semantic_score = _semantic_score(jd_skills, cand_skills, jd_text, profile_text)
        else:
            semantic_score = min(60 + len(jd_skills & cand_skills) * 8, 100)

        # ── 4. Behavioral Score ────────────────────────────────────────────
        n_projects = len(candidate.projects)
        n_signals  = len(candidate.activity_signals)

        # Bonus for seniority signals in role title
        role_norm = _normalise(candidate.current_role)
        seniority_bonus = 15 if any(s in role_norm for s in SENIOR_SIGNALS) else 0

        behavioral_score = min(
            n_projects * 20 + n_signals * 15 + seniority_bonus, 100
        )

        # ── 5. Career Growth Score ─────────────────────────────────────────
        n_roles = len(candidate.career_history)
        career_growth_score = min(n_roles * 25, 100)

        # ── Strengths & Gaps ───────────────────────────────────────────────
        matched = jd_skills & cand_skills
        gaps    = jd_skills - cand_skills

        # Build human-readable analysis
        fit_level = (
            "Strong fit"    if skill_score >= 70 else
            "Moderate fit"  if skill_score >= 40 else
            "Weak fit"
        )
        analysis = (
            f"{candidate.name} is a {fit_level} for this role. "
            f"Matched skills: {', '.join(matched) if matched else 'none'}. "
            f"Skill gaps: {', '.join(gaps) if gaps else 'none'}. "
            f"Has {cand_exp} year(s) experience vs {jd_exp} required. "
            f"Behavioral signals: {', '.join(candidate.activity_signals) if candidate.activity_signals else 'none detected'}."
        )

        return {
            "semantic_score":      round(semantic_score, 2),
            "skill_score":         round(skill_score, 2),
            "experience_score":    round(experience_score, 2),
            "behavioral_score":    round(behavioral_score, 2),
            "career_growth_score": round(career_growth_score, 2),
            "strengths":           list(matched),
            "gaps":                list(gaps),
            "recommendation":      f"{fit_level} — {'Recommend interview' if skill_score >= 70 else 'Further screening advised'}.",
            "analysis":            analysis,
        }

    # ── Step 8: Final Ranking Model ───────────────────────────────────────────

    def _compute_final_score(self, scores: dict[str, Any]) -> float:
        final = (
            float(scores.get("semantic_score",      0)) * self.weights["semantic"]
            + float(scores.get("skill_score",       0)) * self.weights["skill"]
            + float(scores.get("experience_score",  0)) * self.weights["experience"]
            + float(scores.get("behavioral_score",  0)) * self.weights["behavioral"]
            + float(scores.get("career_growth_score", 0)) * self.weights["career_growth"]
        )
        return round(final, 2)

    def _lgbm_final_score(self, scores: dict[str, Any], model=None) -> float:
        """Use LightGBM model if available, otherwise fall back to weighted sum."""
        if model is None:
            return self._compute_final_score(scores)

        features = np.array([[
            scores.get("semantic_score",      0),
            scores.get("skill_score",         0),
            scores.get("experience_score",    0),
            scores.get("behavioral_score",    0),
            scores.get("career_growth_score", 0),
        ]], dtype=np.float32)
        return round(float(np.clip(model.predict(features)[0], 0, 100)), 2)

    # ── Main entry point ──────────────────────────────────────────────────────

    def run(
        self,
        jd_text: str,
        candidates: list[dict],
        top_n: int | None = None,
        lgbm_model=None,
    ) -> tuple[JDFeatures, list[CandidateScore]]:
        """
        Full pipeline run.

        Args:
            jd_text:    Raw job description text.
            candidates: List of dicts — keys: id, name, current_role, profile_text
            top_n:      Return only top N candidates (None = all).
            lgbm_model: Optional loaded LightGBM booster for final scoring.

        Returns:
            (jd_features, ranked_candidates)
        """
        # 1. JD Understanding
        jd_features = self.understand_jd(jd_text)

        # 2. Candidate Processing
        candidate_features: list[CandidateFeatures] = []
        for cand in candidates:
            cf = self.process_candidate(
                candidate_id=cand["id"],
                name=cand["name"],
                current_role=cand.get("current_role", ""),
                profile_text=cand["profile_text"],
            )
            candidate_features.append(cf)

        # 3-8. Score + rank
        scored: list[CandidateScore] = []
        for cand, cf in zip(candidates, candidate_features):
            raw_scores = self._score_candidate(
                jd_features, cf,
                jd_text=jd_text,
                profile_text=cand.get("profile_text", ""),
            )
            final = self._lgbm_final_score(raw_scores, model=lgbm_model)

            scored.append(CandidateScore(
                candidate_id=cf.candidate_id,
                name=cf.name,
                current_role=cf.current_role,
                semantic_score=raw_scores.get("semantic_score", 0),
                skill_score=raw_scores.get("skill_score", 0),
                experience_score=raw_scores.get("experience_score", 0),
                behavioral_score=raw_scores.get("behavioral_score", 0),
                career_growth_score=raw_scores.get("career_growth_score", 0),
                final_score=final,
                rank=0,
                strengths=raw_scores.get("strengths", []),
                gaps=raw_scores.get("gaps", []),
                recommendation=raw_scores.get("recommendation", ""),
                ai_analysis=raw_scores.get("analysis", ""),
            ))

        scored.sort(key=lambda x: x.final_score, reverse=True)
        for i, s in enumerate(scored):
            s.rank = i + 1

        return jd_features, scored[:top_n] if top_n else scored

    # ── Helpers ───────────────────────────────────────────────────────────────

    @staticmethod
    def _parse_json(text: str) -> dict:
        text = re.sub(r"```(?:json)?", "", text).strip().rstrip("`").strip()
        start = text.find("{")
        end   = text.rfind("}") + 1
        if start == -1 or end == 0:
            logger.error("No JSON found in AI response: %s", text[:200])
            return {}
        try:
            return json.loads(text[start:end])
        except json.JSONDecodeError as e:
            logger.error("JSON parse error: %s\nText: %s", e, text[start:end][:300])
            return {}