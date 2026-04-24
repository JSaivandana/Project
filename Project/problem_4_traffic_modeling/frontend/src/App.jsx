import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet';
import L from 'leaflet';
import { Activity, AlertTriangle, Video } from 'lucide-react';

function App() {
  const [nodes, setNodes] = useState([]);
  const [loading, setLoading] = useState(false);

  const API_URL = 'http://localhost:8003';

  const fetchTraffic = async () => {
    try {
      const res = await fetch(`${API_URL}/api/traffic`);
      if (res.ok) {
        const data = await res.json();
        setNodes(data);
      }
    } catch (err) {
      console.error("Backend not running", err);
    }
  };

  useEffect(() => {
    fetchTraffic();
    const interval = setInterval(fetchTraffic, 2000);
    return () => clearInterval(interval);
  }, []);

  const simulateAccident = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_URL}/api/simulate_accident`, { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        alert(`🚨 Accident detected at ${data.node.id}! CCTV visual counts spiking.`);
        fetchTraffic();
      }
    } catch (err) {
      alert("Failed to reach backend.");
    } finally {
      setLoading(false);
    }
  };

  const getColor = (prob) => {
    if (prob > 80) return '#dc2626'; // High Jam Prob (Red)
    if (prob > 50) return '#f59e0b'; // Medium (Yellow)
    return '#16a34a'; // Low (Green)
  };

  const avgSpeed = nodes.length ? (nodes.reduce((acc, n) => acc + n.gps_flow_speed, 0) / nodes.length).toFixed(1) : 0;
  const anomalies = nodes.filter(n => n.anomaly_detected).length;

  return (
    <div className="dashboard-container">
      <div className="sidebar">
        <div className="header">
          <h1>Traffic Prediction Engine</h1>
          <p style={{ margin: '0.5rem 0 0', fontSize: '0.875rem', color: 'var(--text-muted)' }}>CCTV + GPS Flow Fusion</p>
        </div>
        
        <div className="control-panel">
          <button className="btn btn-danger" onClick={simulateAccident} disabled={loading} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
            <AlertTriangle size={16} /> Simulate Major Accident
          </button>
        </div>

        <div className="stats-card">
          <h3 style={{ margin: '0 0 1rem', fontSize: '0.875rem', color: '#94a3b8' }}>Grid Analytics</h3>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
            <span>Avg Network Speed:</span>
            <strong style={{ color: avgSpeed < 20 ? '#dc2626' : '#16a34a' }}>{avgSpeed} km/h</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
            <span>Active Anomalies:</span>
            <strong style={{ color: anomalies > 0 ? '#dc2626' : '#94a3b8' }}>{anomalies}</strong>
          </div>
        </div>

        <div style={{ marginTop: 'auto', paddingTop: '1rem' }}>
          <h3 style={{ fontSize: '0.875rem', color: '#94a3b8', margin: '0 0 0.5rem' }}>Node Status (Next 30 mins)</h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem', fontSize: '0.75rem' }}>
            <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#dc2626' }}></div> High Jam Probability
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem', fontSize: '0.75rem' }}>
            <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#f59e0b' }}></div> Medium Probability
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.75rem' }}>
            <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#16a34a' }}></div> Flowing Normally
          </div>
        </div>
      </div>
      
      <div className="map-container">
        <MapContainer center={[40.7250, -73.9930]} zoom={14} style={{ height: '100%', width: '100%' }}>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          />
          
          {nodes.map((node) => {
            const color = getColor(node.jam_probability);
            return (
              <CircleMarker 
                key={node.id} 
                center={[node.lat, node.lng]}
                radius={node.anomaly_detected ? 15 : 10}
                fillColor={color}
                color={node.anomaly_detected ? '#fff' : color}
                weight={node.anomaly_detected ? 3 : 1}
                opacity={1}
                fillOpacity={0.7}
                className={node.anomaly_detected ? 'accident-pulse' : ''}
              >
                <Popup className="traffic-popup">
                  <div style={{ minWidth: '200px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                      <h3 style={{ margin: 0, color: '#f97316' }}>{node.id}</h3>
                      {node.anomaly_detected && <AlertTriangle size={16} color="#dc2626" />}
                    </div>
                    
                    <div style={{ fontSize: '0.8rem', color: '#cbd5e1' }}>
                      <p style={{margin:'4px 0'}}><strong>Jam Probability (30m):</strong> {node.jam_probability}%</p>
                      <p style={{margin:'4px 0'}}><strong>GPS Flow Speed:</strong> {node.gps_flow_speed} km/h</p>
                      <p style={{margin:'4px 0'}}><strong>CCTV Vehicle Count:</strong> {node.cctv_vehicle_count}</p>
                    </div>

                    <div className="cctv-feed">
                      <div style={{display:'flex', flexDirection:'column', alignItems:'center'}}>
                        <Video size={24} style={{marginBottom:'4px'}} />
                        <span>Camera Feed Offline</span>
                      </div>
                    </div>
                  </div>
                </Popup>
              </CircleMarker>
            )
          })}
        </MapContainer>
      </div>
    </div>
  );
}

export default App;
