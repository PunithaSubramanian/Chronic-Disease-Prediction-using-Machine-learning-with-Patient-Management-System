import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/api';

const BLANK = {
  name:'', email:'', password:'', confirmPassword:'',
  // doctor
  specialization:'', qualification:'', licenseNumber:'', hospitalName:'', department:'', phoneNumber:'', experienceYears:'',
  // patient
  age:'', gender:'Male', bloodGroup:'', address:'',
};

export default function AuthPage() {
  const { login }          = useAuth();
  const [mode, setMode]    = useState('login');   // login | register
  const [role, setRole]    = useState('PATIENT');
  const [form, setForm]    = useState(BLANK);
  const [error, setError]  = useState('');
  const [busy, setBusy]    = useState(false);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const submit = async () => {
    setError('');
    if (mode === 'register') {
      if (!form.name.trim())  return setError('Full name is required');
      if (!form.email.trim()) return setError('Email is required');
      if (form.password.length < 6) return setError('Password must be at least 6 characters');
      if (form.password !== form.confirmPassword) return setError('Passwords do not match');
    }
    if (!form.email.trim() || !form.password) return setError('Email and password are required');

    setBusy(true);
    try {
      const payload = mode === 'login'
        ? { email: form.email.trim(), password: form.password }
        : {
            name: form.name.trim(),
            email: form.email.trim(),
            password: form.password,
            role,
            // doctor fields
            specialization: form.specialization || undefined,
            qualification:  form.qualification  || undefined,
            licenseNumber:  form.licenseNumber  || undefined,
            hospitalName:   form.hospitalName   || undefined,
            department:     form.department     || undefined,
            phoneNumber:    form.phoneNumber    || undefined,
            experienceYears:form.experienceYears ? parseInt(form.experienceYears) : undefined,
            // patient fields
            age:        form.age    ? parseInt(form.age) : undefined,
            gender:     form.gender || undefined,
            bloodGroup: form.bloodGroup || undefined,
            address:    form.address    || undefined,
          };

      const res = await (mode === 'login' ? api.login(payload) : api.register(payload));
      if (res?.token) {
        login(res);
      } else {
        setError(typeof res === 'string' ? res : 'Something went wrong. Please try again.');
      }
    } catch (e) {
      setError(e.message || 'Could not connect to server. Make sure the backend is running.');
    }
    setBusy(false);
  };

  return (
    <div style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', background:'var(--bg)', padding:'20px' }}>
      <div style={{ width:'100%', maxWidth:500 }}>

        {/* Logo */}
        <div className="text-center mb-4">
          <div style={{ width:58, height:58, background:'linear-gradient(135deg,var(--accent),var(--accent2))', borderRadius:16, display:'inline-flex', alignItems:'center', justifyContent:'center', fontSize:28, marginBottom:14 }}>⚕</div>
          <div style={{ fontFamily:"'DM Serif Display',serif", fontSize:30, color:'var(--text)' }}>ChronicCare</div>
          <div style={{ fontSize:13, color:'var(--text3)', marginTop:4 }}>Disease Prediction System</div>
        </div>

        <div className="card">
          {/* Role selector */}
          <div style={{ display:'flex', gap:8, padding:4, background:'var(--bg3)', borderRadius:10, marginBottom:22 }}>
            {['PATIENT','DOCTOR'].map(r => (
              <button key={r} onClick={() => setRole(r)} style={{
                flex:1, padding:'9px', borderRadius:7, border:'none', cursor:'pointer',
                fontFamily:"'DM Sans',sans-serif", fontSize:13.5, fontWeight: role===r ? 600 : 400,
                background: role===r ? (r==='DOCTOR' ? 'var(--accent)' : 'var(--accent5)') : 'transparent',
                color: role===r ? '#000' : 'var(--text3)', transition:'all .15s',
              }}>
                {r === 'DOCTOR' ? '👨‍⚕️ Doctor' : '🧑 Patient'}
              </button>
            ))}
          </div>

          <div className="form-grid">
            {/* Register fields */}
            {mode === 'register' && (
              <div className="form-group">
                <label className="form-label">Full Name *</label>
                <input className="form-input" placeholder="e.g. Dr. Arjun Sharma" value={form.name} onChange={e => set('name', e.target.value)} />
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Email Address *</label>
              <input className="form-input" type="email" placeholder="you@example.com" value={form.email} onChange={e => set('email', e.target.value)} />
            </div>

            <div className="form-group">
              <label className="form-label">Password *</label>
              <input className="form-input" type="password" placeholder={mode==='register' ? 'Min. 6 characters' : 'Your password'} value={form.password} onChange={e => set('password', e.target.value)} onKeyDown={e => e.key==='Enter' && submit()} />
            </div>

            {mode === 'register' && (
              <div className="form-group">
                <label className="form-label">Confirm Password *</label>
                <input className="form-input" type="password" placeholder="Repeat password" value={form.confirmPassword} onChange={e => set('confirmPassword', e.target.value)} />
              </div>
            )}

            {/* Doctor extra fields */}
            {mode === 'register' && role === 'DOCTOR' && <>
              <div style={{ height:1, background:'var(--border)', margin:'4px 0' }} />
              <div style={{ fontSize:12, color:'var(--text3)', letterSpacing:'.08em', textTransform:'uppercase' }}>Doctor Details</div>
              <div className="form-grid2">
                <div className="form-group">
                  <label className="form-label">Specialization</label>
                  <input className="form-input" placeholder="e.g. Cardiology" value={form.specialization} onChange={e => set('specialization', e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">Qualification</label>
                  <input className="form-input" placeholder="e.g. MBBS, MD" value={form.qualification} onChange={e => set('qualification', e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">Hospital / Clinic</label>
                  <input className="form-input" placeholder="Hospital name" value={form.hospitalName} onChange={e => set('hospitalName', e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">Department</label>
                  <input className="form-input" placeholder="e.g. ICU, OPD" value={form.department} onChange={e => set('department', e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">License Number</label>
                  <input className="form-input" placeholder="Medical council no." value={form.licenseNumber} onChange={e => set('licenseNumber', e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">Experience (Years)</label>
                  <input className="form-input" type="number" placeholder="e.g. 10" value={form.experienceYears} onChange={e => set('experienceYears', e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone Number</label>
                  <input className="form-input" placeholder="Contact number" value={form.phoneNumber} onChange={e => set('phoneNumber', e.target.value)} />
                </div>
              </div>
            </>}

            {/* Patient extra fields */}
            {mode === 'register' && role === 'PATIENT' && <>
              <div style={{ height:1, background:'var(--border)', margin:'4px 0' }} />
              <div style={{ fontSize:12, color:'var(--text3)', letterSpacing:'.08em', textTransform:'uppercase' }}>Patient Details</div>
              <div className="form-grid2">
                <div className="form-group">
                  <label className="form-label">Age</label>
                  <input className="form-input" type="number" placeholder="e.g. 35" value={form.age} onChange={e => set('age', e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">Gender</label>
                  <select className="form-select" value={form.gender} onChange={e => set('gender', e.target.value)}>
                    <option>Male</option><option>Female</option><option>Other</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Blood Group</label>
                  <select className="form-select" value={form.bloodGroup} onChange={e => set('bloodGroup', e.target.value)}>
                    <option value="">— Select —</option>
                    {['A+','A-','B+','B-','AB+','AB-','O+','O-'].map(g => <option key={g}>{g}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Phone Number</label>
                  <input className="form-input" placeholder="Contact number" value={form.phoneNumber} onChange={e => set('phoneNumber', e.target.value)} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Address</label>
                <textarea className="form-textarea" rows={2} placeholder="Your address" value={form.address} onChange={e => set('address', e.target.value)} />
              </div>
            </>}

            {/* Error */}
            {error && (
              <div style={{ padding:'10px 13px', background:'rgba(255,107,107,.08)', border:'1px solid rgba(255,107,107,.2)', borderRadius:9, color:'var(--accent3)', fontSize:13 }}>
                {error}
              </div>
            )}

            {/* Submit */}
            <button className="btn btn-primary" onClick={submit} disabled={busy} style={{ justifyContent:'center', padding:'13px', fontSize:14, marginTop:4 }}>
              {busy
                ? <><span className="spin" /> Please wait...</>
                : mode === 'login'
                  ? `Sign In as ${role === 'DOCTOR' ? 'Doctor' : 'Patient'}`
                  : `Create ${role === 'DOCTOR' ? 'Doctor' : 'Patient'} Account`
              }
            </button>

            {/* Toggle */}
            <div className="text-center" style={{ fontSize:13, color:'var(--text3)' }}>
              {mode === 'login' ? "Don't have an account?" : 'Already have an account?'}
              <span
                style={{ color:'var(--accent)', cursor:'pointer', marginLeft:6, fontWeight:500 }}
                onClick={() => { setMode(m => m==='login' ? 'register' : 'login'); setError(''); setForm(BLANK); }}
              >
                {mode === 'login' ? 'Register' : 'Sign In'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
