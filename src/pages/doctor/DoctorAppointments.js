import { useState, useEffect } from 'react';
import api from '../../api/api';
import { fmt, StatusBadge, exportAppointmentsPDF } from '../../utils/helpers';
import { toast } from '../../components/Toast';

const STATUSES = ['PENDING','CONFIRMED','COMPLETED','CANCELLED'];

export default function DoctorAppointments() {
  const [appointments, setAppointments] = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [filter,       setFilter]       = useState('ALL');

  const load = () => {
    api.get('/appointments/all')
      .then(data => setAppointments(data))
      .catch(() => toast.error('Failed to load appointments'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const updateStatus = async (id, status) => {
    try {
      await api.patchQ(`/appointments/${id}/status`, `status=${status}`);
      setAppointments(a => a.map(x => x.id === id ? { ...x, status } : x));
      toast.success(`Status updated to ${status}`);
    } catch { toast.error('Update failed'); }
  };

  const del = async id => {
    if (!window.confirm('Delete this appointment?')) return;
    try { await api.del(`/appointments/${id}`); setAppointments(a => a.filter(x => x.id !== id)); toast.success('Deleted'); }
    catch { toast.error('Delete failed'); }
  };

  const counts = STATUSES.reduce((acc, s) => ({ ...acc, [s]: appointments.filter(a => a.status===s).length }), {});
  const filtered = filter === 'ALL' ? appointments : appointments.filter(a => a.status === filter);

  return (
    <div>
      <div className="sec-hdr">
        <div className="sec-hdr-left">
          <div className="sec-title">Appointments</div>
          <div className="sec-subtitle">{appointments.length} total</div>
        </div>
        <div className="sec-hdr-right">
          {filtered.length > 0 && <button className="btn btn-secondary" onClick={() => exportAppointmentsPDF(filtered, 'Doctor')}>📥 PDF</button>}
        </div>
      </div>

      {/* Status filter pills */}
      <div style={{ display:'flex', gap:8, marginBottom:20, flexWrap:'wrap' }}>
        {['ALL',...STATUSES].map(s => (
          <button key={s} onClick={() => setFilter(s)} className={`btn btn-sm ${filter===s?'btn-primary':'btn-secondary'}`}>
            {s} {s!=='ALL' && <span style={{opacity:.7}}>({counts[s]||0})</span>}
          </button>
        ))}
      </div>

      <div className="card">
        {loading ? <div className="text-center" style={{padding:'50px'}}><span className="spin"/></div>
        : filtered.length === 0 ? <div className="empty"><div className="empty-icon">📅</div><div className="empty-text">No appointments {filter!=='ALL'?`with status "${filter}"`:''}</div></div>
        : <div className="table-wrap">
            <table>
              <thead><tr><th>Patient</th><th>Doctor</th><th>Date & Time</th><th>Status</th><th>Notes</th><th>Actions</th></tr></thead>
              <tbody>
                {filtered.map(a => (
                  <tr key={a.id}>
                    <td><strong>{a.patient?.user?.name || '—'}</strong></td>
                    <td style={{fontSize:13}}>{a.doctor?.user?.name ? `Dr. ${a.doctor.user.name}` : '—'}</td>
                    <td style={{fontSize:13}}>{fmt.datetime(a.appointmentTime)}</td>
                    <td><StatusBadge status={a.status} /></td>
                    <td style={{fontSize:13,maxWidth:180}}>
                      <div style={{whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis',maxWidth:160}}>{a.notes || '—'}</div>
                    </td>
                    <td>
                      <div style={{display:'flex',gap:5,flexWrap:'wrap'}}>
                        {a.status==='PENDING' && <>
                          <button className="btn btn-secondary btn-xs" onClick={() => updateStatus(a.id,'CONFIRMED')}>✓ Confirm</button>
                          <button className="btn btn-danger btn-xs" onClick={() => updateStatus(a.id,'CANCELLED')}>✕ Cancel</button>
                        </>}
                        {a.status==='CONFIRMED' && <>
                          <button className="btn btn-primary btn-xs" onClick={() => updateStatus(a.id,'COMPLETED')}>✔ Complete</button>
                          <button className="btn btn-danger btn-xs" onClick={() => updateStatus(a.id,'CANCELLED')}>✕ Cancel</button>
                        </>}
                        {(a.status==='COMPLETED'||a.status==='CANCELLED') && (
                          <button className="btn btn-danger btn-xs" onClick={() => del(a.id)}>🗑</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        }
      </div>
    </div>
  );
}
