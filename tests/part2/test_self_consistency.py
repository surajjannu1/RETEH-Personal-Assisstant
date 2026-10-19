import pytest
from httpx import AsyncClient, ASGITransport
from apps.runtime.main import app
from apps.runtime.core.reasoning.self_consistency import SelfConsistencyVoter, self_consistency_voter

def test_extract_and_normalize_answer():
    voter = SelfConsistencyVoter()

    # 1. GSM8K hash format
    ans1 = voter.extract_answer("Step 1: 10 + 20 = 30. Step 2: 30 * 2 = 60.\n#### 60")
    assert ans1 == "60"
    assert voter.normalize_answer(ans1) == "60"

    # 2. Final answer is declaration
    ans2 = voter.extract_answer("After analyzing the forces, the final answer is 9.8 m/s^2.")
    assert "9.8" in ans2

    # 3. Markdown answer
    ans3 = voter.extract_answer("We combine all variables.\n\n**Answer:** $1,500.00")
    assert voter.normalize_answer(ans3) == "1500"

    # 4. Therefore conclusion
    ans4 = voter.extract_answer("Since x > 5 and x < 7, therefore x = 6.")
    assert "6" in ans4


def test_cluster_and_vote():
    voter = SelfConsistencyVoter()

    # 3 trajectories: 2 vote for 42, 1 votes for 100
    trajectories = [
        {"content": "Let me calculate step by step: 20 + 22 = 42.\n#### 42"},
        {"content": "First add 10 to 32 to get 42.\nThe final answer is 42."},
        {"content": "I calculate 50 * 2 = 100.\n#### 100"},
    ]

    result = voter.cluster_and_vote(trajectories)
    assert result["consensus_answer"] == "42"
    assert result["consensus_count"] == 2
    assert result["sample_count"] == 3
    assert abs(result["confidence"] - (2 / 3)) < 1e-3
    assert len(result["clusters"]) == 2
    assert "42" in result["chosen_response"]


@pytest.mark.asyncio
async def test_self_consistency_chat_api():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        payload = {
            "message": "Calculate the factorial of 5 step by step [Self Consistency]",
            "session_id": "test_sc_session",
            "self_consistency": True,
            "samples": 3
        }
        res = await ac.post("/api/chat", json=payload)
        assert res.status_code == 200
        data = res.json()
        assert data["status"] == "success"
        assert "response" in data

        # Verify self-consistency metadata
        sc = data.get("self_consistency")
        assert sc is not None
        assert "confidence" in sc
        assert "consensus_count" in sc
        assert "sample_count" in sc
        assert sc["sample_count"] >= 2
        assert 0.0 <= sc["confidence"] <= 1.0
