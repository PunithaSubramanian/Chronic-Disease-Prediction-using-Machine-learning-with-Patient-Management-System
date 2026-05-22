import { useState, useEffect } from 'react';
import api from '../../api/api';
import { fmt } from '../../utils/helpers';
import { toast } from '../../components/Toast';

export default function DoctorProfile() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [edit,    setEdit]    = useState(false);
  const [saving,  setSaving]  = useState(false);
  const [form,    setForm]    = useState({});

  useEffect(() => {
    let cancelled = false;
    api.get('/doctors/me')
      .then(d => {
        if (cancelled) return;
        setProfile(d);
        setForm({
          specialization: d.specialization  || '',
          qualification:  d.qualification   || '',
          licenseNumber:  d.licenseNumber   || '',
          hospitalName:   d.hospitalName    || '',
          department:     d.department      || '',
          phoneNumber:    d.phoneNumber     || '',
          experienceYears:d.experienceYears || '',
        });
      })
      .catch(() => { if (!cancelled) toast.error('Failed to load profile'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      const res = await api.put('/doctors/me', { ...form, experienceYears: form.experienceYears ? parseInt(form.experienceYears) : undefined });
      setProfile(res); toast.success('Profile updated!'); setEdit(false);
    } catch (e) { toast.error(e.message || 'Update failed'); }
    setSaving(false);
  };

  if (loading) return <div className="text-center" style={{padding:'60px'}}><span className="spin"/></div>;
  if (!profile) return <div className="empty"><div className="empty-icon">⚠</div><div className="empty-text">Profile not found</div></div>;

  const info = [
    ['Specialization', profile.specialization], ['Qualification', profile.qualification],
    ['License No.',    profile.licenseNumber],   ['Experience',    profile.experienceYears ? `${profile.experienceYears} years` : null],
    ['Hospital',       profile.hospitalName],    ['Department',    profile.department],
    ['Phone',          profile.phoneNumber],     ['Member Since',  fmt.date(profile.createdAt)],
  ];

  return (
    <div style={{ maxWidth:640 }}>
      <div className="card">
        {/* Header */}
        <div style={{ display:'flex', alignItems:'center', gap:16, marginBottom:24 }}>
          <div className="avatar" style={{ width:62, height:62, fontSize:24, background:'linear-gradient(135deg,#0099ff,#0066cc)', color:'#fff' }}>
            {profile.user?.name?.charAt(0)}
          </div>
          <div style={{ flex:1 }}>
            <div style={{ fontFamily:"'DM Serif Display',serif", fontSize:22, color:'var(--text)' }}>Dr. {profile.user?.name}</div>
            <div style={{ fontSize:13, color:'var(--text3)' }}>{profile.user?.email}</div>
            <span className="badge badge-blue" style={{ marginTop:5 }}>Doctor</span>
          </div>
          <button className="btn btn-secondary btn-sm" onClick={() => setEdit(!edit)}>
            {edit ? '✕ Cancel' : '✏ Edit Profile'}
          </button>
        </div>

        {edit ? (
          <div className="form-grid">
            <div className="form-grid2">
              <div className="form-group"><label className="form-label">Specialization</label><input className="form-input" value={form.specialization} onChange={e=>setForm({...form,specialization:e.target.value})} placeholder="e.g. Cardiology"/></div>
              <div className="form-group"><label className="form-label">Qualification</label><input className="form-input" value={form.qualification} onChange={e=>setForm({...form,qualification:e.target.value})} placeholder="e.g. MBBS, MD"/></div>
              <div className="form-group"><label className="form-label">License Number</label><input className="form-input" value={form.licenseNumber} onChange={e=>setForm({...form,licenseNumber:e.target.value})} placeholder="Medical council no."/></div>
              <div className="form-group"><label className="form-label">Experience (Years)</label><input className="form-input" type="number" value={form.experienceYears} onChange={e=>setForm({...form,experienceYears:e.target.value})} placeholder="e.g. 10"/></div>
              <div className="form-group"><label className="form-label">Hospital / Clinic</label><input className="form-input" value={form.hospitalName} onChange={e=>setForm({...form,hospitalName:e.target.value})} placeholder="Hospital name"/></div>
              <div className="form-group"><label className="form-label">Department</label><input className="form-input" value={form.department} onChange={e=>setForm({...form,department:e.target.value})} placeholder="e.g. ICU, OPD"/></div>
              <div className="form-group"><label className="form-label">Phone Number</label><input className="form-input" value={form.phoneNumber} onChange={e=>setForm({...form,phoneNumber:e.target.value})} placeholder="Contact number"/></div>
            </div>
            <button className="btn btn-primary" onClick={save} disabled={saving} style={{ justifyContent:'center', padding:'11px' }}>
              {saving ? <><span className="spin"/> Saving...</> : '💾 Save Changes'}
            </button>
          </div>
        ) : (
          <div className="form-grid2">
            {info.map(([l, v]) => (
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
