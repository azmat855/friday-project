 Hospital Management System

 ek React + Vite hospital management frontend aur Express + PostgreSQL backend application hai. Backend Supabase PostgreSQL se `pg` Pool ke zariye connect hota hai. Browser data ko Supabase publishable key ya database password ke saath directly access nahi karta; frontend sirf authenticated Express API ko call karta hai.

## Project Structure

```text
hospital-management/
|-- backend/
|   |-- config/db.js
|   |-- controllers/
|   |-- middleware/
|   |-- routes/
|   |-- scripts/createAdmin.js
|   |-- server.js
|   |-- .env.example
|   `-- package.json
|-- frontend/
|   |-- src/AppNew.jsx
|   |-- src/api.js
|   |-- src/index.css
|   `-- package.json
`-- README.md
```

## Tech Stack

- Frontend: React, Vite, Lucide React
- Backend: Node.js, Express, JWT, bcryptjs
- Database: Supabase PostgreSQL
- Database client: `pg` Pool

## Prerequisites

- Node.js 20.19+ or 22.12+
- Supabase project
- Supabase PostgreSQL password
- Two terminal windows

## 1. Backend Environment Setup

`backend/.env.example` ko local `.env` mein copy karein:

```powershell
Copy-Item backend/.env.example backend/.env
```

`backend/.env` mein ye keys set karein:

```dotenv
PORT=5000
DATABASE_URL=postgresql://postgres.PROJECT_REF:URL_ENCODED_PASSWORD@POOLER_HOST:5432/postgres
JWT_SECRET=replace-with-a-long-random-secret
JWT_EXPIRES_IN=8h
FRONTEND_ORIGIN=http://127.0.0.1:5173
ADMIN_NAME=Hospital Administrator
ADMIN_EMAIL=admin@hospital.com
ADMIN_PASSWORD=your-new-admin-password
```

Important rules:

- `.env` ko Git mein commit na karein.
- Database password chat, screenshots, ya source code mein share na karein.
- Password mein special characters hon to connection string mein URL-encode karein.
- `#` wala password quotes mein rakhein:

```dotenv
ADMIN_PASSWORD="your-password-with-#"
```

- `JWT_SECRET` ko placeholder se replace karein.
- Existing `schema.sql` ko dobara run na karein. Current Supabase live schema ke mutabiq backend already aligned hai.

## 2. Backend Install and Start

```powershell
cd backend
npm install
npm run dev
```

Backend `http://127.0.0.1:5000` par start hona chahiye.

Terminal mein startup success confirm karein:

```text
Database connected
Hospital API listening on port 5000
```

Health check:

```powershell
Invoke-RestMethod http://127.0.0.1:5000/api/health
```

Expected result:

```text
status: ok
 db: connected
```

Root workspace se alternate backend command:

```powershell
node --env-file=backend/.env backend/server.js
```

## 3. Admin Account Setup

Backend environment file save karne ke baad:

```powershell
cd backend
npm run create-admin
```

Script actual behavior:

- `.env` se `ADMIN_NAME`, `ADMIN_EMAIL`, aur `ADMIN_PASSWORD` read karti hai.
- Password ko bcryptjs se hash karti hai.
- Email conflict ho to name, password, aur role ko admin ke mutabiq update karti hai.
- Script baar-baar safely run ki ja sakti hai.
- Password console par print nahi hota.

Login UI mein exact `ADMIN_EMAIL` aur `ADMIN_PASSWORD` use karein.

## 4. Frontend Setup and Start

New terminal mein:

```powershell
cd frontend
npm install
npm run dev -- --host 127.0.0.1
```

Frontend:

```text
http://127.0.0.1:5173
```

Optional separate API URL:

```dotenv
VITE_API_URL=http://127.0.0.1:5000/api
```

Is local setup mein Vite proxy `/api` ko backend `5000` port par forward karta hai.

## Login and Role Workflow

### Admin

Admin complete hospital operations manage kar sakta hai:

- Patients add/edit/delete
- Departments add/edit/delete
- Doctors add/edit/delete
- Appointments add/status update
- Medical records add/list
- Billing add/mark paid
- Dashboard and notifications

### Doctor

Doctor ye workflow use karta hai:

- Patient directory view
- Appointment view/create/status update
- Care team and departments view
- Medical records create/list
- Billing access nahi hota

### Receptionist

Receptionist ye workflow use karta hai:

- Patient directory add/edit/delete
- Appointments add/status update
- Care team and departments view
- Billing add/view/mark paid

## Main Application Workflow

