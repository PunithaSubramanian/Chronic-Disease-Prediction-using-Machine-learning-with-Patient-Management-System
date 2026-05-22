import { useState, useEffect } from 'react';
import api from '../../api/api';
import { fmt, DiseaseTag, exportPatientProfilePDF } from '../../utils/helpers';
import { toast } from '../../components/Toast';
 
export default function DoctorPatients({ onViewFiles }) {
  const [patients,  setPatients]  = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [search,    setSearch]    = useState('');
  const [page,      setPage]      = useState(0);
  const [selected,  setSelected]  = useState(null);
  const [patDetail, setPatDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
 
  const PAGE_SIZE = 8;
 
  useEffect(() => {
    let cancelled = false;
    api.get('/patients')
      .then(data => { if (!cancelled) setPatients(data); })
      .catch(() => { if (!cancelled) toast.error('Failed to load patients'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);
 
  const openPatient = async pat => {
    setSelected(pat);
    setPatDetail(null);
    setDetailLoading(true);
    try {
      const [predictions, records, appointments] = await Promise.all([
        api.get(`/predictions/patient/${pat.id}`),
        api.get(`/medical-records/patient/${pat.id}`),
        api.get(`/appointments/patient/${pat.id}`),
      ]);
      setPatDetail({ predictions, records, appointments });
    } catch { toast.error('Failed to load patient details'); }
    setDetailLoading(false);
  };
 
  const filtered = patients.filter(p =>
    [p.user?.name, p.user?.email, p.phoneNumber, p.bloodGroup]
      .some(v => v?.toLowerCase().includes(search.toLowerCase()))
  );
 
  // Client-side pagination on filtered results
  const totalPages  = Math.ceil(filtered.length / PAGE_SIZE);
  const paginated   = filtered.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);
  const handleSearch = (val) => { setSearch(val); setPage(0); };
 
  return (
    <div>
      <div className="sec-hdr">
        <div className="sec-hdr-left">
          <div className="sec-title">All Patients</div>
          <div className="sec-subtitle">{patients.length} registered patients</div>
        </div>
      </div>
 
      <div className="card">
        <div style={{ marginBottom:16 }}>
          <input className="form-input" placeholder="🔍  Search by name, email, phone, blood group..." value={search} onChange={e => handleSearch(e.target.value)} style={{ maxWidth:380 }} />
        </div>
 
        {loading
          ? <div className="text-center" style={{ padding:'50px' }}><span className="spin" /></div>
          : filtered.length === 0
            ? <div className="empty"><div className="empty-icon">👥</div><div className="empty-text">No patients found</div></div>
            : <>
                <div className="table-wrap">
                  <table>
                    <thead><tr>
                      <th>Patient</th><th>Age / Gender</th><th>Blood Group</th>
                      <th>Phone</th><th>Joined</th><th>Actions</th>
                    </tr></thead>
                    <tbody>
                      {paginated.map(p => (
                        <tr key={p.id}>
                          <td>
                            <div className="flex-center gap-2">
                              <div className="avatar" style={{ width:32, height:32, fontSize:13, background:`linear-gradient(135deg,${p.gender==='Female'?'#00c9a7,#008f76':'#0099ff,#0066cc'})` }}>
                                {p.user?.name?.charAt(0)}
                              </div>
                              <div>
                                <strong>{p.user?.name}</strong>
                                <div style={{ fontSize:11, color:'var(--text3)' }}>{p.user?.email}</div>
                              </div>
                            </div>
                          </td>
                          <td>
                            {p.age ? `${p.age} yrs` : '—'}
                            {p.gender && <span className={`badge ${p.gender==='Female'?'badge-teal':'badge-blue'}`} style={{ marginLeft:6 }}>{p.gender}</span>}
                          </td>
                          <td>{p.bloodGroup ? <span className="badge badge-red">{p.bloodGroup}</span> : '—'}</td>
                          <td>{p.phoneNumber || '—'}</td>
                          <td>{fmt.date(p.createdAt)}</td>
                          <td>
                            <div style={{ display:'flex', gap:6 }}>
                              <button className="btn btn-secondary btn-xs" onClick={() => openPatient(p)}>Detail</button>
                              {onViewFiles && (
                                <button
                                  className="btn btn-blue btn-xs"
                                  onClick={() => onViewFiles({ id: p.id, name: p.user?.name })}
                                >
                                  📁 Files
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
 
                {/* Pagination */}
                {totalPages > 1 && (
                  <div style={{ display:'flex', alignItems:'center', gap:6, marginTop:18, justifyContent:'center' }}>
                    <button className="btn btn-secondary btn-sm" onClick={() => setPage(0)}           disabled={page === 0}>«</button>
                    <button className="btn btn-secondary btn-sm" onClick={() => setPage(p => p - 1)} disabled={page === 0}>‹</button>
                    {Array.from({ length: totalPages }, (_, i) => (
                      <button key={i} className={`btn btn-sm ${i === page ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setPage(i)}>
                        {i + 1}
                      </button>
                    ))}
                    <button className="btn btn-secondary btn-sm" onClick={() => setPage(p => p + 1)} disabled={page === totalPages - 1}>›</button>
                    <button className="btn btn-secondary btn-sm" onClick={() => setPage(totalPages - 1)} disabled={page === totalPages - 1}>»</button>
                  </div>
                )}
                <div style={{ textAlign:'center', fontSize:12, color:'var(--text3)', marginTop:8 }}>
                  Showing {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, filtered.length)} of {filtered.length} patients
                </div>
              </>
        }
      </div>
 
      {/* Patient Detail Modal */}
      {selected && (
        <div className="overlay" onClick={e => e.target === e.currentTarget && setSelected(null)}>
          <div className="modal modal-lg">
            <div className="modal-hdr">
              <div className="modal-title">
                <div className="flex-center gap-2">
                  <div className="avatar" style={{ width:36, height:36, fontSize:15, background:'linear-gradient(135deg,#0099ff,#0066cc)' }}>
                    {selected.user?.name?.charAt(0)}
                  </div>
                  {selected.user?.name}
                </div>
              </div>
              <div className="flex-center gap-2">
                {patDetail && (
                  <button className="btn btn-secondary btn-sm" onClick={() => exportPatientProfilePDF(selected, patDetail.predictions, patDetail.records, patDetail.appointments)}>
                    📥 PDF
                  </button>
                )}
                <button className="modal-close" onClick={() => setSelected(null)}>✕</button>
              </div>
            </div>
 
            {/* Profile info */}
            <div className="g2 mb-3">
              {[
                ['Email',       selected.user?.email],
                ['Age',         selected.age ? `${selected.age} years` : null],
                ['Gender',      selected.gender],
                ['Blood Group', selected.bloodGroup],
                ['Phone',       selected.phoneNumber],
                ['Address',     selected.address],
              ].map(([l, v]) => (
                <div key={l} style={{ padding:'10px 13px', background:'var(--bg3)', borderRadius:9, border:'1px solid var(--border)' }}>
                  <div style={{ fontSize:11, color:'var(--text3)', marginBottom:3 }}>{l}</div>
                  <div style={{ fontSize:13.5, color: v ? 'var(--text)' : 'var(--text3)' }}>{v || 'Not provided'}</div>
                </div>
              ))}
            </div>
 
            {detailLoading
              ? <div className="text-center" style={{ padding:'30px' }}><span className="spin" /></div>
              : patDetail && <>
                  {/* Latest prediction */}
                  {patDetail.predictions.length > 0 && (
                    <div className="mb-3">
                      <div style={{ fontSize:12, color:'var(--text3)', marginBottom:8, textTransform:'uppercase', letterSpacing:'.08em' }}>Latest Prediction</div>
                      <div style={{ display:'flex', alignItems:'center', gap:12, padding:'12px 14px', background:'var(--bg3)', borderRadius:10, border:'1px solid var(--border)' }}>
                        <DiseaseTag disease={patDetail.predictions[0].predictedDisease} />
                        <span style={{ fontSize:13, color:'var(--accent)' }}>{fmt.pct(patDetail.predictions[0].confidence)}</span>
                        <span style={{ fontSize:12, color:'var(--text3)', marginLeft:'auto' }}>{fmt.date(patDetail.predictions[0].predictedAt)}</span>
                      </div>
                    </div>
                  )}
 
                  {/* Recent records */}
                  {patDetail.records.length > 0 && (
                    <div className="mb-3">
                      <div style={{ fontSize:12, color:'var(--text3)', marginBottom:8, textTransform:'uppercase', letterSpacing:'.08em' }}>Recent Records ({patDetail.records.length})</div>
                      {patDetail.records.slice(0,3).map(r => (
                        <div key={r.id} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'10px 14px', background:'var(--bg3)', borderRadius:9, border:'1px solid var(--border)', marginBottom:6 }}>
                          <div>
                            <span className="badge badge-blue">{r.diagnosis}</span>
                            {r.prescription && <span style={{ fontSize:12, color:'var(--text3)', marginLeft:8 }}>{r.prescription}</span>}
                          </div>
                          <span style={{ fontSize:12, color:'var(--text3)' }}>{fmt.date(r.recordDate)}</span>
                        </div>
                      ))}
                    </div>
                  )}
 
                  {/* Summary counts */}
                  <div className="g3">
                    {[
                      { label:'Predictions', val: patDetail.predictions.length, color:'var(--accent)' },
                      { label:'Records',     val: patDetail.records.length,     color:'var(--accent2)' },
                      { label:'Appointments',val: patDetail.appointments.length,color:'var(--accent4)' },
                    ].map(s => (
                      <div key={s.label} style={{ padding:'14px', background:'var(--bg3)', borderRadius:9, border:'1px solid var(--border)', textAlign:'center' }}>
                        <div style={{ fontSize:24, fontFamily:"'DM Serif Display',serif", color:s.color }}>{s.val}</div>
                        <div style={{ fontSize:12, color:'var(--text3)', marginTop:3 }}>{s.label}</div>
                      </div>
                    ))}
                  </div>
                </>
            }
          </div>
        </div>
      )}
    </div>
  );
}
