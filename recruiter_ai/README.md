# Recruiter AI System

Intelligent candidate ranking API built with **FastAPI + PostgreSQL + Google Gemini**.

## Pipeline

```
JOB DESCRIPTION
       │
       ▼
┌──────────────────────────┐
│ JD Understanding Module  │  ← Claude extracts skills, domain,
│ Skills / Experience /    │    responsibilities, experience level
│ Domain / Responsibilities│
└─────────────┬────────────┘
              │  JD Feature Vector
              ▼
────────────────────────────────────
        CANDIDATE DATABASE
              │
              ▼
┌──────────────────────────┐
│ Candidate Processing     │  ← Claude extracts skills, projects,
│ Skills / Experience /    │    education, career history,
│ Projects / Education /   │    activity signals
│ Career History / Signals │
└─────────────┬────────────┘
              │  Candidate Feature Vector
              ▼
┌──────────────────────────┐
│ Semantic Match Score     │  JD ↔ Candidate fit
└─────────────┬────────────┘
              ▼
┌──────────────────────────┐
│ Skill Match Score        │
└─────────────┬────────────┘
              ▼
┌──────────────────────────┐
│ Experience Match Score   │
└─────────────┬────────────┘
              ▼
┌──────────────────────────┐
│ Behavioral Score         │
└─────────────┬────────────┘
              ▼
┌──────────────────────────┐
│ Career Growth Score      │
└─────────────┬────────────┘
              ▼
┌──────────────────────────┐
│ Final Ranking Model      │  ← Weighted (LightGBM-ready)
└─────────────┬────────────┘
              ▼
        Final Score → Sort Descending
              ▼
   Rank 1 → Candidate A
   Rank 2 → Candidate B
   Rank 3 → Candidate C
```

---

## Quick Start

### 1. Clone & configure

```bash
git clone <your-repo>
cd recruiter_ai
cp .env.example .env
# Edit .env and set your GOOGLE_API_KEY (free at aistudio.google.com)
```

### 2. Run with Docker (recommended)

```bash
docker-compose up --build
```

API will be live at http://localhost:8000
Auto-docs at http://localhost:8000/docs

### 3. Run locally (without Docker)

```bash
# Start PostgreSQL (or use any running instance)
# Set DATABASE_URL in .env

python -m venv venv
source venv/bin/activate      # Windows: venv\Scripts\activate
pip install -r requirements.txt

uvicorn app.main:app --reload
```

---

## API Endpoints

### Jobs
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/jobs/` | Create job + run JD Understanding Module |
| GET | `/api/v1/jobs/` | List all jobs |
| GET | `/api/v1/jobs/{id}` | Get a job |
| DELETE | `/api/v1/jobs/{id}` | Delete a job |

### Candidates
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/candidates/` | Add candidate + run Candidate Processing Module |
| GET | `/api/v1/candidates/` | List all candidates |
| GET | `/api/v1/candidates/{id}` | Get a candidate |
| DELETE | `/api/v1/candidates/{id}` | Delete a candidate |

### Rankings
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/rankings/rank` | Run full pipeline → ranked list (saves to DB) |
| POST | `/api/v1/rankings/quick-rank` | Rank inline without saving to DB |
| GET | `/api/v1/rankings/job/{job_id}` | Get saved rankings for a job |

---

## Usage Examples

### Quick rank (no DB needed)

```bash
curl -X POST http://localhost:8000/api/v1/rankings/quick-rank \
  -H "Content-Type: application/json" \
  -d '{
    "job_description": "Senior ML Engineer, 4+ years Python/PyTorch/LightGBM, recommendation systems, AWS",
    "candidates": [
      {
        "name": "Arjun Mehta",
        "current_role": "ML Engineer @ Flipkart",
        "profile_text": "5 years ML. Expert Python, PyTorch, LightGBM, XGBoost. Built Kafka pipelines. AWS certified. IIT Bombay. Mentored 3 engineers."
      },
      {
        "name": "Sneha Patel",
        "current_role": "Data Scientist @ Amazon",
        "profile_text": "3 years DS. Python, TensorFlow, SQL, A/B testing. AWS SageMaker. No real-time pipeline experience."
      }
    ],
    "top_n": 5
  }'
```

### Full flow with DB

```bash
# 1. Create a job
JOB=$(curl -s -X POST http://localhost:8000/api/v1/jobs/ \
  -H "Content-Type: application/json" \
  -d '{"title": "Senior ML Engineer", "description": "4+ years Python/PyTorch/LightGBM..."}')
JOB_ID=$(echo $JOB | python3 -c "import sys,json; print(json.load(sys.stdin)['id'])")

# 2. Add candidates
C1=$(curl -s -X POST http://localhost:8000/api/v1/candidates/ \
  -H "Content-Type: application/json" \
  -d '{"name": "Arjun Mehta", "current_role": "ML Engineer", "profile_text": "5 years ML..."}')
C1_ID=$(echo $C1 | python3 -c "import sys,json; print(json.load(sys.stdin)['id'])")

# 3. Rank
curl -X POST http://localhost:8000/api/v1/rankings/rank \
  -H "Content-Type: application/json" \
  -d "{\"job_id\": \"$JOB_ID\", \"candidate_ids\": [\"$C1_ID\"]}"
```

---

## LightGBM Integration

The pipeline is LightGBM-ready. To plug in a trained model:

```python
import lightgbm as lgb
from app.services.pipeline import RecruiterPipeline

# Train your model on historical hiring data
# X = [[semantic, skill, experience, behavioral, career_growth], ...]
# y = [final_recruiter_score, ...]  # 0-100 labels from past hires
booster = lgb.Booster(model_file="recruiter_lgbm.txt")

pipeline = RecruiterPipeline()
jd_features, ranked = pipeline.run(
    jd_text=jd,
    candidates=cands,
    lgbm_model=booster,   # pass here
)
```

---

## Scoring Weights (configurable via .env)

| Dimension | Default Weight |
|-----------|---------------|
| Semantic Match | 25% |
| Skill Match | 30% |
| Experience Match | 20% |
| Behavioral | 15% |
| Career Growth | 10% |

---

## Run Tests

```bash
pytest tests/ -v
```

---

## Project Structure

```
recruiter_ai/
├── app/
│   ├── api/
│   │   ├── jobs.py          # Job CRUD + JD Understanding
│   │   ├── candidates.py    # Candidate CRUD + Processing
│   │   └── rankings.py      # Full pipeline + quick-rank
│   ├── core/
│   │   ├── config.py        # Settings from .env
│   │   └── database.py      # Async SQLAlchemy setup
│   ├── models/
│   │   ├── job.py           # Job ORM model
│   │   ├── candidate.py     # Candidate ORM model
│   │   ├── ranking.py       # Ranking ORM model
│   │   └── schemas.py       # Pydantic request/response schemas
│   ├── services/
│   │   └── pipeline.py      # Core AI pipeline (all 8 stages)
│   └── main.py              # FastAPI app entrypoint
├── tests/
│   └── test_pipeline.py     # Unit tests
├── docker-compose.yml
├── Dockerfile
├── requirements.txt
├── .env.example
└── README.md
```