1. Admin account login karein.
2. Departments page par hospital departments create karein.
3. Care team page par doctor create karein. Doctor ke saath linked users account bhi banega.
4. Patients page par patient create karein.
5. Appointments page par patient aur doctor select karke visit schedule karein.
6. Medical records page par diagnosis/treatment aur optional prescription medicine save karein.
7. Billing page par patient, optional appointment, aur PKR amount save karein.
8. Billing entry ko mark paid karein.
9. Dashboard live counts aur notifications refresh karein.

## Live Database Column Map

Current implementation Supabase live schema ke mutabiq hai.

### users

- `id`
- `name`
- `email`
- `password`
- `role`
- `created_at`

Roles:

- `admin`
- `doctor`
- `receptionist`

### patients

- `id`
- `name`
- `age`
- `gender`
- `phone`
- `address`
- `blood_group`
- `created_at`

### doctors

- `id`
- `user_id`
- `department_id`
- `specialization`
- `phone`
- `consultation_fee`

### departments

- `id`
- `name`
- `description`

### appointments

- `id`
- `patient_id`
- `doctor_id`
- `appointment_date`
- `appointment_time`
- `notes`
- `status`
- `created_at`

Allowed appointment status:

- `scheduled`
- `completed`
- `cancelled`

### medical_records

- `id`
- `patient_id`
- `doctor_id`
- `diagnosis`
- `treatment`
- `created_at`

### prescriptions

- `id`
- `record_id`
- `medicine`
- `dosage`
- `duration`

### billing

- `id`
- `patient_id`
- `appointment_id`
- `amount`
- `status`
- `created_at`

Allowed billing status:

- `pending`
- `paid`

## API Routes

### Auth

```text
POST /api/auth/login
GET  /api/auth/me
```

### Patients

```text
GET    /api/patients
POST   /api/patients
PUT    /api/patients/:id
DELETE /api/patients/:id
```

### Doctors

```text
GET    /api/doctors
POST   /api/doctors
PUT    /api/doctors/:id
DELETE /api/doctors/:id
```

### Departments

```text
GET    /api/departments
POST   /api/departments
PUT    /api/departments/:id
DELETE /api/departments/:id
```

### Appointments

```text
GET   /api/appointments
POST  /api/appointments
PATCH /api/appointments/:id/status
```

### Medical Records

```text
GET  /api/medical-records
POST /api/medical-records
```

### Billing

```text
GET   /api/billing
POST  /api/billing
PATCH /api/billing/:id/pay
```

### Dashboard

```text
GET /api/dashboard
GET /api/dashboard/notifications
GET /api/health
```

## Build and Validation

Frontend lint:

```powershell
npm --prefix frontend run lint
```

Frontend production build:

```powershell
npm --prefix frontend run build
```

Backend syntax checks:

```powershell
node --check backend/server.js
node --check backend/config/db.js
Get-ChildItem backend/controllers,backend/routes,backend/scripts -Filter *.js -Recurse | ForEach-Object { node --check $_.FullName }
```

## Currency Format

Billing values database mein numeric/decimal column mein stored hain. UI unhein PKR ke taur par format karti hai:

```text
Rs 1,500
Rs 10,000
```

Database column ko USD/PKR currency enum mein change karne ki zarurat nahi.

## Notifications

Notifications ke liye separate table required nahi. Backend existing live data se notifications banata hai:

- Today ke scheduled appointments
- Pending billing records

Notifications frontend har 60 seconds mein refresh hoti hain. Unread state browser local storage mein rakha jata hai.

## Security Notes

- `.env` ko Git mein commit na karein.
- Database password ko URL encode karein.
- JWT secret ko production mein strong random value se replace karein.
- Private key/CA files ko source repository mein commit na karein.
- Supabase publishable key database password ka alternative nahi.
- Browser se database connection directly expose na karein.

## Common Problems

### Invalid email or password

- `ADMIN_EMAIL` aur login email exactly match hone chahiye.
- `ADMIN_PASSWORD` quoted form mein ho.
- `npm run create-admin` rerun karein.
- Purana password reset ho to database hash update ke liye script rerun karein.

### DATABASE_URL / password authentication failed

- Supabase pooler connection string use karein.
- Username exact pooler format mein ho.
- Password special characters URL-encoded hon.
- Supabase database password changed ho to URL update karein.

### API already running or port 5000 in use

Port listener identify karein:

```powershell
Get-NetTCPConnection -LocalPort 5000 -State Listen
```

Only stale hospital backend process ko stop karein, then backend restart karein.

### Frontend not loading new changes

Browser hard refresh karein:

- Windows: `Ctrl + F5`

Vite process restart karein:

```powershell
cd frontend
npm run dev -- --host 127.0.0.1
```

### Medical record or billing save fails

- Patient aur doctor IDs valid hon.
- Doctor role selected doctor ko create kare.
- Billing amount non-negative numeric ho.
- Appointment optional ho aur valid appointment ID ho.
