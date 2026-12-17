const express = require('express');
const router = express.Router();
const { getDbMode, getSupabase, getPgPool, getDemoState } = require('../db');

// GET /api/health - Test server and database connectivity
router.get('/', async (req, res) => {
  const mode = getDbMode();

  if (mode === 'supabase') {
    try {
      const supabase = getSupabase();
      const [drives, students, internships, referrals, mockDrives, applications, interviews] =
        await Promise.all([
          supabase.from('placement_drives').select('*', { count: 'exact', head: true }),
          supabase.from('student_profiles').select('*', { count: 'exact', head: true }),
          supabase.from('internship_opportunities').select('*', { count: 'exact', head: true }),
          supabase.from('alumni_referrals').select('*', { count: 'exact', head: true }),
          supabase.from('mock_drives').select('*', { count: 'exact', head: true }),
          supabase.from('drive_applications').select('*', { count: 'exact', head: true }),
          supabase.from('interviews').select('*', { count: 'exact', head: true }),
        ]);

      const firstError = [drives, students, internships, referrals, mockDrives, applications, interviews]
        .map((r) => r.error)
        .find(Boolean);
      if (firstError) throw firstError;

      return res.json({
        status: 'UP',
        server: 'CampusLink Express Backend',
        port: process.env.PORT || 5000,
        database: {
          type: 'Supabase Cloud',
          status: 'Connected',
          isSupabaseConfigured: true,
          currentTime: new Date().toISOString(),
          records: {
            drives: drives.count || 0,
            students: students.count || 0,
            internships: internships.count || 0,
            referrals: referrals.count || 0,
            mockDrives: mockDrives.count || 0,
            applications: applications.count || 0,
            interviews: interviews.count || 0,
          },
        },
        uptime: process.uptime(),
      });
    } catch (err) {
      return res.status(500).json({
        status: 'DOWN',
        server: 'CampusLink Express Backend',
        database: { type: 'Supabase Cloud', status: 'Error', error: err.message },
      });
    }
  }

  if (mode === 'local_postgres') {
    try {
      const pool = getPgPool();
      const dbRes = await pool.query('SELECT NOW() AS current_time, current_database() AS database');
      const countsRes = await pool.query(`
        SELECT
          (SELECT count(*)::int FROM public.placement_drives) AS drives,
          (SELECT count(*)::int FROM public.student_profiles) AS students,
          (SELECT count(*)::int FROM public.internship_opportunities) AS internships,
          (SELECT count(*)::int FROM public.alumni_referrals) AS referrals,
          (SELECT count(*)::int FROM public.mock_drives) AS mock_drives,
          (SELECT count(*)::int FROM public.drive_applications) AS applications,
          (SELECT count(*)::int FROM public.interviews) AS interviews
      `);
      const c = countsRes.rows[0];
      return res.json({
        status: 'UP',
        server: 'CampusLink Express Backend',
        port: process.env.PORT || 5000,
        database: {
          type: 'Local Supabase Postgres',
          name: dbRes.rows[0].database,
          status: 'Connected',
          isSupabaseConfigured: true,
          currentTime: dbRes.rows[0].current_time,
          records: {
            drives: c.drives,
            students: c.students,
            internships: c.internships,
            referrals: c.referrals,
            mockDrives: c.mock_drives,
            applications: c.applications,
            interviews: c.interviews,
          },
        },
        uptime: process.uptime(),
      });
    } catch (err) {
      return res.status(500).json({
        status: 'DOWN',
        server: 'CampusLink Express Backend',
        database: { type: 'Local Supabase Postgres', status: 'Error', error: err.message },
      });
    }
  }

  const demo = getDemoState();
  return res.json({
    status: 'UP',
    server: 'CampusLink Express Backend',
    port: process.env.PORT || 5000,
    database: {
      type: 'Demo Store',
      status: 'Demo Fallback',
      isSupabaseConfigured: false,
      currentTime: new Date().toISOString(),
      records: {
        drives: demo.drives.length,
        students: demo.students.length,
        internships: demo.internships.length,
        referrals: demo.alumniReferrals.length,
        mockDrives: demo.mockDrives.length,
        applications: demo.applications.length,
        interviews: demo.interviews.length,
      },
    },
    uptime: process.uptime(),
  });
});

module.exports = router;
