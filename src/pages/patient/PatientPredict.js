import { useState, useEffect, useRef } from 'react';
import api from '../../api/api';
import { fmt, DiseaseTag, TypeBadge, exportPredictionsPDF } from '../../utils/helpers';
import { toast } from '../../components/Toast';

const SYMPTOMS = [
  {key:'fever',label:'Fever',icon:'🌡'},{key:'fatigue',label:'Fatigue',icon:'😴'},
  {key:'weightLoss',label:'Weight Loss',icon:'⚖'},{key:'frequentUrination',label:'Frequent Urination',icon:'💧'},
  {key:'chestPain',label:'Chest Pain',icon:'❤'},{key:'shortnessOfBreath',label:'Breathlessness',icon:'🫁'},
  {key:'wheezing',label:'Wheezing',icon:'💨'},{key:'nausea',label:'Nausea',icon:'🤢'},
  {key:'jaundice',label:'Jaundice',icon:'🟡'},{key:'swelling',label:'Swelling',icon:'🦵'},
];
const RISK = [
  {key:'smoking',label:'Smoking',icon:'🚬'},{key:'alcohol',label:'Alcohol Use',icon:'🍺'},
  {key:'familyHistory',label:'Family History of Disease',icon:'🧬'},
];
const LABS = [
  {key:'bmi',label:'BMI',placeholder:'e.g. 25.4'},{key:'glucose',label:'Blood Glucose (mg/dL)',placeholder:'e.g. 95'},
  {key:'bloodPressure',label:'Diastolic BP (mmHg)',placeholder:'e.g. 80'},{key:'cholesterol',label:'Cholesterol (mg/dL)',placeholder:'e.g. 190'},
  {key:'hemoglobin',label:'Hemoglobin (g/dL)',placeholder:'e.g. 13.5'},{key:'creatinine',label:'Creatinine (mg/dL)',placeholder:'e.g. 1.0'},
  {key:'alt',label:'ALT / SGPT (U/L)',placeholder:'e.g. 30'},{key:'oxygenSaturation',label:'O₂ Saturation (%)',placeholder:'e.g. 98'},
];
const DEF = Object.fromEntries([...LABS.map(l=>[l.key,'']), ...SYMPTOMS.map(s=>[s.key,0]), ...RISK.map(r=>[r.key,0])]);

