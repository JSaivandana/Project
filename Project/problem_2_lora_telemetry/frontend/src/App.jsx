import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import L from 'leaflet';
import { Activity, Radio, AlertTriangle } from 'lucide-react';

// Fix for default marker icon in react-leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Custom Icons
const createIcon = (color, isPulsing) => L.divIcon({
  className: 'custom-div-icon',
  html: `<div style="
    background-color:${color}; 
    width:16px; 
    height:16px; 
    border-radius:50%; 
    border:2px solid white; 
    box-shadow: 0 0 ${isPulsing ? '15px' : '5px'} ${color};
    ${isPulsing ? 'animation: pulse 1s infinite alternate;' : ''}
  "></div>
  <style>
    @keyframes pulse {
      from { transform: scale(1); opacity: 1; }
      to { transform: scale(1.3); opacity: 0.7; }
    }
  </style>
  `,
  iconSize: [16, 16],
  iconAnchor: [8, 8]
});

const verifiedIcon = createIcon('#10b981', false); // Green
const estimatedIcon = createIcon('#f59e0b', true); // Yellow pulsing

function App() {
  const [stream, setStream] = useState([]);
  const [logs, setLogs] = useState([]);
  const logsEndRef = useRef(null);

  const API_URL = 'http://localhost:8001'; // Problem 2 Backend

  const fetchStream = async () => {
    try {
      const res = await fetch(`${API_URL}/api/stream`);
      if (res.ok) {
        const data = await res.json();
        setStream(data);
      }
    } catch (err) {
      console.error("Backend not running", err);
    }
  };

  useEffect(() => {
    // Poll the backend every 2 seconds for new stream data
    const interval = setInterval(fetchStream, 2000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (logsEndRef.current) logsEndRef.current.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  const addLog = (msg, isError = false) => {
    setLogs(prev => [...prev, { time: new Date().toLocaleTimeString(), msg, isError }]);
  };

  const simulateIntactPacket = async () => {
    // Generate a point moving east
    const lastPoint = stream.length > 0 ? stream[stream.length - 1] : null;
    const lat = lastPoint ? lastPoint.lat : 51.505;
    const lng = lastPoint ? lastPoint.lng + 0.005 : -0.09;
    
    const payload = {
      node_id: "Alpha-1",
      lat: lat,
      lng: lng,
      velocity: 15.0,
      heading: 90.0
    };

    try {
      const res = await fetch(`${API_URL}/api/ingest/lora`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if(res.ok) {
        addLog(`[OK] Packet received. Lat: ${lat.toFixed(4)}, Lng: ${lng.toFixed(4)}`);
        fetchStream();
      }
    } catch(err) {
      addLog("Failed to reach API", true);
    }
  };

  const simulateBrokenPacket = async () => {
    // Missing lat/lng to simulate fragmentation
    const payload = {
      node_id: "Alpha-1"
    };

    try {
      const res = await fetch(`${API_URL}/api/ingest/lora`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if(res.ok) {
        addLog(`[WARN] Fragmented packet detected. Reconstructing...`, true);
        fetchStream();
      } else {
        const err = await res.json();
        addLog(`[ERR] ${err.detail}`, true);
      }
    } catch(err) {
      addLog("Failed to reach API", true);
    }
  };

  // Extract path for polyline
  const pathCoordinates = stream.map(p => [p.lat, p.lng]);

  return (
    <div className="dashboard-container">
      <div className="sidebar">
        <div className="header">
          <h1>LoRa Reconstruction</h1>
          <p style={{ margin: '0.5rem 0 0', fontSize: '0.875rem', color: 'var(--text-muted)' }}>Telemetry Smoothing</p>
        </div>
        
        <div className="control-panel">
          <button className="btn btn-simulate" onClick={simulateIntactPacket} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
            <Activity size={16} /> Send Intact Packet
          </button>
          
          <button className="btn btn-break" onClick={simulateBrokenPacket} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
            <AlertTriangle size={16} /> Send Broken Packet
          </button>
        </div>

        <div className="log-box">
          {logs.map((l, i) => (
            <div key={i} className={`log-entry ${l.isError ? 'error' : ''}`}>
              <span style={{color: '#888'}}>[{l.time}]</span> {l.msg}
            </div>
          ))}
          <div ref={logsEndRef} />
        </div>
      </div>
      
      <div className="map-container">
        <MapContainer center={[51.505, -0.09]} zoom={13} style={{ height: '100%', width: '100%' }}>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          />
          
          <Polyline positions={pathCoordinates} color="#10b981" weight={2} dashArray="5, 10" />

          {stream.map((point, idx) => (
            <Marker 
              key={idx} 
              position={[point.lat, point.lng]} 
              icon={point.is_estimated ? estimatedIcon : verifiedIcon}
            >
              <Popup>
                <div>
                  <h3 style={{ margin: '0 0 0.5rem', color: point.is_estimated ? '#f59e0b' : '#10b981' }}>
                    {point.node_id}
                  </h3>
                  <p style={{margin:0}}>Status: {point.is_estimated ? 'ESTIMATED (Fragmented)' : 'VERIFIED'}</p>
                  <p style={{margin:0}}>Lat: {point.lat.toFixed(5)}</p>
                  <p style={{margin:0}}>Lng: {point.lng.toFixed(5)}</p>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>
    </div>
  );
}

export default App;
