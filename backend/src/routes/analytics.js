const express = require('express');
const router = express.Router();
const { getDbMode, getSupabase, getPgPool, getDemoState } = require('../db');

// GET /api/analytics/summary
router.get('/summary', async (req, res) => {
  try {
    const mode = getDbMode();
    if (mode === 'demo') {
      const state = getDemoState();
      const ctcs = state.drives.map((d) => Number(d.ctcLpa) || 0);
      const averageCtc = ctcs.length
        ? Number((ctcs.reduce((a, b) => a + b, 0) / ctcs.length).toFixed(2))
        : 0;
      const highestCtc = ctcs.length ? Math.max(...ctcs) : 0;
      const placedStudents = state.applications.filter((a) => a.status === 'Selected').length;

      return res.json({
        success: true,
        stats: {
          totalDrives: state.drives.length,
          totalApplications: state.applications.length,
          totalStudents: state.students.length,
          placedStudents,
          averageCtc,
          highestCtc,
        },
      });
    }

    if (mode === 'local_postgres') {
      const pool = getPgPool();
      const [drivesCount, appsCount, studentsCount, avgCtc, highestCtc, placedCount] =
        await Promise.all([
          pool.query('SELECT count(*)::int AS count FROM public.placement_drives'),
          pool.query('SELECT count(*)::int AS count FROM public.drive_applications'),
          pool.query('SELECT count(*)::int AS count FROM public.student_profiles'),
          pool.query('SELECT ROUND(AVG(ctc_lpa), 2) AS avg_ctc FROM public.placement_drives'),
          pool.query('SELECT MAX(ctc_lpa) AS highest_ctc FROM public.placement_drives'),
          pool.query("SELECT count(*)::int AS count FROM public.drive_applications WHERE status = 'Selected'"),
        ]);

      return res.json({
        success: true,
        stats: {
          totalDrives: drivesCount.rows[0]?.count ?? 0,
          totalApplications: appsCount.rows[0]?.count ?? 0,
          totalStudents: studentsCount.rows[0]?.count ?? 0,
          placedStudents: placedCount.rows[0]?.count ?? 0,
          averageCtc: Number(avgCtc.rows[0]?.avg_ctc) || 0,
          highestCtc: Number(highestCtc.rows[0]?.highest_ctc) || 0,
        },
      });
    }

    const supabase = getSupabase();
    const [drivesRes, appsRes, studentsRes, placedRes] = await Promise.all([
      supabase.from('placement_drives').select('ctc_lpa'),
      supabase.from('drive_applications').select('*', { count: 'exact', head: true }),
      supabase.from('student_profiles').select('*', { count: 'exact', head: true }),
      supabase.from('drive_applications').select('*', { count: 'exact', head: true }).eq('status', 'Selected'),
    ]);

    if (drivesRes.error) throw drivesRes.error;
    const ctcs = (drivesRes.data || []).map((d) => Number(d.ctc_lpa) || 0);
    const averageCtc = ctcs.length
      ? Number((ctcs.reduce((a, b) => a + b, 0) / ctcs.length).toFixed(2))
      : 0;
    const highestCtc = ctcs.length ? Math.max(...ctcs) : 0;

    res.json({
      success: true,
      stats: {
        totalDrives: ctcs.length,
        totalApplications: appsRes.count || 0,
        totalStudents: studentsRes.count || 0,
        placedStudents: placedRes.count || 0,
        averageCtc,
        highestCtc,
      },
    });
  } catch (err) {
    console.error('Error fetching analytics:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
