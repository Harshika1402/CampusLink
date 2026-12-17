# CampusLink Supabase Setup Guide

CampusLink uses **Supabase** (managed PostgreSQL + Supabase Auth + Row Level Security).

## 1. Create a Supabase Project
1. Go to [supabase.com](https://supabase.com) and create a project.
2. Open the **SQL Editor** in your Supabase Dashboard.
3. Run [`supabase/schema.sql`](file:///c:/Users/harshika/OneDrive/Desktop/Placement%20cell%20portal/supabase/schema.sql) to create all tables, enums, indexes, and RLS policies.
4. Run [`supabase/seed.sql`](file:///c:/Users/harshika/OneDrive/Desktop/Placement%20cell%20portal/supabase/seed.sql) to load demo drives, internships, referrals, mock drives, NOC requests, and profiles.

## 2. Configure Environment Variables

In `frontend/.env.local`:
```env
GEMINI_API_KEY=your_gemini_api_key
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
BACKEND_URL=http://localhost:5000
NEXT_PUBLIC_API_URL=/api/backend
```

In `backend/.env`:
```env
PORT=5000
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
SUPABASE_ANON_KEY=your_supabase_anon_key
NODE_ENV=development
```

> **Note:** Until Supabase credentials are added, the portal automatically runs in **Demo Ready Fallback Mode** using the built-in seed data + browser storage with zero errors.
