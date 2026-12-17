# Meridian Care Frontend

Yeh React + Vite frontend  hospital management system ka user interface hai. Browser seedha Supabase/PostgreSQL se connect nahi karta; authenticated Express API ko call karta hai.

## Requirements

- Node.js 20.19+ or 22.12+
- Running backend at `http://127.0.0.1:5000`
- Valid staff account

## Setup

```powershell
cd frontend
npm install
npm run dev -- --host 127.0.0.1
```

Frontend default URL:

```text
http://127.0.0.1:5173
```

Vite `/api` requests ko backend `5000` port par proxy karta hai.

## Frontend Scripts

```powershell
npm run dev
npm run lint
npm run build
npm run preview
```

## Available Screens

- Login
- Dashboard
- Patients
- Appointments
- Care team/doctors
- Departments
- Medical records
- Billing
- Notifications

## Role-based Access

- Admin: complete management access
- Doctor: patients, appointments, care team, departments, and medical records
- Receptionist: patients, appointments, care team, departments, and billing

## PKR Formatting

Billing amounts UI mein `Rs 1,500` format mein display hotay hain. Database numeric amount ko change nahi karta.

Complete backend setup, Supabase configuration, database workflow, admin bootstrap, aur troubleshooting ke liye root [`README.md`](../README.md) dekhein.