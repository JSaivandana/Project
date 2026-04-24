import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Map, Zap, RefreshCw } from 'lucide-react';

function App() {
  const [zones, setZones] = useState([]);
  const [loading, setLoading] = useState(false);
  const [metric, setMetric] = useState('growth_velocity');

  const API_URL = 'http://localhost:8002';

  const fetchZones = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_URL}/api/zones`);
      if (res.ok) {
        const data = await res.json();
        setZones(data);
      }
    } catch (err) {
      console.error("Backend not running", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchZones();
  }, []);

  const simulateAnnouncement = async () => {
    // Simulate a metro station being announced near the center
    try {
      setLoading(true);
      const res = await fetch(`${API_URL}/api/simulate_announcement?lat=19.0760&lng=72.8777&impact_radius=0.05`, {
        method: 'POST'
      });
      if (res.ok) {
        alert("Metro Expansion Announced! Market sentiment and municipal intent updated in central zones.");
        fetchZones();
      }
    } catch (err) {
      alert("Failed to reach backend.");
    } finally {
      setLoading(false);
    }
  };

  // Color gradient based on score (0-100)
  const getColor = (val) => {
    if (val > 80) return '#ef4444'; // Red (Hot)
    if (val > 60) return '#f59e0b'; // Yellow (Warm)
    if (val > 40) return '#10b981'; // Green (Neutral)
    return '#3b82f6'; // Blue (Cold)
  };

  return (
    <div className="dashboard-container">
      <div className="sidebar">
        <div className="header">
          <h1>Urban Growth Model</h1>
          <p style={{ margin: '0.5rem 0 0', fontSize: '0.875rem', color: 'var(--text-muted)' }}>Real Estate Predictive Analytics</p>
        </div>
        
        <div className="control-panel">
          <label style={{ fontSize: '0.875rem', fontWeight: 600, color: '#cbd5e1' }}>Visualized Metric</label>
          <select 
            value={metric} 
            onChange={(e) => setMetric(e.target.value)}
            style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', background: '#334155', color: '#fff', border: 'none', marginBottom: '1rem' }}
          >
            <option value="growth_velocity">Growth Velocity Score (Predicted)</option>
            <option value="municipal_score">Municipal Intent Score (Govt)</option>
            <option value="market_score">Market Saturation (Private)</option>
            <option value="rental_yield">Rental Yield %</option>
          </select>

          <button className="btn" onClick={fetchZones} disabled={loading} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
            <RefreshCw size={16} /> {loading ? 'Loading...' : 'Refresh Heatmap'}
          </button>
          
          <button className="btn btn-action" onClick={simulateAnnouncement} disabled={loading} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
            <Zap size={16} /> Simulate Policy Announcement
          </button>
        </div>

        <div className="legend">
          <h3 style={{ fontSize: '0.875rem', margin: 0 }}>Heatmap Legend (0 - 100)</h3>
          <div className="gradient-bar"></div>
          <div className="flex-between">
            <span>Low / Cold</span>
            <span>Neutral</span>
            <span>High / Hot</span>
          </div>
          
          <div style={{ marginTop: '1.5rem', fontSize: '0.8rem', color: '#94a3b8', lineHeight: 1.5 }}>
            <strong>Growth Velocity</strong> is calculated by weighting municipal infrastructure declarations against current market saturation and rental yields.
          </div>
        </div>
      </div>
      
      <div className="map-container">
        <MapContainer center={[19.0760, 72.8777]} zoom={12} style={{ height: '100%', width: '100%' }}>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          />
          
          {zones.map((zone) => {
            // Determine value based on selected metric
            let val = zone[metric];
            if (metric === 'rental_yield') val = val * 10; // scale yield (0-10) up to 100 for color matching

            return (
              <CircleMarker 
                key={zone.id} 
                center={[zone.lat, zone.lng]}
                radius={15}
                fillColor={getColor(val)}
                color={getColor(val)}
                weight={1}
                opacity={0.8}
                fillOpacity={0.5}
              >
                <Popup>
                  <div>
                    <h3 style={{ margin: '0 0 0.5rem', color: '#38bdf8' }}>Zone {zone.id}</h3>
                    <p style={{margin:'2px 0'}}><strong>Growth Velocity:</strong> {zone.growth_velocity}/100</p>
                    <p style={{margin:'2px 0'}}><strong>Municipal Score:</strong> {zone.municipal_score}/100</p>
                    <p style={{margin:'2px 0'}}><strong>Market Score:</strong> {zone.market_score}/100</p>
                    <p style={{margin:'2px 0'}}><strong>Rental Yield:</strong> {zone.rental_yield}%</p>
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
