from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
import time
import math

app = FastAPI(
    title="LoRa Telemetry API",
    description="Middleware for predictive reconstruction of fragmented LoRa telemetry packets."
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class TelemetryPacket(BaseModel):
    node_id: str
    timestamp: float
    lat: Optional[float] = None
    lng: Optional[float] = None
    velocity: Optional[float] = None # m/s
    heading: Optional[float] = None  # degrees
    is_fragmented: bool = False
    is_estimated: bool = False

# Memory buffer to hold the last known good state of each node
node_history = {}
# Stream history for the frontend to visualize
telemetry_stream = []

def estimate_position(last_packet: TelemetryPacket, current_timestamp: float) -> tuple:
    """Basic kinematic estimation using last known velocity and heading."""
    time_delta = current_timestamp - last_packet.timestamp
    
    # Earth radius in meters
    R = 6378137 
    
    # Convert heading to radians
    heading_rad = math.radians(last_packet.heading or 0)
    
    # Distance traveled = velocity * time
    distance = (last_packet.velocity or 0) * time_delta
    
    # Current lat/lng in radians
    lat1 = math.radians(last_packet.lat)
    lng1 = math.radians(last_packet.lng)
    
    # Calculate new lat/lng
    lat2 = math.asin(math.sin(lat1) * math.cos(distance/R) + 
                     math.cos(lat1) * math.sin(distance/R) * math.cos(heading_rad))
    lng2 = lng1 + math.atan2(math.sin(heading_rad) * math.sin(distance/R) * math.cos(lat1), 
                             math.cos(distance/R) - math.sin(lat1) * math.sin(lat2))
    
    return math.degrees(lat2), math.degrees(lng2)

@app.post("/api/ingest/lora")
async def ingest_packet(packet: dict):
    """
    Ingests raw JSON payload. If lat/lng are missing (simulating packet drop),
    it reconstructs the position predictively.
    """
    node_id = packet.get("node_id", "unknown")
    current_time = time.time()
    
    is_broken = "lat" not in packet or "lng" not in packet
    
    new_packet = TelemetryPacket(
        node_id=node_id,
        timestamp=current_time,
        velocity=packet.get("velocity", 0.0),
        heading=packet.get("heading", 0.0),
        is_fragmented=is_broken,
        is_estimated=is_broken
    )

    if is_broken:
        # Reconstruction Layer
        if node_id in node_history:
            last_good = node_history[node_id]
            est_lat, est_lng = estimate_position(last_good, current_time)
            new_packet.lat = est_lat
            new_packet.lng = est_lng
            new_packet.velocity = last_good.velocity # carry over
            new_packet.heading = last_good.heading   # carry over
        else:
            # Cannot reconstruct if we have no history!
            raise HTTPException(status_code=400, detail="Cannot reconstruct. No historical buffer for this node.")
    else:
        # Intact packet
        new_packet.lat = packet["lat"]
        new_packet.lng = packet["lng"]
        # Update historical buffer with verified data
        node_history[node_id] = new_packet

    telemetry_stream.append(new_packet.dict())
    
    # Keep stream size manageable
    if len(telemetry_stream) > 100:
        telemetry_stream.pop(0)

    return {"status": "processed", "packet": new_packet.dict()}

@app.get("/api/stream", response_model=List[TelemetryPacket])
async def get_stream():
    """Returns the latest telemetry stream for dashboard visualization."""
    return telemetry_stream

@app.post("/api/simulate_stream")
async def simulate_stream():
    """Helper endpoint to seed initial data for testing."""
    # Seed a verified point
    p1 = {"node_id": "Alpha-1", "lat": 51.505, "lng": -0.09, "velocity": 15.0, "heading": 90.0}
    await ingest_packet(p1)
    return {"message": "Simulated initial packet."}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="localhost", port=8001, reload=True)
