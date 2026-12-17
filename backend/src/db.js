const { createClient } = require('@supabase/supabase-js');
const { Pool } = require('pg');
require('dotenv').config();
const { createInitialDemoState } = require('./demoData');

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const SUPABASE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  '';

const isSupabaseConfigured = Boolean(
  SUPABASE_URL &&
    SUPABASE_KEY &&
    !SUPABASE_URL.includes('your-project') &&
    !SUPABASE_URL.includes('placeholder')
);

const DATABASE_URL = process.env.DATABASE_URL || '';
const isLocalPostgresConfigured = Boolean(!isSupabaseConfigured && DATABASE_URL);

let supabaseClient = null;
if (isSupabaseConfigured) {
  supabaseClient = createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

let pgPool = null;
let localPgReady = false;

if (isLocalPostgresConfigured) {
  pgPool = new Pool({
    connectionString: DATABASE_URL,
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
  });
  pgPool.on('error', (err) => {
    console.error('[PostgreSQL Error]', err.message);
  });
}

let demoState = createInitialDemoState();

async function ensureLocalPostgresReady() {
  if (!pgPool) return false;
  try {
    await pgPool.query(`
      CREATE TABLE IF NOT EXISTS public.noc_requests (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        student_name TEXT NOT NULL,
        university_id TEXT NOT NULL,
        branch TEXT NOT NULL,
        company_name TEXT NOT NULL,
        duration TEXT NOT NULL,
        stipend TEXT NOT NULL,
        start_date DATE NOT NULL,
        status TEXT NOT NULL DEFAULT 'Pending Verification',
        remarks TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    // Ensure application_status_history.updated_by accepts actor names cleanly
    await pgPool.query(`
      ALTER TABLE public.application_status_history
      DROP CONSTRAINT IF EXISTS application_status_history_updated_by_fkey;
    `);
    await pgPool.query(`
      ALTER TABLE public.application_status_history
      ALTER COLUMN updated_by TYPE TEXT USING updated_by::TEXT;
    `).catch(() => null);

    // Ensure interviews.application_id is nullable for standalone scheduling
    await pgPool.query(`
      ALTER TABLE public.interviews
      ALTER COLUMN application_id DROP NOT NULL;
    `).catch(() => null);

    // Seed noc_requests if empty
    const nocCount = await pgPool.query('SELECT count(*)::int AS c FROM public.noc_requests');
    if ((nocCount.rows[0]?.c || 0) === 0) {
      await pgPool.query(`
        INSERT INTO public.noc_requests (
          id, student_name, university_id, branch, company_name, duration, stipend, start_date, status, remarks
        ) VALUES
          ('91000000-0000-0000-0000-000000000101', 'Aarav Sharma', '2022CSB1042', 'Computer Science & Engineering', 'Microsoft India R&D', '6 Months (Jan - Jun 2026)', '₹1,25,000 / month', '2026-01-05', 'Pending Verification', NULL),
          ('91000000-0000-0000-0000-000000000102', 'Priya Nair', '2022ITB1088', 'Information Technology', 'Amazon Development Centre', '6 Months (Jan - Jun 2026)', '₹1,10,000 / month', '2026-01-10', 'Approved', 'Attendance and course credits cleared by Academic Dean.'),
          ('91000000-0000-0000-0000-000000000103', 'Rohan Varma', '2022ECB1015', 'Electronics & Communication', 'Qualcomm Wireless Systems', '6 Months (Jan - Jun 2026)', '₹75,000 / month', '2026-01-12', 'Pending Verification', NULL),
          ('91000000-0000-0000-0000-000000000104', 'Sneha Patel', '2022CSB1102', 'Computer Science & Engineering', 'Goldman Sachs Services', 'Summer 2026 (2 Months)', '₹1,00,000 / month', '2026-05-15', 'Approved', NULL)
        ON CONFLICT (id) DO NOTHING;
      `);
    }

    localPgReady = true;
    return true;
  } catch (err) {
    console.warn('[Local PostgreSQL Init Warning]', err.message);
    localPgReady = false;
    return false;
  }
}

function getDbMode() {
  if (isSupabaseConfigured) return 'supabase';
  if (localPgReady && pgPool) return 'local_postgres';
  return 'demo';
}

function getSupabase() {
  return supabaseClient;
}

function getPgPool() {
  return pgPool;
}

function getDemoState() {
  return demoState;
}

function resetDemoState() {
  demoState = createInitialDemoState();
  return demoState;
}

module.exports = {
  isSupabaseConfigured,
  isLocalPostgresConfigured,
  ensureLocalPostgresReady,
  getDbMode,
  getSupabase,
  getPgPool,
  getDemoState,
  resetDemoState,
};
