# ChronicCare — React Frontend

## Setup

```bash
npm install
npm start
# Opens at http://localhost:3000
```

## Prerequisites
- Python ML service running on **port 5000**
- Spring Boot backend running on **port 2204**

## Project Structure

```
src/
├── api/
│   └── api.js              # All API calls with JWT auth headers
├── context/
│   └── AuthContext.js      # JWT storage and user state
├── components/
│   ├── Sidebar.js          # Role-based navigation
│   ├── Charts.js           # Pure SVG charts (no library)
│   └── Toast.js            # Notification system
├── pages/
│   ├── auth/
│   │   └── AuthPage.js     # Login + Register (Doctor/Patient)
│   ├── doctor/
│   │   ├── DoctorDashboard.js      # Analytics + charts from DB
│   │   ├── DoctorPatients.js       # All patients + detail view
│   │   ├── DoctorPredictions.js    # Form/Voice/Image prediction
│   │   ├── DoctorRecords.js        # Add/edit/delete medical records
│   │   ├── DoctorAppointments.js   # Manage + update status
│   │   └── DoctorProfile.js        # View + edit doctor profile
│   └── patient/
│       ├── PatientDashboard.js     # Personal health summary
│       ├── PatientPredict.js       # Form/Voice/Image prediction
│       └── PatientPages.js         # Records, Appointments, Profile
└── utils/
    └── helpers.js          # Formatters, badges, PDF export
```

## Features by Role

### Doctor Portal
- Dashboard with live analytics charts (disease distribution, monthly trends, all pulled from DB)
- View all patients — click any patient to see their predictions, records, appointment history
- Run predictions on any patient — 3 methods: form, voice, image OCR
- Add / edit / delete medical records with prescription
- Manage all appointments — confirm, complete, cancel
- Export any module to PDF
- Edit own doctor profile

### Patient Portal
- Personal health dashboard — latest prediction, upcoming appointments, recent records
- Run own predictions — form, voice recording (Chrome), or lab report image upload
- View own medical records (read only — added by doctor)
- Book appointments, choose doctor, view all past visits
- Export own data (predictions, records, appointments) to PDF
- Edit own personal profile

## Voice Prediction
Uses the browser's built-in **Web Speech API** (works best in Chrome).
Patient/doctor clicks record, speaks symptoms in plain English.
Example: *"I've been feeling very tired, I have chest pain and my father had diabetes."*
AI extracts symptom keywords → runs ML prediction.

## Image Prediction
Upload a lab report photo (JPG/PNG).
OCR reads values like glucose, hemoglobin, creatinine automatically.
Falls back to defaults for any undetected values.

## PDF Export
Every module has a "📥 PDF" button.
Uses the browser's print dialog — no library needed.
Exports predictions, medical records, and appointments as formatted reports.
