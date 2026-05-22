import { useState, useEffect, useCallback } from 'react';
import api from '../../api/api';
import { fmt } from '../../utils/helpers';
import { toast } from '../../components/Toast';
 
const BASE = 'http://localhost:2204/api';
 
const CATEGORIES = ['ALL', 'LAB_REPORT', 'PRESCRIPTION', 'SCAN', 'OTHER'];
const CAT_LABELS  = { LAB_REPORT:'Lab Report', PRESCRIPTION:'Prescription', SCAN:'Scan / X-Ray', OTHER:'Other' };
const CAT_ICONS   = { LAB_REPORT:'🧪', PRESCRIPTION:'💊', SCAN:'📡', OTHER:'📄' };
const CAT_COLORS  = { LAB_REPORT:'badge-blue', PRESCRIPTION:'badge-teal', SCAN:'badge-purple', OTHER:'badge-gray' };
 
function fileIcon(contentType) {
  if (!contentType) return '📄';
  if (contentType.startsWith('image/'))     return '🖼';
  if (contentType === 'application/pdf')    return '📕';
  return '📄';
}
 
function fileSize(bytes) {
  if (!bytes) return '—';
  if (bytes < 1024)        return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
 
// Reusable pagination bar
function Pagination({ page, totalPages, onPageChange }) {
  if (totalPages <= 1) return null;
  return (
    <div style={{ display:'flex', alignItems:'center', gap:6, marginTop:18, justifyContent:'center' }}>
      <button className="btn btn-secondary btn-sm" onClick={() => onPageChange(0)}          disabled={page === 0}>«</button>
      <button className="btn btn-secondary btn-sm" onClick={() => onPageChange(page - 1)}   disabled={page === 0}>‹</button>
      {Array.from({ length: totalPages }, (_, i) => (
        <button
          key={i}
          className={`btn btn-sm ${i === page ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => onPageChange(i)}
        >
          {i + 1}
        </button>
      ))}
      <button className="btn btn-secondary btn-sm" onClick={() => onPageChange(page + 1)}       disabled={page === totalPages - 1}>›</button>
      <button className="btn btn-secondary btn-sm" onClick={() => onPageChange(totalPages - 1)} disabled={page === totalPages - 1}>»</button>
    </div>
  );
}
 
export default function PatientFiles() {
  const [files,       setFiles]       = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [uploading,   setUploading]   = useState(false);
  const [catFilter,   setCatFilter]   = useState('ALL');
  const [page,        setPage]        = useState(0);
  const [totalPages,  setTotalPages]  = useState(0);
  const [totalFiles,  setTotalFiles]  = useState(0);
  const [showUpload,  setShowUpload]  = useState(false);
  const [dragOver,    setDragOver]    = useState(false);
  const [preview,     setPreview]     = useState(null); // file to preview
  const [form, setForm] = useState({ file: null, category:'LAB_REPORT', description:'' });
 
  const PAGE_SIZE = 8;
 
  const load = useCallback((pg = 0) => {
    setLoading(true);
    api.get(`/files/mine?page=${pg}&size=${PAGE_SIZE}`)
      .then(data => {
        setFiles(data.content);
        setPage(data.page);
        setTotalPages(data.totalPages);
        setTotalFiles(data.totalElements);
      })
      .catch(() => toast.error('Failed to load files'))
      .finally(() => setLoading(false));
  }, []);
 
  useEffect(() => { load(0); }, [load]);
 
  // ── Upload ────────────────────────────────────────────────────────────────
  const upload = async () => {
    if (!form.file) { toast.error('Please select a file'); return; }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file',        form.file);
      fd.append('category',    form.category);
      fd.append('description', form.description);
      await api.postForm('/files/upload', fd);
      toast.success('File uploaded!');
      setShowUpload(false);
      setForm({ file: null, category:'LAB_REPORT', description:'' });
      load(0);
    } catch (e) {
      toast.error(e.message || 'Upload failed');
    }
    setUploading(false);
  };
 
  // ── Share toggle ──────────────────────────────────────────────────────────
  const toggleShare = async (id) => {
    try {
      const updated = await api.patch(`/files/${id}/share`);
      setFiles(prev => prev.map(f => f.id === id ? updated : f));
      toast.success(updated.sharedWithDoctor ? 'Now shared with your doctor' : 'Sharing removed');
    } catch { toast.error('Could not update sharing'); }
  };
 
  // ── Delete ────────────────────────────────────────────────────────────────
  const deleteFile = async (id) => {
    if (!window.confirm('Delete this file? This cannot be undone.')) return;
    try {
      await api.del(`/files/${id}`);
      toast.success('File deleted');
      load(page);
    } catch { toast.error('Delete failed'); }
  };
 
  // ── Drag & drop ───────────────────────────────────────────────────────────
  const onDrop = e => {
    e.preventDefault(); setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f) { setForm(prev => ({ ...prev, file: f })); setShowUpload(true); }
  };
 
  const onFileInput = e => {
    const f = e.target.files[0];
    if (f) setForm(prev => ({ ...prev, file: f }));
  };
 
  // Filter client-side on category (server returns all categories per page)
  const displayed = catFilter === 'ALL' ? files : files.filter(f => f.category === catFilter);
 
  const token = () => {
    try { return JSON.parse(sessionStorage.getItem('cc_user'))?.token || ''; } catch { return ''; }
  };
 
  const downloadUrl = (id, inline = false) =>
    `${BASE}/files/download/${id}?inline=${inline}`;
 
  return (
    <div>
      <div className="sec-hdr">
        <div className="sec-hdr-left">
          <div className="sec-title">My Files</div>
          <div className="sec-subtitle">{totalFiles} files uploaded</div>
        </div>
        <button className="btn btn-primary" onClick={() => setShowUpload(true)}>
          + Upload File
        </button>
      </div>
 
      {/* Info banner */}
      <div className="info-box mb-4" style={{ borderLeft:'3px solid var(--accent5)' }}>
        🔒 <strong>Your files are private by default.</strong> Toggle the share switch on any file to make it visible to your doctor. You can turn sharing off at any time.
      </div>
 
      {/* Category tabs */}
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
 
      {/* Drop zone */}
      <div
        onDragOver={e => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        style={{ marginBottom:16 }}
      >
        {dragOver && (
          <div style={{ border:'2px dashed var(--accent)', borderRadius:12, padding:'24px', textAlign:'center', background:'rgba(0,201,167,.06)', color:'var(--accent)', fontSize:14 }}>
            Drop your file here
          </div>
        )}
      </div>
 
      {/* File grid */}
      <div className="card">
        {loading
          ? <div className="text-center" style={{ padding:'50px' }}><span className="spin" /></div>
          : displayed.length === 0
            ? (
              <div className="empty">
                <div className="empty-icon">📁</div>
                <div className="empty-text">No files yet</div>
                <div className="empty-sub">Upload lab reports, prescriptions, or scans to keep them organised</div>
                <button className="btn btn-primary mt-3" onClick={() => setShowUpload(true)}>
                  Upload Your First File
                </button>
              </div>
            ) : (
              <>
                <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(260px,1fr))', gap:14 }}>
                  {displayed.map(f => (
                    <div key={f.id} style={{ background:'var(--bg3)', border:`1px solid ${f.sharedWithDoctor ? 'rgba(0,201,167,.3)' : 'var(--border)'}`, borderRadius:12, padding:'16px', display:'flex', flexDirection:'column', gap:10 }}>
 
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
 
                      {/* Category + description */}
                      <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                        <span className={`badge ${CAT_COLORS[f.category] || 'badge-gray'}`}>
                          {CAT_ICONS[f.category]} {CAT_LABELS[f.category] || f.category}
                        </span>
                      </div>
                      {f.description && (
                        <div style={{ fontSize:12, color:'var(--text2)', lineHeight:1.4 }}>{f.description}</div>
                      )}
 
                      {/* Shared indicator */}
                      <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                        <div
                          onClick={() => toggleShare(f.id)}
                          style={{ display:'flex', alignItems:'center', gap:6, cursor:'pointer', padding:'5px 10px', borderRadius:20, background: f.sharedWithDoctor ? 'rgba(0,201,167,.12)' : 'var(--bg)', border:`1px solid ${f.sharedWithDoctor ? 'rgba(0,201,167,.3)' : 'var(--border)'}`, fontSize:12, color: f.sharedWithDoctor ? 'var(--accent)' : 'var(--text3)', transition:'all .15s', userSelect:'none' }}
                        >
                          <span>{f.sharedWithDoctor ? '👁 Shared with doctor' : '🔒 Private'}</span>
                          {/* Toggle pill */}
                          <div style={{ width:28, height:16, borderRadius:8, background: f.sharedWithDoctor ? 'var(--accent)' : 'var(--border2)', position:'relative', transition:'background .2s', flexShrink:0 }}>
                            <div style={{ width:12, height:12, borderRadius:'50%', background:'#fff', position:'absolute', top:2, left: f.sharedWithDoctor ? 14 : 2, transition:'left .2s' }} />
                          </div>
                        </div>
                      </div>
 
                      {/* Actions */}
                      <div style={{ display:'flex', gap:6, marginTop:'auto' }}>
                        <a
                          href={downloadUrl(f.id, true)}
                          target="_blank"
                          rel="noreferrer"
                          className="btn btn-secondary btn-xs"
                          style={{ textDecoration:'none', flex:1, justifyContent:'center' }}
                          onClick={e => {
                            // Add auth header workaround: open with fetch, create blob URL
                            e.preventDefault();
                            fetch(downloadUrl(f.id, true), { headers:{ Authorization:`Bearer ${token()}` } })
                              .then(r => r.blob())
                              .then(blob => {
                                const url = URL.createObjectURL(blob);
                                window.open(url, '_blank');
                              })
                              .catch(() => toast.error('Could not open file'));
                          }}
                        >
                          👁 View
                        </a>
                        <button
                          className="btn btn-secondary btn-xs"
                          style={{ flex:1, justifyContent:'center' }}
                          onClick={() => {
                            fetch(downloadUrl(f.id, false), { headers:{ Authorization:`Bearer ${token()}` } })
                              .then(r => r.blob())
                              .then(blob => {
                                const url  = URL.createObjectURL(blob);
                                const link = document.createElement('a');
                                link.href  = url;
                                link.download = f.originalName;
                                link.click();
                                URL.revokeObjectURL(url);
                              })
                              .catch(() => toast.error('Download failed'));
                          }}
                        >
                          ⬇ Download
                        </button>
                        <button className="btn btn-danger btn-xs" onClick={() => deleteFile(f.id)}>🗑</button>
                      </div>
                    </div>
                  ))}
                </div>
 
                <Pagination page={page} totalPages={totalPages} onPageChange={load} />
              </>
            )
        }
      </div>
 
      {/* Upload Modal */}
      {showUpload && (
        <div className="overlay" onClick={e => e.target === e.currentTarget && setShowUpload(false)}>
          <div className="modal">
            <div className="modal-hdr">
              <div className="modal-title">Upload File</div>
              <button className="modal-close" onClick={() => setShowUpload(false)}>✕</button>
            </div>
            <div className="form-grid">
              {/* Drop / select */}
              <label style={{ cursor:'pointer' }}>
                <input type="file" accept=".jpg,.jpeg,.png,.webp,.pdf,.doc,.docx" onChange={onFileInput} style={{ display:'none' }} />
                <div className="upload-zone">
                  {form.file
                    ? (
                      <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                        <span style={{ fontSize:28 }}>{fileIcon(form.file.type)}</span>
                        <div>
                          <div style={{ fontSize:13.5, color:'var(--text)', fontWeight:500 }}>{form.file.name}</div>
                          <div style={{ fontSize:12, color:'var(--text3)', marginTop:2 }}>{fileSize(form.file.size)}</div>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div style={{ fontSize:36, marginBottom:8 }}>📁</div>
                        <div style={{ color:'var(--text2)', fontSize:14 }}>Click to browse or drag & drop</div>
                        <div style={{ color:'var(--text3)', fontSize:12, marginTop:4 }}>
                          JPG, PNG, PDF, DOC, DOCX · Max 10 MB
                        </div>
                      </>
                    )
                  }
                </div>
              </label>
 
              {/* Category */}
              <div className="form-group">
                <label className="form-label">Category</label>
                <select className="form-select" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
                  {Object.entries(CAT_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>{CAT_ICONS[k]} {v}</option>
                  ))}
                </select>
              </div>
 
              {/* Description */}
              <div className="form-group">
                <label className="form-label">Description (optional)</label>
                <textarea
                  className="form-textarea"
                  rows={2}
                  placeholder="e.g. Blood test from Apollo Hospital, March 2024"
                  value={form.description}
                  onChange={e => setForm({ ...form, description: e.target.value })}
                />
              </div>
 
              <div className="info-box">
                🔒 Files are <strong>private</strong> after upload. You can share individual files with your doctor from the files list.
              </div>
 
              <div style={{ display:'flex', gap:10 }}>
                <button className="btn btn-secondary" style={{ flex:1 }} onClick={() => setShowUpload(false)}>
                  Cancel
                </button>
                <button className="btn btn-primary" style={{ flex:2, justifyContent:'center' }} onClick={upload} disabled={uploading || !form.file}>
                  {uploading ? <><span className="spin" /> Uploading...</> : '⬆ Upload File'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
 
// Export the Pagination component so other pages can use it
export { Pagination };