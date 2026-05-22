import { useState, useEffect } from 'react';
import api from '../../api/api';
import { useAuth } from '../../context/AuthContext';
import { fmt, DiseaseTag, StatusBadge } from '../../utils/helpers';

export default function PatientDashboard({ navigate }) {
  const { user }       = useAuth();
  const [summary, setSummary] = useState(null);
  const [latest,  setLatest]  = useState(null);
  const [appts,   setAppts]   = useState([]);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      api.get('/patients/me/summary'),
      api.get('/patients/me/appointments'),
      api.get('/patients/me/records'),
    ]).then(([s, a, r]) => {
      if (cancelled) return;
      setSummary(s);
      setLatest(s.latestPrediction);
      setAppts(a);
      setRecords(r);
    }).catch(console.error).finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  if (loading) return <div className="text-center" style={{padding:'60px'}}><span className="spin"/></div>;

  const upcoming = appts.filter(a => a.status === 'PENDING' || a.status === 'CONFIRMED');

  return (
    <div>
      {/* Welcome */}
      <div className="card mb-4" style={{ background:'linear-gradient(135deg,rgba(168,85,247,.07),rgba(0,153,255,.07))', border:'1px solid rgba(168,85,247,.18)' }}>
        <div className="flex-between">
          <div>
            <div style={{ fontFamily:"'DM Serif Display',serif", fontSize:22, color:'var(--text)', marginBottom:4 }}>
              Welcome back, {user?.name?.split(' ')[0]}! 👋
            </div>
            <div style={{ fontSize:13, color:'var(--text3)' }}>Here's your health summary</div>
          </div>
          <button className="btn btn-blue" onClick={() => navigate('predict')}>🧠 New Prediction</button>
        </div>
      </div>

      {/* Stats */}
      <div className="stats-grid mb-4">
        {[
          { color:'teal',   icon:'🧠', val: summary?.totalPredictions || 0,  label:'Predictions',   sub:'All time' },
          { color:'blue',   icon:'📋', val: summary?.totalRecords || 0,      label:'Medical Records',sub:'On file' },
          { color:'yellow', icon:'📅', val: summary?.totalAppointments || 0, label:'Appointments',  sub:'Total' },
          { color:'red',    icon:'📅', val: upcoming.length,                 label:'Upcoming',      sub:'Appointments' },
        ].map((s, i) => (
          <div key={i} className={`stat-card ${s.color}`}>
            <div className={`stat-icon ${s.color}`}>{s.icon}</div>
            <div className="stat-value">{s.val}</div>
            <div className="stat-label">{s.label}</div>
            <div className="stat-change">{s.sub}</div>
          </div>
        ))}
      </div>

      <div className="g2">
        {/* Latest prediction */}
        <div className="card">
          <div className="card-title mb-3">Latest Prediction</div>
          {latest ? (
            <div>
              <div className="text-center" style={{ padding:'16px 0' }}>
                <DiseaseTag disease={latest.predictedDisease} />
                <div style={{ fontFamily:"'DM Serif Display',serif", fontSize:26, color:'var(--accent)', margin:'12px 0 6px' }}>{latest.predictedDisease}</div>
                <div style={{ fontSize:13, color:'var(--text2)' }}>
                  Confidence: <strong style={{ color:'var(--accent)' }}>{fmt.pct(latest.confidence)}</strong>
                </div>
                <div className="conf-bar mt-2"><div className="conf-fill" style={{ width:fmt.pct(latest.confidence) }}/></div>
                <div style={{ fontSize:12, color:'var(--text3)', marginTop:8 }}>{fmt.date(latest.predictedAt)}</div>
              </div>
              <div className="divider" />
              <button className="btn btn-secondary w-full" style={{ justifyContent:'center' }} onClick={() => navigate('predict')}>
                Run New Prediction
              </button>
            </div>
          ) : (
            <div className="empty">
              <div className="empty-icon">🧠</div>
              <div className="empty-text">No predictions yet</div>
              <div className="empty-sub">Run your first prediction to see results here</div>
              <button className="btn btn-primary mt-3" onClick={() => navigate('predict')}>Get Started</button>
            </div>
          )}
        </div>

        {/* Upcoming appointments */}
        <div className="card">
          <div className="flex-between mb-3">
            <div className="card-title">Upcoming Appointments</div>
            <button className="btn btn-secondary btn-sm" onClick={() => navigate('my-appointments')}>View All</button>
          </div>
          {upcoming.length === 0 ? (
            <div className="empty">
              <div className="empty-icon">📅</div>
              <div className="empty-text">No upcoming appointments</div>
              <button className="btn btn-primary mt-3" onClick={() => navigate('my-appointments')}>Book Now</button>
            </div>
          ) : (
            <div style={{ display:'flex', flexDirection:'column', gap:9 }}>
              {upcoming.slice(0, 4).map(a => (
                <div key={a.id} style={{ padding:'12px 14px', background:'var(--bg3)', borderRadius:10, border:'1px solid var(--border)' }}>
                  <div className="flex-between">
                    <div>
                      <div style={{ fontSize:13.5, color:'var(--text)', fontWeight:500 }}>{fmt.datetime(a.appointmentTime)}</div>
                      {a.doctor && <div style={{ fontSize:12, color:'var(--text3)', marginTop:2 }}>Dr. {a.doctor.user?.name}</div>}
                    </div>
                    <StatusBadge status={a.status} />
                  </div>
                  {a.notes && <div style={{ fontSize:12, color:'var(--text3)', marginTop:6 }}>{a.notes}</div>}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent records */}
        {records.length > 0 && (
          <div className="card" style={{ gridColumn:'1 / -1' }}>
            <div className="flex-between mb-3">
              <div className="card-title">Recent Medical Records</div>
              <button className="btn btn-secondary btn-sm" onClick={() => navigate('my-records')}>View All</button>
            </div>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Date</th><th>Diagnosis</th><th>Doctor</th><th>Prescription</th></tr></thead>
                <tbody>
                  {records.slice(0, 4).map(r => (
                    <tr key={r.id}>
                      <td>{fmt.date(r.recordDate)}</td>
                      <td><span className="badge badge-blue">{r.diagnosis}</span></td>
                      <td>{r.doctor?.user?.name ? `Dr. ${r.doctor.user.name}` : '—'}</td>
                      <td style={{ fontSize:13 }}>{r.prescription || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
