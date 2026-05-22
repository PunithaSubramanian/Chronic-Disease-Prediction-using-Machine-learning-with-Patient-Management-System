import { useState } from 'react';
import { useAuth } from './context/AuthContext';
import Toasts, { useToasts } from './components/Toast';
import Sidebar from './components/Sidebar';
import AuthPage from './pages/auth/AuthPage';

// Doctor pages
import DoctorDashboard    from './pages/doctor/DoctorDashboard';
import DoctorPatients     from './pages/doctor/DoctorPatients';
import DoctorPredictions  from './pages/doctor/DoctorPredictions';
import DoctorRecords      from './pages/doctor/DoctorRecords';
import DoctorAppointments from './pages/doctor/DoctorAppointments';
import DoctorProfile      from './pages/doctor/DoctorProfile';
import DoctorPatientFiles from './pages/doctor/DoctorPatientFiles';

// Patient pages
import PatientDashboard  from './pages/patient/PatientDashboard';
import PatientPredict    from './pages/patient/PatientPredict';
import PatientFiles     from './pages/patient/PatientFiles';
import { PatientRecords, PatientAppointments, PatientProfile } from './pages/patient/PatientPages';

const DOCTOR_META = {
  dashboard:         { title: 'Dashboard',           subtitle: 'Overview & Analytics' },
  patients:          { title: 'All Patients',         subtitle: 'Registered patient records' },
  'patient-files':   { title: 'Patient Files',        subtitle: 'Files shared by patient' },
  predictions:       { title: 'Disease Predictions',  subtitle: 'Form · Voice · Image analysis' },
  records:           { title: 'Medical Records',       subtitle: 'Manage patient clinical records' },
  appointments:      { title: 'Appointments',          subtitle: 'Schedule & manage patient visits' },
  profile:           { title: 'Doctor Profile',        subtitle: 'Your professional details' },
};

const PATIENT_META = {
  dashboard:          { title: 'My Dashboard',        subtitle: 'Your health overview' },
  predict:            { title: 'Get a Prediction',    subtitle: 'Form · Voice · Image — private & secure' },
  'my-files':         { title: 'My Files',            subtitle: 'Upload & manage your health documents' },
  'my-records':       { title: 'My Medical Records',  subtitle: 'Your health history on file' },
  'my-appointments':  { title: 'My Appointments',     subtitle: 'Upcoming and past visits' },
  profile:            { title: 'My Profile',          subtitle: 'Personal & health information' },
};

export default function App() {
  const { user } = useAuth();
  const toasts   = useToasts();
  const [page, setPage] = useState('dashboard');
 
  // For doctor → patient files drill-down
  const [viewingPatient, setViewingPatient] = useState(null); // { id, name }
 
  if (!user) {
    return (
      <>
        <Toasts list={toasts} />
        <AuthPage />
      </>
    );
  }
 
  const isDoctor = user.role === 'DOCTOR';
  const meta = (isDoctor ? DOCTOR_META : PATIENT_META)[page] || { title: 'ChronicCare', subtitle: '' };
 
  // Doctor: navigate to a specific patient's files
  const openPatientFiles = (patient) => {
    setViewingPatient(patient);
    setPage('patient-files');
  };
 
  const renderPage = () => {
    if (isDoctor) {
      switch (page) {
        case 'dashboard':
          return <DoctorDashboard />;
        case 'patients':
          return <DoctorPatients onViewFiles={openPatientFiles} />;
        case 'patient-files':
          return viewingPatient
            ? <DoctorPatientFiles
                patientId={viewingPatient.id}
                patientName={viewingPatient.name}
                onBack={() => setPage('patients')}
              />
            : <DoctorPatients onViewFiles={openPatientFiles} />;
        case 'predictions':
          return <DoctorPredictions />;
        case 'records':
          return <DoctorRecords />;
        case 'appointments':
          return <DoctorAppointments />;
        case 'profile':
          return <DoctorProfile />;
        default:
          return <DoctorDashboard />;
      }
    } else {
      switch (page) {
        case 'dashboard':
          return <PatientDashboard navigate={setPage} />;
        case 'predict':
          return <PatientPredict />;
        case 'my-files':
          return <PatientFiles />;
        case 'my-records':
          return <PatientRecords />;
        case 'my-appointments':
          return <PatientAppointments />;
        case 'profile':
          return <PatientProfile />;
        default:
          return <PatientDashboard navigate={setPage} />;
      }
    }
  };
 
  return (
    <>
      <Toasts list={toasts} />
      <div className="layout">
        <Sidebar page={page} setPage={p => { setPage(p); setViewingPatient(null); }} />
        <div className="main">
          <div className="topbar">
            <div className="topbar-left">
              <div className="page-title">{meta.title}</div>
              <div className="page-subtitle">{meta.subtitle}</div>
            </div>
            <div className="topbar-right">
              <div className="api-pill">
                <div className="pulse-dot" />
                <span>API: localhost:2204</span>
              </div>
            </div>
          </div>
          <div className="page" key={page}>
            {renderPage()}
          </div>
        </div>
      </div>
    </>
  );
}