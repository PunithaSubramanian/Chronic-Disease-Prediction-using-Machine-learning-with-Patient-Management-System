// ── Formatting ────────────────────────────────────────────────────────────────
export const fmt = {
  date:     d => d ? new Date(d).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' }) : '—',
  datetime: d => d ? new Date(d).toLocaleString('en-IN',    { day:'numeric', month:'short', hour:'2-digit', minute:'2-digit' }) : '—',
  pct:      n => `${Math.round((n || 0) * 100)}%`,
  num:      n => n != null ? n : '—',
};

// ── Name helper ──────────────────────────────────────────────────────────────
export const patName = p => p?.user?.name || p?.name || '—';
export const docName = d => d?.user?.name ? `Dr. ${d.user.name}` : '—';

// ── Badges ───────────────────────────────────────────────────────────────────
export function StatusBadge({ status }) {
  const map = { PENDING:'badge-yellow', CONFIRMED:'badge-blue', COMPLETED:'badge-teal', CANCELLED:'badge-red' };
  return <span className={`badge ${map[status] || 'badge-gray'}`}>{status}</span>;
}

export function DiseaseTag({ disease }) {
  const map = {
    'Healthy':'badge-teal', 'Diabetes':'badge-yellow',
    'Heart Disease':'badge-red', 'Hypertension':'badge-blue',
    'Asthma':'badge-blue', 'Chronic Kidney Disease':'badge-red', 'Liver Disease':'badge-yellow',
  };
  return <span className={`badge ${map[disease] || 'badge-gray'}`}>{disease || '—'}</span>;
}

export function TypeBadge({ type }) {
  const map   = { FORM:'badge-blue', VOICE:'badge-teal', IMAGE:'badge-yellow' };
  const icons = { FORM:'📋', VOICE:'🎙', IMAGE:'📷' };
  return <span className={`badge ${map[type] || 'badge-gray'}`}>{icons[type] || ''} {type || '—'}</span>;
}

// ── Avatar initials ───────────────────────────────────────────────────────────
export function Avatar({ name, size = 32, bg = 'linear-gradient(135deg,#0099ff,#0066cc)' }) {
  const initials = (name || '?').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
  return (
    <div className="avatar" style={{ width: size, height: size, fontSize: size * 0.38, background: bg }}>
      {initials}
    </div>
  );
}

// ── PDF export (browser print dialog) ────────────────────────────────────────
const PDF_STYLE = `
  <style>
    *{box-sizing:border-box;margin:0;padding:0;font-family:'Segoe UI',sans-serif}
    body{background:#fff;color:#111;padding:40px}
    h1{font-size:22px;color:#0a5c4a;margin-bottom:3px}
    .sub{font-size:11px;color:#666;margin-bottom:28px;padding-bottom:12px;border-bottom:1px solid #eee}
    .section{margin-bottom:26px}
    .section h2{font-size:14px;color:#0a5c4a;border-bottom:1px solid #ddd;padding-bottom:6px;margin-bottom:12px;font-weight:600}
    table{width:100%;border-collapse:collapse;font-size:12.5px}
    th{background:#f0faf7;text-align:left;padding:7px 11px;color:#0a5c4a;font-weight:600;border:1px solid #ddd}
    td{padding:7px 11px;border:1px solid #eee;vertical-align:top}
    tr:nth-child(even) td{background:#fafafa}
    .badge{display:inline-block;padding:2px 9px;border-radius:12px;font-size:10.5px;font-weight:600;background:#e0faf3;color:#0a5c4a}
    .footer{margin-top:36px;font-size:10px;color:#aaa;text-align:center;border-top:1px solid #eee;padding-top:12px}
  </style>`;

function openPDF(title, html) {
  const win = window.open('', '_blank');
  win.document.write(`<!DOCTYPE html><html><head><title>${title}</title>${PDF_STYLE}</head><body>
    <h1>⚕ ChronicCare — ${title}</h1>
    <div class="sub">Generated: ${new Date().toLocaleString('en-IN')} &nbsp;|&nbsp; ChronicCare Disease Prediction System</div>
    ${html}
    <div class="footer">AI-assisted report only. Always consult a licensed medical professional for diagnosis and treatment.</div>
  </body></html>`);
  win.document.close();
  win.onload = () => win.print();
}

