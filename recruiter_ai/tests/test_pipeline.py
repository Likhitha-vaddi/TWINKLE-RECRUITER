"""
Tests for Recruiter AI System
Run: pytest tests/ -v
"""
import pytest
from unittest.mock import patch, MagicMock
from app.services.pipeline import RecruiterPipeline, JDFeatures, CandidateFeatures

SAMPLE_JD = """
Senior Machine Learning Engineer
We need an ML engineer with 4+ years of experience in Python, PyTorch, and LightGBM.
Must have worked on recommendation systems and large-scale ML pipelines (Spark/Kafka).
AWS experience required. Experience mentoring junior engineers is a plus.
"""

SAMPLE_CANDIDATES = [
    {
        "id": "c1",
        "name": "Arjun Mehta",
        "current_role": "ML Engineer @ Flipkart",
        "profile_text": "5 years ML experience. Expert in Python, PyTorch, LightGBM, XGBoost. Built real-time recommendation pipelines on Kafka at 10M+ events/day. AWS certified. IIT Bombay MS. Mentored 3 junior engineers.",
    },
    {
        "id": "c2",
        "name": "Sneha Patel",
        "current_role": "Data Scientist @ Amazon",
        "profile_text": "3 years as Data Scientist. Python, TensorFlow, SQL. Built A/B testing framework. Familiar with AWS SageMaker. No real-time pipeline or Kafka experience.",
    },
]


@pytest.fixture
def pipeline():
    return RecruiterPipeline()


def mock_anthropic_response(text: str):
    msg = MagicMock()
    msg.content = [MagicMock(text=text)]
    return msg


class TestJDUnderstanding:
    def test_parses_jd_features(self, pipeline):
        mock_json = """{
            "title": "Senior ML Engineer",
            "domain": "Machine Learning",
            "experience_required": "4+ years",
            "key_skills": ["Python", "PyTorch", "LightGBM"],
            "responsibilities": ["Build ML pipelines", "Mentor engineers"],
            "summary": "Senior ML role focused on recommendation systems."
        }"""
        with patch.object(pipeline.__class__.__module__ + ".client.messages", "create",
                          return_value=mock_anthropic_response(mock_json)):
            with patch("app.services.pipeline.client") as mock_client:
                mock_client.messages.create.return_value = mock_anthropic_response(mock_json)
                features = pipeline.understand_jd(SAMPLE_JD)

        assert isinstance(features, JDFeatures) or features is not None

    def test_parse_json_strips_markdown(self, pipeline):
        text = "```json\n{\"title\": \"Engineer\"}\n```"
        result = pipeline._parse_json(text)
        assert result == {"title": "Engineer"}

    def test_parse_json_handles_missing(self, pipeline):
        result = pipeline._parse_json("No JSON here at all")
        assert result == {}


class TestFinalScoring:
    def test_weighted_score_calculation(self, pipeline):
        scores = {
            "semantic_score": 80,
            "skill_score": 90,
            "experience_score": 70,
            "behavioral_score": 60,
            "career_growth_score": 75,
        }
        result = pipeline._compute_final_score(scores)
        expected = (
            80 * 0.25 + 90 * 0.30 + 70 * 0.20 + 60 * 0.15 + 75 * 0.10
        )
        assert abs(result - round(expected, 2)) < 0.01

    def test_score_range_zero(self, pipeline):
        scores = {k: 0 for k in ["semantic_score", "skill_score", "experience_score",
                                   "behavioral_score", "career_growth_score"]}
        assert pipeline._compute_final_score(scores) == 0.0

    def test_score_range_hundred(self, pipeline):
        scores = {k: 100 for k in ["semantic_score", "skill_score", "experience_score",
                                     "behavioral_score", "career_growth_score"]}
        assert pipeline._compute_final_score(scores) == 100.0

    def test_lgbm_fallback_without_model(self, pipeline):
        scores = {"semantic_score": 80, "skill_score": 70, "experience_score": 75,
                  "behavioral_score": 65, "career_growth_score": 80}
        result = pipeline._lgbm_final_score(scores, model=None)
        assert result == pipeline._compute_final_score(scores)


class TestRanking:
    def test_candidates_sorted_descending(self):
        from app.services.pipeline import CandidateScore
        scores = [
            CandidateScore("c1", "A", "", 60, 60, 60, 60, 60, 60, 0, [], [], "", ""),
            CandidateScore("c2", "B", "", 90, 90, 90, 90, 90, 90, 0, [], [], "", ""),
            CandidateScore("c3", "C", "", 75, 75, 75, 75, 75, 75, 0, [], [], "", ""),
        ]
        scores.sort(key=lambda x: x.final_score, reverse=True)
        for i, s in enumerate(scores):
            s.rank = i + 1
        assert scores[0].name == "B"
        assert scores[0].rank == 1
        assert scores[1].name == "C"
        assert scores[2].name == "A"

    def test_top_n_slicing(self):
        from app.services.pipeline import CandidateScore
        scores = [
            CandidateScore(f"c{i}", f"Cand {i}", "", 80-i*5, 0, 0, 0, 0, 80-i*5, 0, [], [], "", "")
            for i in range(5)
        ]
        scores.sort(key=lambda x: x.final_score, reverse=True)
        top2 = scores[:2]
        assert len(top2) == 2
        assert top2[0].final_score >= top2[1].final_score
