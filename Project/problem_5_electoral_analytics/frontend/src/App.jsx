import React, { useState, useEffect } from 'react';
import {
  Chart as ChartJS,
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
} from 'chart.js';
import { Radar } from 'react-chartjs-2';
import { ShieldAlert, TrendingUp } from 'lucide-react';

ChartJS.register(RadialLinearScale, PointElement, LineElement, Filler, Tooltip, Legend);

function App() {
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(false);

  const API_URL = 'http://localhost:8004';

  const fetchData = async () => {
    try {
      const res = await fetch(`${API_URL}/api/candidates`);
      if (res.ok) {
        const data = await res.json();
        // Sort by Probability of Win descending
        setCandidates(data.sort((a, b) => b.probability_of_win - a.probability_of_win));
      }
    } catch (err) {
      console.error("Backend not running", err);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const injectScandal = async (id, name) => {
    try {
      setLoading(true);
      const res = await fetch(`${API_URL}/api/inject_osint?target_id=${id}`, { method: 'POST' });
      if (res.ok) {
        alert(`🚨 OSINT Scandal injected against ${name}! Digital sentiment plummeting.`);
        fetchData();
      }
    } catch (err) {
      alert("Failed to reach backend.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-container">
      <div className="header">
        <div>
          <h1>Electoral Analytics Matrix</h1>
          <p style={{ margin: 0, color: 'var(--text-muted)' }}>Real-time Probability of Win (PoW) Engine</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#10b981' }}>
          <TrendingUp size={20} />
          <span style={{ fontWeight: 600 }}>Live Data</span>
        </div>
      </div>

      <div className="matrix-grid">
        {candidates.map(candidate => {
          
          // Radar Chart Config
          const chartData = {
            labels: ['Incumbency', 'Grassroots', 'Digital Sentiment', 'Fundraising'],
            datasets: [
              {
                label: 'Metrics',
                data: [
                  candidate.incumbency_score, 
                  candidate.personal_base_score, 
                  candidate.digital_sentiment, 
                  candidate.fundraising_power
                ],
                backgroundColor: `${candidate.color}33`, // Add alpha hex
                borderColor: candidate.color,
                borderWidth: 2,
                pointBackgroundColor: candidate.color,
              },
            ],
          };

          const chartOptions = {
            scales: {
              r: {
                angleLines: { color: 'rgba(255,255,255,0.1)' },
                grid: { color: 'rgba(255,255,255,0.1)' },
                pointLabels: { color: '#8b949e', font: { size: 11 } },
                ticks: { display: false, max: 100, min: 0 }
              }
            },
            plugins: { legend: { display: false } },
            maintainAspectRatio: false
          };

          return (
            <div key={candidate.id} className="candidate-card" style={{ borderTop: `4px solid ${candidate.color}` }}>
              <div className="card-header">
                <div>
                  <h2 className="candidate-name">{candidate.name}</h2>
                  <span className="party-badge" style={{ color: candidate.color }}>{candidate.party}</span>
                </div>
              </div>

              <div className="pow-display">
                <p className="pow-value" style={{ color: candidate.color }}>
                  {candidate.probability_of_win}%
                </p>
                <span className="pow-label">Probability of Win</span>
              </div>

              <div className="radar-container">
                <Radar data={chartData} options={chartOptions} />
              </div>

              <button 
                className="btn" 
                onClick={() => injectScandal(candidate.id, candidate.name)}
                disabled={loading}
              >
                <ShieldAlert size={16} /> Inject OSINT Scandal
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default App;
