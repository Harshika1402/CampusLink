# CampusLink Backend API (Node.js + Express + Supabase)

Enterprise Placement Cell Portal REST API server powered by Node.js, Express, and Supabase.

## Features
- **Portal Bootstrap & Reset** (`GET /api/portal/bootstrap`, `POST /api/portal/reset`)
- **Placement Drives API** (`GET`, `POST`, `PUT`, `PATCH /api/drives`)
- **Student Applications API** (`GET`, `POST`, `PATCH /api/applications`)
- **Student Profiles API** (`GET`, `PUT /api/students`)
- **Interviews API** (`GET`, `POST /api/interviews`)
- **Internships & NOC API** (`GET`, `POST /api/internships`, `GET`, `PATCH /api/noc-requests`)
- **Alumni Referrals API** (`GET`, `POST /api/referrals`)
- **Mock Assessments API** (`GET`, `POST /api/mock-drives`)
- **Notifications & Audit Logs API** (`/api/notifications`, `/api/audit-logs`)
- **Authentication API** (`POST /api/auth/login`, `POST /api/auth/register`)
- **Analytics & KPIs API** (`GET /api/analytics/summary`)
- **Health Check & Supabase Status** (`GET /api/health`)

## Quick Start

1. **Configure Supabase Schema:**
   Run `supabase/schema.sql` and `supabase/seed.sql` in your Supabase SQL Editor.

2. **Configure Environment:**
   Edit `.env` and set your Supabase credentials:
   ```env
   PORT=5000
   SUPABASE_URL=https://your-project.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key_here
   SUPABASE_ANON_KEY=your_supabase_anon_key_here
   NODE_ENV=development
   ```

3. **Run Server:**
   ```powershell
   # Production mode
   npm start

   # Development mode (auto-reload)
   npm run dev
   ```

4. **Verify:**
   Open [http://localhost:5000/api/health](http://localhost:5000/api/health)
