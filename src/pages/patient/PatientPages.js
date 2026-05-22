import { useState, useEffect, useCallback } from 'react';
import api from '../../api/api';
import { fmt, StatusBadge, exportRecordsPDF, exportAppointmentsPDF } from '../../utils/helpers';
import { toast } from '../../components/Toast';
import { useAuth } from '../../context/AuthContext';

// ══════════════════════════════════════════════════════════════════════════════
// PATIENT RECORDS
// ══════════════════════════════════════════════════════════════════════════════
export function PatientRecords() {
  const [records,  setRecords]  = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [selected, setSelected] = useState(null);
  const { user } = useAuth();

  useEffect(() => {
    let cancelled = false;
    api.get('/patients/me/records')
      .then(data => { if (!cancelled) setRecords(data); })
      .catch(() => { if (!cancelled) toast.error('Failed to load records'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  return (
    <div>
      <div className="sec-hdr">
        <div className="sec-hdr-left">
          <div className="sec-title">My Medical Records</div>
          <div className="sec-subtitle">{records.length} records on file</div>
        </div>
        {records.length > 0 && (
          <button className="btn btn-secondary" onClick={() => exportRecordsPDF(records, user?.name || 'Me')}>
            📥 Download PDF
          </button>
        )}
      </div>

      <div className="card">
        {loading
          ? <div className="text-center" style={{ padding:'50px' }}><span className="spin" /></div>
          : records.length === 0
            ? (
              <div className="empty">
                <div className="empty-icon">📋</div>
                <div className="empty-text">No medical records yet</div>
                <div className="empty-sub">Your doctor will add records after your visit</div>
              </div>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Date</th><th>Diagnosis</th><th>Doctor</th>
                      <th>Prescription</th><th>Notes</th><th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {records.map(r => (
                      <tr key={r.id}>
                        <td style={{ fontSize:13 }}>{fmt.date(r.recordDate)}</td>
                        <td><span className="badge badge-blue">{r.diagnosis}</span></td>
                        <td style={{ fontSize:13 }}>
                          {r.doctor?.user?.name ? `Dr. ${r.doctor.user.name}` : '—'}
                        </td>
                        <td style={{ fontSize:13 }}>{r.prescription || '—'}</td>
                        <td style={{ fontSize:13, maxWidth:200 }}>
                          <div style={{ whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis', maxWidth:180 }}>
                            {r.notes || '—'}
                          </div>
                        </td>
                        <td>
                          <button className="btn btn-secondary btn-xs" onClick={() => setSelected(r)}>
                            View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
        }
      </div>

      {selected && (
        <div className="overlay" onClick={e => e.target === e.currentTarget && setSelected(null)}>
          <div className="modal">
            <div className="modal-hdr">
              <div className="modal-title">Medical Record Detail</div>
              <button className="modal-close" onClick={() => setSelected(null)}>✕</button>
            </div>
            {[
              ['Date',           fmt.date(selected.recordDate)],
              ['Diagnosis',      selected.diagnosis],
              ['Doctor',         selected.doctor?.user?.name ? `Dr. ${selected.doctor.user.name}` : 'Not specified'],
              ['Prescription',   selected.prescription || 'None'],
              ['Clinical Notes', selected.notes || 'None'],
            ].map(([l, v]) => (
              <div key={l} style={{ marginBottom:14 }}>
                <div style={{ fontSize:11, color:'var(--text3)', marginBottom:5, textTransform:'uppercase', letterSpacing:'.06em' }}>{l}</div>
                <div style={{ fontSize:14, color:'var(--text)', padding:'10px 13px', background:'var(--bg3)', borderRadius:8, border:'1px solid var(--border)', lineHeight:1.6 }}>{v}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// PATIENT APPOINTMENTS
// ══════════════════════════════════════════════════════════════════════════════
export function PatientAppointments() {
  const [appointments, setAppointments] = useState([]);
  const [doctors,      setDoctors]      = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [showBook,     setShowBook]     = useState(false);
  const [saving,       setSaving]       = useState(false);
  const [filter,       setFilter]       = useState('ALL');
  const [form, setForm] = useState({ doctorId:'', appointmentTime:'', notes:'' });
  const { user } = useAuth();

  const loadData = useCallback(() => {
    Promise.all([
      api.get('/patients/me/appointments'),
      api.get('/doctors'),
    ]).then(([a, d]) => {
      setAppointments(a);
      setDoctors(d);
    }).catch(() => {
      toast.error('Failed to load appointments');
    }).finally(() => {
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const book = async () => {
    if (!form.appointmentTime) { toast.error('Please select date and time'); return; }
    setSaving(true);
    try {
      await api.post('/appointments/book', {
        doctorId:        form.doctorId ? parseInt(form.doctorId) : undefined,
        appointmentTime: form.appointmentTime,
        notes:           form.notes,
      });
      toast.success('Appointment booked!');
      setShowBook(false);
      setForm({ doctorId:'', appointmentTime:'', notes:'' });
      loadData();
    } catch (e) {
      toast.error(e.message || 'Booking failed');
    }
    setSaving(false);
  };

  const STATUSES = ['ALL', 'PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED'];
  const filtered = filter === 'ALL' ? appointments : appointments.filter(a => a.status === filter);

  return (
    <div>
      <div className="sec-hdr">
        <div className="sec-hdr-left">
          <div className="sec-title">My Appointments</div>
          <div className="sec-subtitle">{appointments.length} total</div>
        </div>
        <div className="sec-hdr-right">
          {filtered.length > 0 && (
            <button className="btn btn-secondary" onClick={() => exportAppointmentsPDF(filtered, user?.name || 'Me')}>
              📥 PDF
            </button>
          )}
          <button className="btn btn-primary" onClick={() => setShowBook(true)}>+ Book Appointment</button>
        </div>
      </div>

      <div style={{ display:'flex', gap:8, marginBottom:18, flexWrap:'wrap' }}>
        {STATUSES.map(s => (
          <button key={s} className={`btn btn-sm ${filter === s ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setFilter(s)}>
            {s}
          </button>
        ))}
      </div>

      <div className="card">
        {loading
          ? <div className="text-center" style={{ padding:'50px' }}><span className="spin" /></div>
          : filtered.length === 0
            ? (
              <div className="empty">
                <div className="empty-icon">📅</div>
                <div className="empty-text">
                  {filter !== 'ALL' ? `No ${filter.toLowerCase()} appointments` : 'No appointments yet'}
                </div>
                <button className="btn btn-primary mt-3" onClick={() => setShowBook(true)}>
                  Book Your First Appointment
                </button>
              </div>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr><th>Date & Time</th><th>Doctor</th><th>Status</th><th>Notes</th></tr>
                  </thead>
                  <tbody>
                    {filtered.map(a => (
                      <tr key={a.id}>
                        <td><strong style={{ fontSize:13 }}>{fmt.datetime(a.appointmentTime)}</strong></td>
                        <td style={{ fontSize:13 }}>
                          {a.doctor?.user?.name ? `Dr. ${a.doctor.user.name}` : 'Any available'}
                        </td>
                        <td><StatusBadge status={a.status} /></td>
                        <td style={{ fontSize:13, color:'var(--text2)' }}>{a.notes || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
        }
      </div>

      {showBook && (
        <div className="overlay" onClick={e => e.target === e.currentTarget && setShowBook(false)}>
          <div className="modal">
            <div className="modal-hdr">
              <div className="modal-title">Book Appointment</div>
              <button className="modal-close" onClick={() => setShowBook(false)}>✕</button>
            </div>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Preferred Doctor (optional)</label>
                <select className="form-select" value={form.doctorId} onChange={e => setForm({ ...form, doctorId: e.target.value })}>
                  <option value="">— Any available doctor —</option>
                  {doctors.map(d => (
                    <option key={d.id} value={d.id}>
                      Dr. {d.user?.name}{d.specialization ? ` — ${d.specialization}` : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Date & Time *</label>
                <input
                  className="form-input"
                  type="datetime-local"
                  value={form.appointmentTime}
                  min={new Date().toISOString().slice(0, 16)}
                  onChange={e => setForm({ ...form, appointmentTime: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Reason for Visit</label>
                <textarea
                  className="form-textarea"
                  placeholder="Briefly describe your symptoms or reason..."
                  value={form.notes}
                  onChange={e => setForm({ ...form, notes: e.target.value })}
                />
              </div>
              <div style={{ display:'flex', gap:10 }}>
                <button className="btn btn-secondary" style={{ flex:1 }} onClick={() => setShowBook(false)}>
                  Cancel
                </button>
                <button className="btn btn-primary" style={{ flex:2, justifyContent:'center' }} onClick={book} disabled={saving}>
                  {saving ? <><span className="spin" /> Booking...</> : 'Confirm Booking'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// PATIENT PROFILE
// ══════════════════════════════════════════════════════════════════════════════
export function PatientProfile() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [edit,    setEdit]    = useState(false);
  const [saving,  setSaving]  = useState(false);
  const [form,    setForm]    = useState({
    age:'', gender:'Male', phoneNumber:'', bloodGroup:'', address:'',
  });

  useEffect(() => {
    let cancelled = false;
    api.get('/patients/me')
      .then(p => {
        if (cancelled) return;
        setProfile(p);
        setForm({
          age:         p.age         || '',
          gender:      p.gender      || 'Male',
          phoneNumber: p.phoneNumber || '',
          bloodGroup:  p.bloodGroup  || '',
          address:     p.address     || '',
        });
      })
      .catch(() => { if (!cancelled) toast.error('Failed to load profile'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      const res = await api.put('/patients/me', {
        ...form,
        age: form.age ? parseInt(form.age) : undefined,
      });
      setProfile(res);
      toast.success('Profile updated!');
      setEdit(false);
    } catch (e) {
      toast.error(e.message || 'Update failed');
    }
    setSaving(false);
  };

  if (loading) return <div className="text-center" style={{ padding:'60px' }}><span className="spin" /></div>;

  if (!profile) return (
    <div className="empty">
      <div className="empty-icon">⚠</div>
      <div className="empty-text">Profile not found</div>
    </div>
  );

  const infoRows = [
    ['Age',          profile.age ? `${profile.age} years` : null],
    ['Gender',       profile.gender],
    ['Blood Group',  profile.bloodGroup],
    ['Phone',        profile.phoneNumber],
    ['Member Since', fmt.date(profile.createdAt)],
    ['Address',      profile.address],
  ];

  return (
    <div style={{ maxWidth:640 }}>
      <div className="card">
        <div style={{ display:'flex', alignItems:'center', gap:16, marginBottom:24 }}>
          <div className="avatar" style={{ width:62, height:62, fontSize:24, background:'linear-gradient(135deg,#a855f7,#0099ff)', color:'#fff' }}>
            {profile.user?.name?.charAt(0)}
          </div>
          <div style={{ flex:1 }}>
            <div style={{ fontFamily:"'DM Serif Display',serif", fontSize:22, color:'var(--text)' }}>
              {profile.user?.name}
            </div>
            <div style={{ fontSize:13, color:'var(--text3)' }}>{profile.user?.email}</div>
            <span className="badge badge-purple" style={{ marginTop:5 }}>Patient</span>
          </div>
          <button className="btn btn-secondary btn-sm" onClick={() => setEdit(!edit)}>
            {edit ? '✕ Cancel' : '✏ Edit Profile'}
          </button>
        </div>

        {edit ? (
          <div className="form-grid">
            <div className="form-grid2">
              <div className="form-group">
                <label className="form-label">Age</label>
                <input className="form-input" type="number" placeholder="e.g. 35" value={form.age} onChange={e => setForm({ ...form, age: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Gender</label>
                <select className="form-select" value={form.gender} onChange={e => setForm({ ...form, gender: e.target.value })}>
                  <option>Male</option><option>Female</option><option>Other</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Blood Group</label>
                <select className="form-select" value={form.bloodGroup} onChange={e => setForm({ ...form, bloodGroup: e.target.value })}>
                  <option value="">— Select —</option>
                  {['A+','A-','B+','B-','AB+','AB-','O+','O-'].map(g => <option key={g}>{g}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <input className="form-input" placeholder="Contact number" value={form.phoneNumber} onChange={e => setForm({ ...form, phoneNumber: e.target.value })} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Address</label>
              <textarea className="form-textarea" rows={3} placeholder="Your address" value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} />
            </div>
            <button className="btn btn-primary" onClick={save} disabled={saving} style={{ justifyContent:'center', padding:'11px' }}>
              {saving ? <><span className="spin" /> Saving...</> : '💾 Save Changes'}
            </button>
          </div>
        ) : (
          <div className="form-grid2">
            {infoRows.map(([l, v]) => (
              <div key={l} style={{ padding:'12px 14px', background:'var(--bg3)', borderRadius:10, border:'1px solid var(--border)' }}>
                <div style={{ fontSize:11, color:'var(--text3)', marginBottom:4, textTransform:'uppercase', letterSpacing:'.05em' }}>{l}</div>
                <div style={{ fontSize:14, color: v ? 'var(--text)' : 'var(--text3)' }}>{v || 'Not set'}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
