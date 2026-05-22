import { useAuth } from '../context/AuthContext';
 
const DOCTOR_MENU = [
  { key:'dashboard',    label:'Dashboard',       icon:'◉' },
  { key:'patients',     label:'All Patients',    icon:'👥' },
  { key:'predictions',  label:'Predictions',     icon:'🧠' },
  { key:'records',      label:'Medical Records', icon:'📋' },
  { key:'appointments', label:'Appointments',    icon:'📅' },
  { key:'profile',      label:'My Profile',      icon:'👨‍⚕️' },
];
 
const PATIENT_MENU = [
  { key:'dashboard',       label:'My Dashboard',    icon:'◉' },
  { key:'predict',         label:'Get Prediction',  icon:'🧠' },
  { key:'my-files',        label:'My Files',        icon:'📁' },
  { key:'my-records',      label:'My Records',      icon:'📋' },
  { key:'my-appointments', label:'Appointments',    icon:'📅' },
  { key:'profile',         label:'My Profile',      icon:'🧑' },
];
 
export default function Sidebar({ page, setPage }) {
  const { user, logout } = useAuth();
  const isDoctor = user?.role === 'DOCTOR';
  const menu     = isDoctor ? DOCTOR_MENU : PATIENT_MENU;
  const accent   = isDoctor ? '#00c9a7' : '#a855f7';
 
  return (
    <div className="sidebar">
      {/* Logo */}
      <div className="sidebar-logo">
        <div className="logo-mark">
          <div className="logo-icon" style={{ background:`linear-gradient(135deg,${accent},${isDoctor?'#0099ff':'#0099ff'})` }}>⚕</div>
          <div>
            <div className="logo-text">ChronicCare</div>
            <div className="logo-sub">{isDoctor ? 'Doctor Portal' : 'Patient Portal'}</div>
          </div>
        </div>
      </div>
 
      {/* Nav */}
      <nav className="sidebar-nav">
        <div className="nav-label">Menu</div>
        {menu.map(item => (
          <div
            key={item.key}
            className={`nav-item ${page === item.key ? 'active' : ''}`}
            onClick={() => setPage(item.key)}
            style={page === item.key ? { '--accent': accent } : {}}
          >
            <span className="nav-icon">{item.icon}</span>
            {item.label}
          </div>
        ))}
      </nav>
 
      {/* Footer */}
      <div className="sidebar-footer">
        <div className="user-card">
          <div
            className="avatar"
            style={{
              width: 32, height: 32, fontSize: 13,
              background: `linear-gradient(135deg,${accent},#0099ff)`,
              color: '#000',
            }}
          >
            {(user?.name || '?').charAt(0).toUpperCase()}
          </div>
          <div style={{ flex:1, minWidth:0 }}>
            <div className="user-name">{user?.name}</div>
            <div className="user-role">{isDoctor ? 'Doctor' : 'Patient'}</div>
          </div>
        </div>
        <button
          className="btn btn-danger btn-sm"
          style={{ width:'100%', justifyContent:'center' }}
          onClick={logout}
        >
          🚪 Sign Out
        </button>
      </div>
    </div>
  );
}
