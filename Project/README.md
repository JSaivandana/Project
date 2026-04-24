# Advanced Analytics & Intelligence Fusion Monorepo

This repository contains the complete, full-stack implementations for five advanced problem statements. It is structured as a professional monorepo, separating each problem into its own dedicated frontend and backend environment.

## 🏗️ Project Architecture

* **`problem_1_intelligence_fusion/`**: Multi-Source Intelligence Fusion Dashboard (MongoDB + FastAPI + React/Leaflet)
* **`problem_2_lora_telemetry/`**: Predictive Reconstruction of Fragmented LoRa Telemetry
* **`problem_3_urban_growth/`**: Predictive Urban Growth Modeling for Real Estate Investment
* **`problem_4_traffic_modeling/`**: Multi-Source Fusion for Predictive Traffic Congestion Modeling
* **`problem_5_electoral_analytics/`**: Multi-Dimensional Matrix for Predictive Electoral Analytics

### Technology Stack
- **Backend**: Python 3.11, FastAPI, Uvicorn, Motor (Async MongoDB Driver)
- **Frontend**: React 18, Vite, Tailwind-style custom CSS, React-Leaflet (Geospatial), Chart.js (Radar Charts)
- **Database**: MongoDB (Required for Problem 1)

---

## 🚀 How to Run the Projects (Local Execution)

Each problem is designed to run independently to prevent port conflicts and resource exhaustion. The backends are mapped to ports `8000`-`8004`, and the frontends to `3000`-`3004`.

### Step 1: Start the Backend (FastAPI)
Open a terminal and navigate to the backend folder of the problem you want to run (e.g., Problem 2):
```bash
cd problem_2_lora_telemetry/backend
pip install -r requirements.txt
python main.py
```

### Step 2: Start the Frontend (React + Vite)
Open a **second** terminal and navigate to the frontend folder of the same problem:
```bash
cd problem_2_lora_telemetry/frontend
npm install
npm run dev
```

### Port Mapping Reference
| Problem | Subject | Frontend URL | Backend URL |
|---------|---------|--------------|-------------|
| **1** | Intelligence Fusion | `http://localhost:3000` | `http://localhost:8000/docs` |
| **2** | LoRa Telemetry | `http://localhost:3001` | `http://localhost:8001/docs` |
| **3** | Urban Growth | `http://localhost:3002` | `http://localhost:8002/docs` |
| **4** | Traffic Modeling | `http://localhost:3003` | `http://localhost:8003/docs` |
| **5** | Electoral Matrix | `http://localhost:3004` | `http://localhost:8004/docs` |

---

## 📝 Problem Highlights

### 1. Intelligence Fusion
Requires a local MongoDB instance running on `mongodb://localhost:27017`. Upload the provided `sample_intelligence_data.json` to see the geospatial markers render based on source type (OSINT, IMINT, HUMINT).

### 2. LoRa Telemetry Reconstruction
Features a custom heuristic smoothing algorithm. Click **"Send Broken Packet"** to simulate a fragmented network transmission; the backend mathematically predicts the missing coordinates and flags them as "Estimated" on the map.

### 3. Urban Growth Modeling
Overlays a dynamic heatmap. Click **"Simulate Policy Announcement"** to trigger a mock government infrastructure drop in the city center, and watch the Growth Velocity algorithm instantly recalculate and shift the real estate hotspots.

### 4. Predictive Traffic Modeling
Fuses micro (CCTV) and macro (GPS) data. Click **"Simulate Major Accident"** to spike the visual vehicle count at a random node, triggering the LSTM-style predictive engine to flag a 99% probability of a standstill jam.

### 5. Electoral Analytics Matrix
Swaps the map for a data-journalism matrix using Radar charts. Click **"Inject OSINT Scandal"** on a candidate to tank their digital sentiment score and watch the Probability of Win (PoW) percentages recalculate across the board.
