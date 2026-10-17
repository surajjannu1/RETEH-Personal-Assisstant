from fastapi import APIRouter, HTTPException
from apps.runtime.eval.benchmark import benchmark_runner

router = APIRouter(prefix="/api/benchmark", tags=["Benchmark"])

@router.get("/run")
async def run_benchmark_endpoint():
    """
    Runs the full Automated Evaluation Benchmark Suite (Blueprint §11 & §12.10)
    measuring accuracy, groundedness, refusal quality, and latency across all core subsystems.
    """
    try:
        results = await benchmark_runner.run_benchmark()
        return results
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Benchmark execution failed: {e}")
