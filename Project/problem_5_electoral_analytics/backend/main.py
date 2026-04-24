from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict
import random

app = FastAPI(
    title="Electoral Analytics Engine",
    description="Synthesizes OSINT and demographic data into a Probability of Win (PoW) matrix."
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class CandidateMetrics(BaseModel):
    id: str
    name: str
    party: str
    color: str
    incumbency_score: int       # 0-100 (Historical advantage)
    personal_base_score: int    # 0-100 (Grassroots support)
    digital_sentiment: int      # 0-100 (OSINT/Social Media sentiment)
    fundraising_power: int      # 0-100
    probability_of_win: float   # Calculated PoW %

class RegionData(BaseModel):
    region_name: str
    demographic_lean: str       # "Conservative", "Liberal", "Swing"
    candidate_scores: Dict[str, int] # Candidate ID -> Score for this region

# Mock Database
candidates_db = [
    CandidateMetrics(id="C1", name="Marcus Sterling", party="Progressive Alliance", color="#3b82f6", incumbency_score=85, personal_base_score=60, digital_sentiment=45, fundraising_power=90, probability_of_win=0),
    CandidateMetrics(id="C2", name="Sarah Jenkins", party="Conservative Coalition", color="#ef4444", incumbency_score=40, personal_base_score=88, digital_sentiment=82, fundraising_power=65, probability_of_win=0),
    CandidateMetrics(id="C3", name="Elias Thorne", party="Independent", color="#10b981", incumbency_score=10, personal_base_score=50, digital_sentiment=95, fundraising_power=30, probability_of_win=0)
]

def calculate_pow():
    """Calculates the Probability of Win based on weighted metrics."""
    total_score = 0
    raw_scores = {}
    
    for c in candidates_db:
        # Algorithm: Incumbency gives a solid base, but Digital Sentiment acts as a volatility multiplier
        score = (c.incumbency_score * 0.3) + (c.personal_base_score * 0.3) + (c.fundraising_power * 0.2)
        
        # Apply Digital Sentiment (OSINT) multiplier
        sentiment_multiplier = c.digital_sentiment / 50.0 # 1.0 is neutral
        final_raw = score * sentiment_multiplier
        
        raw_scores[c.id] = final_raw
        total_score += final_raw
        
    # Normalize to percentages
    for c in candidates_db:
        if total_score > 0:
            c.probability_of_win = round((raw_scores[c.id] / total_score) * 100, 1)

@app.on_event("startup")
async def startup():
    calculate_pow()

@app.get("/api/candidates", response_model=List[CandidateMetrics])
async def get_candidates():
    """Returns the comparative matrix data for all candidates."""
    return candidates_db

@app.post("/api/inject_osint")
async def inject_osint_scandal(target_id: str):
    """Simulates a viral negative OSINT campaign against a specific candidate."""
    for c in candidates_db:
        if c.id == target_id:
            # Drastically reduce digital sentiment
            c.digital_sentiment = max(10, c.digital_sentiment - random.randint(30, 50))
        else:
            # Slight bump for opponents
            c.digital_sentiment = min(100, c.digital_sentiment + random.randint(5, 15))
            
    # Recalculate PoW
    calculate_pow()
    
    return {"message": f"OSINT data injected against {target_id}. Matrix recalculated."}

if __name__ == "__main__":
    import uvicorn
    # Port 8004
    uvicorn.run("main:app", host="localhost", port=8004, reload=True)
