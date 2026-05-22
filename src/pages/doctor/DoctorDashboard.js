import { useState, useEffect } from 'react';
import api from '../../api/api';
import { fmt } from '../../utils/helpers';
import { BarChart, LineChart, DonutChart } from '../../components/Charts';

export default function DoctorDashboard() {
  const [summary, setSummary] = useState(null);
  const [dist,    setDist]    = useState([]);
  const [monthly, setMonthly] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      api.get('/analytics/dashboard-summary'),
      api.get('/analytics/disease-distribution'),
      api.get('/analytics/monthly-predictions'),
    ]).then(([s, d, m]) => {
      if (cancelled) return;
      setSummary(s); setDist(d); setMonthly(m);
    }).catch(console.error).finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  if (loading) return <div style={{ textAlign:'center', padding:'60px' }}><span className="spin" /></div>;

  const stats = [
    { color:'teal',   icon:'👥', val: summary?.totalPatients,      label:'Total Patients',     sub:'Registered' },
    { color:'blue',   icon:'👨‍⚕️',val: summary?.totalDoctors,       label:'Doctors',            sub:'Active staff' },
    { color:'yellow', icon:'🧠', val: summary?.totalPredictions,    label:'Predictions',        sub:'All time' },
    { color:'purple', icon:'📅', val: summary?.pendingAppointments, label:'Pending',            sub:'Appointments' },
    { color:'red',    icon:'📋', val: summary?.totalRecords,        label:'Medical Records',    sub:'On file' },
    { color:'teal',   icon:'🎯', val: summary ? fmt.pct(summary.averageConfidence) : '—', label:'Avg Confidence', sub:'Model accuracy' },
  ];

  return (
    <div>
      <div className="stats-grid">
        {stats.map((s, i) => (
          <div key={i} className={`stat-card ${s.color}`}>
            <div className={`stat-icon ${s.color}`}>{s.icon}</div>
            <div className="stat-value">{s.val ?? '—'}</div>
            <div className="stat-label">{s.label}</div>
            <div className="stat-change">{s.sub}</div>
          </div>
        ))}
      </div>

      <div className="g65-35 mb-4">
        <div className="card">
          <div className="card-title">Monthly Prediction Trends</div>
          <div className="card-subtitle">Number of predictions per month</div>
          <LineChart data={monthly} />
        </div>
        <div className="card">
          <div className="card-title">Disease Distribution</div>
          <div className="card-subtitle">Breakdown of all predictions</div>
          <DonutChart data={dist} />
        </div>
      </div>

      <div className="card">
        <div className="card-title">Disease Frequency</div>
        <div className="card-subtitle">Total count per predicted disease</div>
        <BarChart data={dist} />
      </div>
    </div>
  );
}
