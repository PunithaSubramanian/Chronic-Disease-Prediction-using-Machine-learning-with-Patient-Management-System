import { useState, useEffect } from 'react';
import api from '../../api/api';
import { fmt, exportRecordsPDF } from '../../utils/helpers';
import { toast } from '../../components/Toast';
 
export default function DoctorRecords() {
  const [records,  setRecords]  = useState([]);
  const [patients, setPatients] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [filter,   setFilter]   = useState('');
  const [showAdd,  setShowAdd]  = useState(false);
  const [showEdit, setShowEdit] = useState(null);
  const [saving,   setSaving]   = useState(false);
  const BLANK = { patientId:'', diagnosis:'', prescription:'', notes:'' };
  const [form, setForm] = useState(BLANK);
 
  const load = () => {
    Promise.all([api.get('/medical-records'), api.get('/patients')])
      .then(([r, p]) => { setRecords(r); setPatients(p); })
      .catch(() => toast.error('Failed to load records'))
      .finally(() => setLoading(false));
  };
 
  useEffect(() => {
    load();
  }, []);
 
  const save = async (isEdit = false) => {
    if (!form.diagnosis.trim()) { toast.error('Diagnosis is required'); return; }
    if (!isEdit && !form.patientId) { toast.error('Please select a patient'); return; }
    setSaving(true);
    try {
      if (isEdit) {
        await api.put(`/medical-records/${showEdit.id}`, form);
        toast.success('Record updated!');
      } else {
        await api.post('/medical-records', { ...form, patientId: parseInt(form.patientId) });
        toast.success('Record added!');
      }
      load(); setShowAdd(false); setShowEdit(null); setForm(BLANK);
    } catch (e) { toast.error(e.message || 'Failed to save'); }
    setSaving(false);
  };
 
  const del = async id => {
    if (!window.confirm('Delete this record?')) return;
    try { await api.del(`/medical-records/${id}`); setRecords(r => r.filter(x => x.id !== id)); toast.success('Deleted'); }
    catch { toast.error('Delete failed'); }
  };
 
  const openEdit = r => { setForm({ patientId: r.patient?.id || '', diagnosis: r.diagnosis || '', prescription: r.prescription || '', notes: r.notes || '' }); setShowEdit(r); };
 
  const [page, setPage] = useState(0);
  const PAGE_SIZE = 10;
 
  const filtered    = filter ? records.filter(r => r.patient?.id === parseInt(filter)) : records;
  const totalPages  = Math.ceil(filtered.length / PAGE_SIZE);
  const paginated   = filtered.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);
 
  return (
    <div>
      <div className="sec-hdr">
        <div className="sec-hdr-left">
          <div className="sec-title">Medical Records</div>
          <div className="sec-subtitle">{records.length} records on file</div>
        </div>
        <div className="sec-hdr-right">
          {filtered.length > 0 && <button className="btn btn-secondary" onClick={() => exportRecordsPDF(filtered, filter ? patients.find(p=>p.id===parseInt(filter))?.user?.name : 'All Patients')}>📥 PDF</button>}
          <button className="btn btn-primary" onClick={() => { setForm(BLANK); setShowAdd(true); }}>+ Add Record</button>
        </div>
      </div>
 
      <div className="card">
        <div style={{ display:'flex', gap:10, marginBottom:16, flexWrap:'wrap' }}>
          <select className="form-select" value={filter} onChange={e => setFilter(e.target.value)} style={{ maxWidth:220 }}>
            <option value="">All Patients</option>
            {patients.map(p => <option key={p.id} value={p.id}>{p.user?.name}</option>)}
          </select>
          {filter && <button className="btn btn-secondary btn-sm" onClick={() => setFilter('')}>✕ Clear</button>}
        </div>
 
        {loading ? <div className="text-center" style={{padding:'50px'}}><span className="spin"/></div>
        : filtered.length === 0 ? <div className="empty"><div className="empty-icon">📋</div><div className="empty-text">No records found</div></div>
        : <div className="table-wrap">
            <table>
              <thead><tr><th>Patient</th><th>Diagnosis</th><th>Prescription</th><th>Notes</th><th>Date</th><th>Actions</th></tr></thead>
              <tbody>
                {paginated.map(r => (
                  <tr key={r.id}>
                    <td><strong>{r.patient?.user?.name || '—'}</strong></td>
                    <td><span className="badge badge-blue">{r.diagnosis}</span></td>
                    <td style={{fontSize:13}}>{r.prescription || '—'}</td>
                    <td style={{fontSize:13,maxWidth:200}}>
                      <div style={{whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis',maxWidth:180}}>{r.notes || '—'}</div>
                    </td>
                    <td style={{fontSize:13}}>{fmt.date(r.recordDate)}</td>
                    <td>
                      <div style={{display:'flex',gap:6}}>
                        <button className="btn btn-secondary btn-xs" onClick={() => openEdit(r)}>✏</button>
                        <button className="btn btn-danger btn-xs" onClick={() => del(r.id)}>🗑</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        }
      </div>
 
      {/* Add/Edit Modal */}
      {(showAdd || showEdit) && (
        <div className="overlay" onClick={e => e.target===e.currentTarget && (setShowAdd(false)||setShowEdit(null))}>
          <div className="modal">
            <div className="modal-hdr">
              <div className="modal-title">{showEdit ? 'Edit Record' : 'Add Medical Record'}</div>
              <button className="modal-close" onClick={() => { setShowAdd(false); setShowEdit(null); }}>✕</button>
            </div>
            <div className="form-grid">
              {!showEdit && (
                <div className="form-group">
                  <label className="form-label">Patient *</label>
                  <select className="form-select" value={form.patientId} onChange={e => setForm({...form,patientId:e.target.value})}>
                    <option value="">— Select patient —</option>
                    {patients.map(p => <option key={p.id} value={p.id}>{p.user?.name}</option>)}
                  </select>
                </div>
              )}
              {showEdit && (
                <div style={{padding:'10px',background:'var(--bg3)',borderRadius:8,fontSize:13,color:'var(--text2)'}}>
                  Patient: <strong style={{color:'var(--text)'}}>{showEdit.patient?.user?.name}</strong>
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Diagnosis *</label>
                <input className="form-input" placeholder="e.g. Type 2 Diabetes Mellitus" value={form.diagnosis} onChange={e => setForm({...form,diagnosis:e.target.value})} />
              </div>
              <div className="form-group">
                <label className="form-label">Prescription</label>
                <input className="form-input" placeholder="e.g. Metformin 500mg twice daily" value={form.prescription} onChange={e => setForm({...form,prescription:e.target.value})} />
              </div>
              <div className="form-group">
                <label className="form-label">Clinical Notes</label>
                <textarea className="form-textarea" rows={4} placeholder="Observations, follow-up instructions..." value={form.notes} onChange={e => setForm({...form,notes:e.target.value})} />
              </div>
              <div style={{display:'flex',gap:10}}>
                <button className="btn btn-secondary" style={{flex:1}} onClick={() => { setShowAdd(false); setShowEdit(null); }}>Cancel</button>
                <button className="btn btn-primary" style={{flex:2,justifyContent:'center'}} onClick={() => save(!!showEdit)} disabled={saving}>
                  {saving ? <><span className="spin"/> Saving...</> : showEdit ? 'Update Record' : 'Save Record'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