export default function PatientPredict() {
  const [tab,        setTab]        = useState('form');
  const [form,       setForm]       = useState(DEF);
  const [result,     setResult]     = useState(null);
  const [busy,       setBusy]       = useState(false);
  const [transcript, setTranscript] = useState('');
  const [recording,  setRecording]  = useState(false);
  const [imgFile,    setImgFile]    = useState(null);
  const [imgPreview, setImgPreview] = useState(null);
  const [history,    setHistory]    = useState([]);
  const recRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    api.get('/patients/me/predictions')
      .then(data => { if (!cancelled) setHistory(data); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  const tog = k => setForm(f => ({...f,[k]:f[k]?0:1}));

  const refreshHistory = () => {
    api.get('/patients/me/predictions').then(data => setHistory(data)).catch(() => {});
  };
  // ── Form ──────────────────────────────────────────────────────────────────
  const runForm = async () => {
    setBusy(true); setResult(null);
    try {
      const res = await api.post('/predict', {
        ...form,
        bmi:parseFloat(form.bmi)||undefined, glucose:parseFloat(form.glucose)||undefined,
        bloodPressure:parseFloat(form.bloodPressure)||undefined, cholesterol:parseFloat(form.cholesterol)||undefined,
        hemoglobin:parseFloat(form.hemoglobin)||undefined, creatinine:parseFloat(form.creatinine)||undefined,
        alt:parseFloat(form.alt)||undefined, oxygenSaturation:parseFloat(form.oxygenSaturation)||undefined,
      });
      setResult(res); toast.success('Prediction ready!'); refreshHistory();
    } catch (e) { toast.error(e.message || 'Prediction failed'); }
    setBusy(false);
  };

  // ── Voice ─────────────────────────────────────────────────────────────────
  const startRec = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { toast.error('Use Google Chrome for voice input'); return; }
    const r = new SR();
    r.continuous = true; r.interimResults = true; r.lang = 'en-US';
    r.onresult = e => setTranscript(Array.from(e.results).map(x=>x[0].transcript).join(' '));
    r.onerror  = () => { toast.error('Microphone error'); setRecording(false); };
    r.onend    = () => setRecording(false);
    r.start(); recRef.current = r; setRecording(true);
  };
  const stopRec = () => { recRef.current?.stop(); setRecording(false); };

  const runVoice = async () => {
    if (!transcript.trim()) { toast.error('Please speak or type symptoms'); return; }
    setBusy(true); setResult(null);
    try {
      const res = await api.post('/predict/voice', { transcript });
      setResult(res); toast.success('Voice prediction ready!'); refreshHistory();
    } catch (e) { toast.error(e.message || 'Voice prediction failed'); }
    setBusy(false);
  };

  // ── Image ─────────────────────────────────────────────────────────────────
  const onImg = e => { const f=e.target.files[0]; if(f){ setImgFile(f); setImgPreview(URL.createObjectURL(f)); } };
  const runImage = async () => {
    if (!imgFile) { toast.error('Please upload an image'); return; }
    setBusy(true); setResult(null);
    try {
      const fd = new FormData(); fd.append('image', imgFile);
      const res = await api.postForm('/predict/image', fd);
      setResult(res); toast.success(`Found ${res.fields_found||0} lab values!`); refreshHistory();
    } catch (e) { toast.error(e.message || 'Image prediction failed'); }
    setBusy(false);
  };

  return (
    <div>
      <div style={{ display:'grid', gridTemplateColumns:'1.3fr 0.7fr', gap:18 }}>

        {/* Left */}
        <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
          <div className="info-box" style={{ borderLeft:'3px solid var(--accent5)' }}>
            🔒 <strong>Private & Secure:</strong> Your prediction results are stored securely and only visible to you and your assigned doctor.
          </div>

          <div className="card">
            <div className="tabs">
              {[['form','📋 Manual Form'],['voice','🎙 Voice'],['image','📷 Lab Report']].map(([k,l]) => (
                <button key={k} className={`tab-btn ${tab===k?'on':'off'}`} onClick={() => setTab(k)}>{l}</button>
              ))}
            </div>

            {/* FORM */}
            {tab==='form' && <>
              <div style={{ fontSize:11, color:'var(--text3)', textTransform:'uppercase', letterSpacing:'.08em', marginBottom:10 }}>
                Lab Values (leave blank if unknown — defaults will be used)
              </div>
              <div className="form-grid2 mb-4">
                {LABS.map(f => (
                  <div key={f.key} className="form-group">
                    <label className="form-label">{f.label}</label>
                    <input className="form-input" type="number" step="0.1" placeholder={f.placeholder} value={form[f.key]} onChange={e => setForm(p=>({...p,[f.key]:e.target.value}))} />
                  </div>
                ))}
              </div>
              <div style={{ fontSize:11, color:'var(--text3)', textTransform:'uppercase', letterSpacing:'.08em', marginBottom:10 }}>Symptoms I'm Experiencing</div>
              <div className="sym-grid mb-4">
                {SYMPTOMS.map(s => (
                  <div key={s.key} className={`sym-item ${form[s.key]?'on':''}`} onClick={() => tog(s.key)}>
                    <div className="sym-check">{form[s.key] && <span style={{color:'#000',fontSize:10,fontWeight:800}}>✓</span>}</div>
                    <div><div className="sym-icon">{s.icon}</div><div className="sym-lbl">{s.label}</div></div>
                  </div>
                ))}
              </div>
              <div style={{ fontSize:11, color:'var(--text3)', textTransform:'uppercase', letterSpacing:'.08em', marginBottom:10 }}>Risk Factors</div>
              <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:10, marginBottom:18 }}>
                {RISK.map(s => (
                  <div key={s.key} className={`sym-item ${form[s.key]?'on':''}`} onClick={() => tog(s.key)}>
                    <div className="sym-check">{form[s.key] && <span style={{color:'#000',fontSize:10,fontWeight:800}}>✓</span>}</div>
                    <div><div className="sym-icon">{s.icon}</div><div className="sym-lbl">{s.label}</div></div>
                  </div>
                ))}
              </div>
              <button className="btn btn-primary w-full" style={{justifyContent:'center',padding:'13px'}} onClick={runForm} disabled={busy}>
                {busy?<><span className="spin"/> Analyzing...</>:'🧠 Get My Prediction'}
              </button>
            </>}

            {/* VOICE */}
            {tab==='voice' && <div className="form-grid">
              <div className="info-box">
                <strong>How to use:</strong> Click "Start Recording" and describe how you feel in your own words — for example:<br/>
                <em style={{color:'var(--accent)',marginTop:6,display:'block'}}>"I've been feeling very tired lately. I have chest pain and shortness of breath. My father had a heart condition."</em>
              </div>
              <div className="text-center">
                {!recording
                  ? <button className="btn btn-primary" style={{padding:'12px 32px',fontSize:15}} onClick={startRec}>🎙 Start Recording</button>
                  : <button className="btn btn-danger"  style={{padding:'12px 32px',fontSize:15}} onClick={stopRec}>⏹ Stop</button>
                }
                {recording && <div style={{fontSize:12,color:'var(--accent)',marginTop:8,animation:'pulse 1s infinite'}}>● Listening...</div>}
              </div>
              <div className="form-group">
                <label className="form-label">Your Transcript</label>
                <textarea className="form-textarea" rows={5} value={transcript} onChange={e=>setTranscript(e.target.value)} placeholder="Your words will appear here — you can also type directly..." style={{borderColor:recording?'var(--accent)':undefined}} />
              </div>
              <button className="btn btn-primary w-full" style={{justifyContent:'center',padding:'13px'}} onClick={runVoice} disabled={busy||!transcript.trim()}>
                {busy?<><span className="spin"/> Analyzing...</>:'🧠 Analyze My Symptoms'}
              </button>
            </div>}

            {/* IMAGE */}
            {tab==='image' && <div className="form-grid">
              <div className="info-box">
                <strong>Upload your lab report:</strong> We'll automatically read values like blood glucose, hemoglobin, creatinine and more from the image.
              </div>
              <label style={{cursor:'pointer'}}>
                <input type="file" accept="image/*" onChange={onImg} style={{display:'none'}} />
                <div className="upload-zone">
                  {imgPreview
                    ? <img src={imgPreview} alt="Report" style={{maxHeight:200,maxWidth:'100%',borderRadius:8}} />
                    : <><div style={{fontSize:40,marginBottom:10}}>📷</div>
                       <div style={{color:'var(--text2)',fontSize:14}}>Click to upload your lab report</div>
                       <div style={{color:'var(--text3)',fontSize:12,marginTop:5}}>JPG, PNG, JPEG · Max 10MB</div></>
                  }
                </div>
              </label>
              {imgFile && <div style={{fontSize:12,color:'var(--accent)'}}>✓ {imgFile.name}</div>}
              <button className="btn btn-primary w-full" style={{justifyContent:'center',padding:'13px'}} onClick={runImage} disabled={busy||!imgFile}>
                {busy?<><span className="spin"/> Reading & Predicting...</>:'📷 Extract Values & Predict'}
              </button>
            </div>}
          </div>

          {/* Result */}
          {result && (
            <div className="pred-result">
              <div style={{fontSize:13,color:'var(--text3)'}}>Your Result</div>
              <div className="pred-disease">{result.predicted_disease}</div>
              <DiseaseTag disease={result.predicted_disease} />
              <div style={{fontSize:13,color:'var(--text2)',marginTop:10}}>Confidence: <strong style={{color:'var(--accent)'}}>{fmt.pct(result.confidence)}</strong></div>
              <div className="conf-bar"><div className="conf-fill" style={{width:fmt.pct(result.confidence)}}/></div>
              {result.transcript && (
                <div style={{fontSize:12,color:'var(--text3)',fontStyle:'italic',marginTop:8,padding:'8px',background:'rgba(0,0,0,.2)',borderRadius:7}}>
                  "{result.transcript.slice(0,160)}{result.transcript.length>160?'…':''}"
                </div>
              )}
              {result.extracted_labs && Object.keys(result.extracted_labs).length > 0 && (
                <div style={{marginTop:12,textAlign:'left'}}>
                  <div style={{fontSize:11,color:'var(--text3)',marginBottom:6}}>VALUES DETECTED IN IMAGE</div>
                  <div style={{display:'flex',flexWrap:'wrap',gap:5}}>
                    {Object.entries(result.extracted_labs).map(([k,v]) => <span key={k} className="chip">{k.replace(/_/g,' ')}: {v}</span>)}
                  </div>
                </div>
              )}
              {result.all_probabilities && (
                <div style={{marginTop:16,textAlign:'left'}}>
                  <div style={{fontSize:11,color:'var(--text3)',marginBottom:10,textTransform:'uppercase',letterSpacing:'.08em'}}>All Probabilities</div>
                  {Object.entries(result.all_probabilities).sort(([,a],[,b])=>b-a).map(([d,p]) => (
                    <div key={d} className="prob-row">
                      <div className="prob-row-hdr"><span style={{color:'var(--text2)'}}>{d}</span><span style={{color:'var(--accent)'}}>{fmt.pct(p)}</span></div>
                      <div className="prob-bar"><div className="prob-fill" style={{width:fmt.pct(p)}}/></div>
                    </div>
                  ))}
                </div>
              )}
              <div style={{fontSize:12,color:'var(--text3)',marginTop:14,padding:'10px',background:'rgba(0,0,0,.15)',borderRadius:8}}>
                ⚕ This is AI-assisted screening only. Please consult your doctor for a proper diagnosis.
              </div>
            </div>
          )}
        </div>

        {/* Right: history */}
        <div className="card" style={{alignSelf:'start'}}>
          <div className="flex-between mb-3">
            <div>
              <div className="card-title">My History</div>
              <div style={{fontSize:12,color:'var(--text3)'}}>{history.length} predictions</div>
            </div>
            {history.length > 0 && <button className="btn btn-secondary btn-sm" onClick={() => exportPredictionsPDF(history,'Me')}>📥 PDF</button>}
          </div>
          {history.length === 0
            ? <div className="empty"><div className="empty-icon">🧠</div><div className="empty-text">No predictions yet</div></div>
            : <div style={{display:'flex',flexDirection:'column',gap:9}}>
                {history.slice(0,10).map((p,i) => (
                  <div key={p.id||i} style={{padding:'11px',background:'var(--bg3)',borderRadius:10,border:'1px solid var(--border)'}}>
                    <div className="flex-between">
                      <div style={{fontSize:12,color:'var(--text3)'}}>{fmt.date(p.predictedAt)}</div>
                      <DiseaseTag disease={p.predictedDisease} />
                    </div>
                    <div className="flex-between mt-2">
                      <TypeBadge type={p.predictionType||'FORM'} />
                      <span style={{fontSize:11,color:'var(--accent)',fontWeight:600}}>{fmt.pct(p.confidence||0)}</span>
                    </div>
                  </div>
                ))}
              </div>
          }
        </div>
      </div>
    </div>
  );
}
