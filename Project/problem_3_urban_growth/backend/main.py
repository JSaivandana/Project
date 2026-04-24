from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List
import random
import math

app = FastAPI(
    title="Urban Growth Modeling API",
    description="Analytics engine to calculate Real Estate Growth Velocity Scores based on municipal intent and market sentiment."
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class ZoneData(BaseModel):
    id: str
    lat: float
    lng: float
    municipal_score: float # 0-100 (Govt intent)
    market_score: float    # 0-100 (Listing density & Pricing)
    rental_yield: float    # % yield
    growth_velocity: float # Calculated score

# In-memory grid of zones around a central point (e.g., a city center)
city_zones = []

def generate_mock_zones(center_lat: float, center_lng: float, radius: int, steps: int):
    """Generates a grid of mock zones simulating different neighborhoods."""
    zones = []
    lat_step = (radius / 111000) # Roughly convert meters to lat degrees
    lng_step = (radius / 111000) / math.cos(math.radians(center_lat))
    
    zone_id = 1
    for x in range(-steps, steps + 1):
        for y in range(-steps, steps + 1):
            lat = center_lat + (x * lat_step)
            lng = center_lng + (y * lng_step)
            
            # Simulate underlying data
            municipal = random.uniform(10, 95)
            market = random.uniform(20, 90)
            yield_pct = random.uniform(2.0, 8.5)
            
            # Growth Velocity Algorithm: Weight municipal intent high (lead indicator), 
            # and penalize high current market saturation if yield is low.
            # This is a simplified proxy for the requirement.
            velocity = (municipal * 0.6) + (market * 0.4) 
            if yield_pct > 6.0:
                velocity *= 1.2 # Boost for high yield
            elif market > 80:
                velocity *= 0.8 # Penalize if market is already saturated
            
            # Normalize to 0-100
            velocity = min(max(velocity, 0), 100)
            
            zones.append(ZoneData(
                id=f"Z-{zone_id}",
                lat=lat,
                lng=lng,
                municipal_score=round(municipal, 2),
                market_score=round(market, 2),
                rental_yield=round(yield_pct, 2),
                growth_velocity=round(velocity, 2)
            ))
            zone_id += 1
    return zones

@app.on_event("startup")
async def startup_event():
    global city_zones
    # Generate mock grid around a central coordinate (e.g., Mumbai/Delhi proxy)
    city_zones = generate_mock_zones(19.0760, 72.8777, radius=2000, steps=4)

@app.get("/api/zones", response_model=List[ZoneData])
async def get_zones():
    """Returns all zones with their calculated Growth Velocity Scores."""
    return city_zones

@app.post("/api/simulate_announcement")
async def simulate_announcement(lat: float, lng: float, impact_radius: float):
    """Simulates a new government infrastructure announcement (e.g., Metro line)."""
    global city_zones
    
    affected_count = 0
    for zone in city_zones:
        # Simple Euclidean distance proxy for demonstration
        dist = math.sqrt((zone.lat - lat)**2 + (zone.lng - lng)**2)
        if dist < impact_radius:
            # Boost municipal score
            zone.municipal_score = min(zone.municipal_score + random.uniform(15, 30), 100)
            # Recalculate Velocity
            velocity = (zone.municipal_score * 0.6) + (zone.market_score * 0.4)
            if zone.rental_yield > 6.0:
                velocity *= 1.2
            elif zone.market_score > 80:
                velocity *= 0.8
            zone.growth_velocity = min(max(velocity, 0), 100)
            affected_count += 1
            
    return {"message": f"Announcement processed. {affected_count} zones impacted.", "affected_zones": affected_count}

if __name__ == "__main__":
    import uvicorn
    # Using port 8002 to avoid conflicts with Problem 1 (8000) and Problem 2 (8001)
    uvicorn.run("main:app", host="localhost", port=8002, reload=True)
