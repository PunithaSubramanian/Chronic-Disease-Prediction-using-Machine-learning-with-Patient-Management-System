import { useState, useEffect, useCallback } from 'react';
import api from '../../api/api';
import { fmt } from '../../utils/helpers';
import { toast } from '../../components/Toast';
import { Pagination } from '../patient/PatientFiles';
 
const BASE = 'http://localhost:2204/api';
 
const CAT_LABELS = { LAB_REPORT:'Lab Report', PRESCRIPTION:'Prescription', SCAN:'Scan / X-Ray', OTHER:'Other' };
const CAT_ICONS  = { LAB_REPORT:'🧪', PRESCRIPTION:'💊', SCAN:'📡', OTHER:'📄' };
const CAT_COLORS = { LAB_REPORT:'badge-blue', PRESCRIPTION:'badge-teal', SCAN:'badge-purple', OTHER:'badge-gray' };
 
function fileIcon(ct) {
  if (!ct) return '📄';
  if (ct.startsWith('image/')) return '🖼';
  if (ct === 'application/pdf') return '📕';
  return '📄';
}
function fileSize(b) {
  if (!b) return '—';
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b/1024).toFixed(1)} KB`;
  return `${(b/(1024*1024)).toFixed(1)} MB`;
}
 
export default function DoctorPatientFiles({ patientId, patientName, onBack }) {
  const [files,      setFiles]      = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [page,       setPage]       = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalFiles, setTotalFiles] = useState(0);
  const [catFilter,  setCatFilter]  = useState('ALL');
 
  const PAGE_SIZE = 8;
 
  const load = useCallback((pg = 0) => {
    setLoading(true);
    api.get(`/files/patient/${patientId}/shared?page=${pg}&size=${PAGE_SIZE}`)
      .then(data => {
        setFiles(data.content);
        setPage(data.page);
        setTotalPages(data.totalPages);
        setTotalFiles(data.totalElements);
      })
      .catch(() => toast.error('Failed to load files'))
      .finally(() => setLoading(false));
  }, [patientId]);
 
  useEffect(() => { load(0); }, [load]);
 
  const token = () => {
    try { return JSON.parse(sessionStorage.getItem('cc_user'))?.token || ''; } catch { return ''; }
  };
 
  const viewFile = (id, name) => {
    fetch(`${BASE}/files/download/${id}?inline=true`, { headers:{ Authorization:`Bearer ${token()}` } })
      .then(r => r.blob())
      .then(blob => {
        const url = URL.createObjectURL(blob);
        window.open(url, '_blank');
      })
      .catch(() => toast.error('Could not open file'));
  };
 
  const downloadFile = (id, name) => {
    fetch(`${BASE}/files/download/${id}?inline=false`, { headers:{ Authorization:`Bearer ${token()}` } })
      .then(r => r.blob())
      .then(blob => {
        const url  = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href  = url; link.download = name; link.click();
        URL.revokeObjectURL(url);
      })
      .catch(() => toast.error('Download failed'));
  };
 
  const CATEGORIES = ['ALL', 'LAB_REPORT', 'PRESCRIPTION', 'SCAN', 'OTHER'];
  const displayed  = catFilter === 'ALL' ? files : files.filter(f => f.category === catFilter);
 
  return (
    <div>
      {/* Header */}
      <div className="sec-hdr">
        <div className="sec-hdr-left">
          <button className="btn btn-secondary btn-sm" onClick={onBack} style={{ marginBottom:6 }}>
            ← Back to Patients
          </button>
          <div className="sec-title">Shared Files — {patientName}</div>
          <div className="sec-subtitle">
            {totalFiles} file{totalFiles !== 1 ? 's' : ''} shared by patient
          </div>
        </div>
      </div>
 
      {/* Info */}
      <div className="info-box mb-4" style={{ borderLeft:'3px solid var(--accent2)' }}>
        👁 You can only view files the patient has chosen to share with you. The patient controls sharing at any time.
      </div>
 
      {/* Category filter */}
      <div style={{ display:'flex', gap:8, marginBottom:18, flexWrap:'wrap' }}>
        {CATEGORIES.map(c => (
          <button
            key={c}
            className={`btn btn-sm ${catFilter === c ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setCatFilter(c)}
          >
            {c === 'ALL' ? 'All Files' : `${CAT_ICONS[c]} ${CAT_LABELS[c]}`}
          </button>
        ))}
      </div>
 
      {/* Files */}
      <div className="card">
        {loading
          ? <div className="text-center" style={{ padding:'50px' }}><span className="spin" /></div>
          : displayed.length === 0
            ? (
              <div className="empty">
                <div className="empty-icon">📁</div>
                <div className="empty-text">
                  {catFilter === 'ALL'
                    ? 'No files shared yet'
                    : `No ${CAT_LABELS[catFilter]} files shared`}
                </div>
                <div className="empty-sub">
                  The patient hasn't shared any {catFilter === 'ALL' ? '' : CAT_LABELS[catFilter].toLowerCase() + ' '}files with you yet
                </div>
              </div>
            ) : (
              <>
                <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(260px,1fr))', gap:14 }}>
                  {displayed.map(f => (
                    <div key={f.id} style={{ background:'var(--bg3)', border:'1px solid rgba(0,201,167,.2)', borderRadius:12, padding:'16px', display:'flex', flexDirection:'column', gap:10 }}>
 
                      {/* File header */}
                      <div style={{ display:'flex', alignItems:'flex-start', gap:10 }}>
                        <div style={{ fontSize:28, flexShrink:0 }}>{fileIcon(f.contentType)}</div>
                        <div style={{ flex:1, minWidth:0 }}>
                          <div style={{ fontSize:13.5, color:'var(--text)', fontWeight:500, wordBreak:'break-all', lineHeight:1.3 }}>
                            {f.originalName}
                          </div>
                          <div style={{ fontSize:11, color:'var(--text3)', marginTop:3 }}>
                            {fileSize(f.fileSize)} · {fmt.date(f.uploadedAt)}
                          </div>
                        </div>
                      </div>
 
                      {/* Category */}
                      <span className={`badge ${CAT_COLORS[f.category] || 'badge-gray'}`} style={{ alignSelf:'flex-start' }}>
                        {CAT_ICONS[f.category]} {CAT_LABELS[f.category] || f.category}
                      </span>
 
                      {/* Patient's description */}
                      {f.description && (
                        <div style={{ fontSize:12, color:'var(--text2)', lineHeight:1.4 }}>
                          {f.description}
                        </div>
                      )}
 
                      {/* Shared badge */}
                      <div style={{ fontSize:11, color:'var(--accent)', display:'flex', alignItems:'center', gap:5 }}>
                        <span>👁</span> Shared by patient
                      </div>
 
                      {/* Actions */}
                      <div style={{ display:'flex', gap:6, marginTop:'auto' }}>
                        <button
                          className="btn btn-secondary btn-xs"
                          style={{ flex:1, justifyContent:'center' }}
                          onClick={() => viewFile(f.id, f.originalName)}
                        >
                          👁 View
                        </button>
                        <button
                          className="btn btn-primary btn-xs"
                          style={{ flex:1, justifyContent:'center' }}
                          onClick={() => downloadFile(f.id, f.originalName)}
                        >
                          ⬇ Download
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
 
                <Pagination page={page} totalPages={totalPages} onPageChange={load} />
              </>
            )
        }
      </div>
    </div>
  );
}