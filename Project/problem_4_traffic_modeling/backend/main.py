from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List
import random
import time

app = FastAPI(
    title="Traffic Predictive Modeling API",
    description="Fuses CCTV visual counts with GPS flow data to predict standstill traffic jams."
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class TrafficNode(BaseModel):
    id: str
    lat: float
    lng: float
    cctv_vehicle_count: int      # Micro: Vision based count
    gps_flow_speed: float        # Macro: Speed in km/h
    jam_probability: float       # Calculated prediction (0-100%)
    anomaly_detected: bool       # e.g., accident/stalled vehicle
    prediction_time_horizon: int # minutes into future

# Mock grid of traffic nodes
nodes = []

def generate_nodes():
    base_lat, base_lng = 40.7128, -74.0060 # NYC coordinates
    grid = []
    
    for i in range(1, 6):
        for j in range(1, 6):
            # Normal traffic state
            count = random.randint(10, 30)
            speed = random.uniform(25.0, 50.0)
            anomaly = False
            
            # 10% chance of an anomaly
            if random.random() > 0.9:
                count = random.randint(80, 150)
                speed = random.uniform(0.0, 10.0)
                anomaly = True
                
            # Basic Prediction Model (Mocking LSTM):
            # If count is high and speed is low, high jam probability
            prob = (count / 150.0) * 50 + ((50.0 - speed) / 50.0) * 50
            if anomaly:
                prob += 20 # Spike probability
                
            prob = min(max(prob, 0), 100)
            
            grid.append(TrafficNode(
                id=f"Node-{i}-{j}",
                lat=base_lat + (i * 0.005),
                lng=base_lng + (j * 0.005),
                cctv_vehicle_count=count,
                gps_flow_speed=round(speed, 2),
                jam_probability=round(prob, 2),
                anomaly_detected=anomaly,
                prediction_time_horizon=30 # 30 mins future
            ))
    return grid

@app.on_event("startup")
async def startup():
    global nodes
    nodes = generate_nodes()

@app.get("/api/traffic", response_model=List[TrafficNode])
async def get_traffic():
    """Returns current fused traffic states and predictions."""
    # Simulate real-time updates slightly
    for n in nodes:
        change = random.uniform(-2, 2)
        n.gps_flow_speed = max(0, min(60, n.gps_flow_speed + change))
        n.jam_probability = max(0, min(100, n.jam_probability - change)) # slower = higher prob
    return nodes

@app.post("/api/simulate_accident")
async def simulate_accident():
    """Triggers an accident at a random node, showing how CCTV visual counts spike."""
    global nodes
    target = random.choice(nodes)
    target.anomaly_detected = True
    target.cctv_vehicle_count = random.randint(120, 200) # Huge visual backup
    target.gps_flow_speed = random.uniform(0.0, 5.0)     # Standstill
    target.jam_probability = 99.9
    
    return {"message": f"Accident simulated at {target.id}!", "node": target}

if __name__ == "__main__":
    import uvicorn
    # Using port 8003 to avoid conflicts
    uvicorn.run("main:app", host="localhost", port=8003, reload=True)
