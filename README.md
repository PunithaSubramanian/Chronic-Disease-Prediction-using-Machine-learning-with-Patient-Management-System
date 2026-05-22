# ChronicCare — Spring Boot Backend

## Setup

### 1. Create MySQL Database

```sql
CREATE DATABASE chroniccare;
```

### 2. Configure application.properties

Edit `src/main/resources/application.properties`:

```properties
spring.datasource.password=YOUR_MYSQL_PASSWORD_HERE
```

The database name is already set to `chroniccare`. Tables are auto-created on first run (`ddl-auto=update`).

### 3. Make sure Python ML service is running on port 5000

### 4. Run

```bash
./mvnw spring-boot:run
# Runs on http://localhost:2204
```

## API Endpoints

### Auth (Public)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register doctor or patient |
| POST | `/api/auth/login` | Login, get JWT token |

### Doctor Endpoints (JWT + DOCTOR role)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/doctors/me` | Get own doctor profile |
| PUT | `/api/doctors/me` | Update own profile |
| GET | `/api/doctors/me/appointments` | My appointments |
| GET | `/api/doctors/me/records` | Records I've created |
| GET | `/api/doctors` | List all doctors |
| GET | `/api/patients` | List all patients |
| GET | `/api/predictions/all` | All predictions |
| POST | `/api/medical-records` | Add a medical record |
| PUT | `/api/medical-records/{id}` | Edit a record |
| DELETE | `/api/medical-records/{id}` | Delete a record |
| PATCH | `/api/appointments/{id}/status` | Update appointment status |
| GET | `/api/appointments/all` | All appointments |
| GET | `/api/analytics/dashboard-summary` | Dashboard stats |
| GET | `/api/analytics/disease-distribution` | Disease chart data |
| GET | `/api/analytics/monthly-predictions` | Monthly trend |
| GET | `/api/analytics/appointment-status` | Status counts |

### Patient Endpoints (JWT + PATIENT role)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/patients/me` | Get own profile |
| PUT | `/api/patients/me` | Update own profile |
| GET | `/api/patients/me/summary` | Dashboard summary |
| GET | `/api/patients/me/predictions` | My predictions |
| GET | `/api/patients/me/records` | My medical records |
| GET | `/api/patients/me/appointments` | My appointments |
| POST | `/api/appointments/book` | Book an appointment |

### Both Roles (Authenticated)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/predict` | Form-based prediction |
| POST | `/api/predict/voice` | Voice prediction |
| POST | `/api/predict/image` | Image/OCR prediction |
| GET | `/api/doctors` | List doctors (patient uses to pick doctor) |

## JWT Authentication

Every protected request requires:
```
Authorization: Bearer <token>
```

Token is returned on login/register and expires after 24 hours.

## Entity Relationships

```
User (1) ──── (1) Doctor ──── (many) Appointments
                            ──── (many) MedicalRecords
User (1) ──── (1) Patient ──── (many) Predictions
                             ──── (many) MedicalRecords
                             ──── (many) Appointments
```