export function exportPredictionsPDF(list, name = 'Patient') {
  const rows = list.map(p => `<tr>
    <td>${fmt.date(p.predictedAt)}</td>
    <td><span class="badge">${p.predictedDisease}</span></td>
    <td>${Math.round((p.confidence || 0) * 100)}%</td>
    <td>${p.predictionType || 'FORM'}</td>
    <td>${p.bmi || '—'}</td>
    <td>${p.glucose || '—'}</td>
    <td>${p.bloodPressure || '—'}</td>
  </tr>`).join('');
  openPDF(`Prediction Report — ${name}`, `
    <div class="section"><h2>Prediction History (${list.length} records)</h2>
    <table><thead><tr><th>Date</th><th>Disease</th><th>Confidence</th><th>Method</th><th>BMI</th><th>Glucose</th><th>BP</th></tr></thead>
    <tbody>${rows}</tbody></table></div>`);
}

export function exportRecordsPDF(list, name = 'Patient') {
  const rows = list.map(r => `<tr>
    <td>${fmt.date(r.recordDate)}</td>
    <td>${r.diagnosis}</td>
    <td>${r.prescription || '—'}</td>
    <td>${r.doctor?.user?.name ? 'Dr. ' + r.doctor.user.name : '—'}</td>
    <td>${r.notes || '—'}</td>
  </tr>`).join('');
  openPDF(`Medical Records — ${name}`, `
    <div class="section"><h2>Medical Records (${list.length} records)</h2>
    <table><thead><tr><th>Date</th><th>Diagnosis</th><th>Prescription</th><th>Doctor</th><th>Notes</th></tr></thead>
    <tbody>${rows}</tbody></table></div>`);
}

export function exportAppointmentsPDF(list, name = 'Patient') {
  const rows = list.map(a => `<tr>
    <td>${fmt.datetime(a.appointmentTime)}</td>
    <td>${a.patient?.user?.name || a.doctor?.user?.name || '—'}</td>
    <td><span class="badge">${a.status}</span></td>
    <td>${a.notes || '—'}</td>
  </tr>`).join('');
  openPDF(`Appointments — ${name}`, `
    <div class="section"><h2>Appointments (${list.length} total)</h2>
    <table><thead><tr><th>Date & Time</th><th>With</th><th>Status</th><th>Notes</th></tr></thead>
    <tbody>${rows}</tbody></table></div>`);
}

export function exportPatientProfilePDF(patient, predictions, records, appointments) {
  const name = patient?.user?.name || 'Patient';
  openPDF(`Patient Profile — ${name}`, `
    <div class="section"><h2>Personal Information</h2>
    <table><tbody>
      <tr><td><strong>Name</strong></td><td>${name}</td><td><strong>Email</strong></td><td>${patient?.user?.email || '—'}</td></tr>
      <tr><td><strong>Age</strong></td><td>${patient?.age || '—'}</td><td><strong>Gender</strong></td><td>${patient?.gender || '—'}</td></tr>
      <tr><td><strong>Blood Group</strong></td><td>${patient?.bloodGroup || '—'}</td><td><strong>Phone</strong></td><td>${patient?.phoneNumber || '—'}</td></tr>
      <tr><td><strong>Address</strong></td><td colspan="3">${patient?.address || '—'}</td></tr>
    </tbody></table></div>
    <div class="section"><h2>Summary</h2>
    <table><tbody>
      <tr><td><strong>Total Predictions</strong></td><td>${predictions?.length || 0}</td>
          <td><strong>Total Records</strong></td><td>${records?.length || 0}</td>
          <td><strong>Appointments</strong></td><td>${appointments?.length || 0}</td></tr>
    </tbody></table></div>
    ${predictions?.length ? `<div class="section"><h2>Latest Prediction</h2>
    <table><tbody>
      <tr><td><strong>Disease</strong></td><td><span class="badge">${predictions[0].predictedDisease}</span></td>
          <td><strong>Confidence</strong></td><td>${Math.round((predictions[0].confidence||0)*100)}%</td>
          <td><strong>Date</strong></td><td>${fmt.date(predictions[0].predictedAt)}</td></tr>
    </tbody></table></div>` : ''}
  `);
}
