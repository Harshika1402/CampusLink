const express = require('express');
const router = express.Router();
const { getDbMode, getSupabase, getPgPool, getDemoState, resetDemoState } = require('../db');
const {
  mapUserFromDB,
  mapStudentFromDB,
  mapDriveFromDB,
  mapApplicationFromDB,
  mapInterviewFromDB,
  mapInternshipFromDB,
  mapReferralFromDB,
  mapMockDriveFromDB,
  mapMockResultFromDB,
  mapNotificationFromDB,
  mapAuditLogFromDB,
  mapNocFromDB,
} = require('../mappers');

// GET /api/portal/bootstrap
router.get('/bootstrap', async (req, res) => {
  try {
    const mode = getDbMode();

    if (mode === 'demo') {
      const state = getDemoState();
      const driveMap = new Map(state.drives.map((d) => [d.id, d]));
      const studentMap = new Map(state.students.map((s) => [s.id, s]));
      const applications = state.applications.map((app) => ({
        ...app,
        drive: app.drive || driveMap.get(app.driveId),
        student: app.student || studentMap.get(app.studentId),
      }));

      return res.json({
        success: true,
        database: 'Demo Fallback',
        isSupabaseConfigured: false,
        data: { ...state, applications },
      });
    }

    if (mode === 'local_postgres') {
      const pool = getPgPool();
      const [
        usersRes,
        studentsRes,
        drivesRes,
        appsRes,
        histRes,
        interviewsRes,
        internshipsRes,
        referralsRes,
        mockDrivesRes,
        mockResultsRes,
        notifsRes,
        auditLogsRes,
        nocRes,
      ] = await Promise.all([
        pool.query('SELECT * FROM public.profiles ORDER BY created_at ASC'),
        pool.query(
          'SELECT s.*, p.full_name, p.email FROM public.student_profiles s JOIN public.profiles p ON s.user_id = p.id ORDER BY s.cgpa DESC'
        ),
        pool.query('SELECT * FROM public.placement_drives ORDER BY created_at DESC'),
        pool.query('SELECT * FROM public.drive_applications ORDER BY applied_at DESC'),
        pool.query('SELECT * FROM public.application_status_history ORDER BY timestamp ASC'),
        pool.query(`
          SELECT i.*, d.company_name, d.job_title, p.full_name AS student_name
          FROM public.interviews i
          JOIN public.placement_drives d ON i.drive_id = d.id
          JOIN public.student_profiles s ON i.student_id = s.id
          JOIN public.profiles p ON s.user_id = p.id
          ORDER BY i.scheduled_at ASC
        `),
        pool.query('SELECT * FROM public.internship_opportunities ORDER BY created_at DESC'),
        pool.query('SELECT * FROM public.alumni_referrals ORDER BY created_at DESC'),
        pool.query('SELECT * FROM public.mock_drives ORDER BY scheduled_at ASC'),
        pool.query(`
          SELECT r.*, m.title AS mock_title, p.full_name AS student_name
          FROM public.mock_drive_participants r
          JOIN public.mock_drives m ON r.mock_drive_id = m.id
          JOIN public.student_profiles s ON r.student_id = s.id
          JOIN public.profiles p ON s.user_id = p.id
          ORDER BY r.completed_at DESC
        `),
        pool.query('SELECT * FROM public.notifications ORDER BY created_at DESC'),
        pool.query('SELECT * FROM public.audit_logs ORDER BY timestamp DESC LIMIT 200'),
        pool.query('SELECT * FROM public.noc_requests ORDER BY start_date ASC'),
      ]);

      const users = usersRes.rows.map(mapUserFromDB);
      const students = studentsRes.rows.map(mapStudentFromDB);
      const drives = drivesRes.rows.map(mapDriveFromDB);
      const driveMap = new Map(drives.map((d) => [d.id, d]));
      const studentMap = new Map(students.map((s) => [s.id, s]));
      const histMap = new Map();
      for (const h of histRes.rows) {
        if (!histMap.has(h.application_id)) histMap.set(h.application_id, []);
        histMap.get(h.application_id).push({
          status: h.status,
          roundName: h.round_name,
          timestamp: h.timestamp,
          updatedBy: h.updated_by || 'Placement Cell',
          remarks: h.remarks || undefined,
        });
      }

      const applications = appsRes.rows.map((row) => ({
        id: row.id,
        driveId: row.drive_id,
        studentId: row.student_id,
        drive: driveMap.get(row.drive_id),
        student: studentMap.get(row.student_id),
        status: row.status,
        currentRound: row.current_round,
        appliedAt: row.applied_at,
        updatedAt: row.updated_at,
        resumeUrl: row.resume_url || undefined,
        feedback: row.feedback || undefined,
        history: histMap.get(row.id) || [],
      }));

      const interviews = interviewsRes.rows.map((row) =>
        mapInterviewFromDB({
          ...row,
          placement_drives: { company_name: row.company_name, job_title: row.job_title },
          student_profiles: { profiles: { full_name: row.student_name } },
        })
      );

      const mockResults = mockResultsRes.rows.map((row) =>
        mapMockResultFromDB({
          ...row,
          mock_drives: { title: row.mock_title },
          student_profiles: { profiles: { full_name: row.student_name } },
        })
      );

      return res.json({
        success: true,
        database: 'Local Supabase Postgres',
        isSupabaseConfigured: true,
        data: {
          users,
          students,
          drives,
          applications,
          interviews,
          internships: internshipsRes.rows.map(mapInternshipFromDB),
          alumniReferrals: referralsRes.rows.map(mapReferralFromDB),
          mockDrives: mockDrivesRes.rows.map(mapMockDriveFromDB),
          mockResults,
          notifications: notifsRes.rows.map(mapNotificationFromDB),
          auditLogs: auditLogsRes.rows.map(mapAuditLogFromDB),
          nocRequests: nocRes.rows.map(mapNocFromDB),
        },
      });
    }

    const supabase = getSupabase();
    const [
      usersRes,
      studentsRes,
      drivesRes,
      appsRes,
      interviewsRes,
      internshipsRes,
      referralsRes,
      mockDrivesRes,
      mockResultsRes,
      notifsRes,
      auditLogsRes,
      nocRes,
    ] = await Promise.all([
      supabase.from('profiles').select('*'),
      supabase.from('student_profiles').select('*, profiles (*)').order('cgpa', { ascending: false }),
      supabase.from('placement_drives').select('*').order('created_at', { ascending: false }),
      supabase
        .from('drive_applications')
        .select('*, placement_drives (*), student_profiles (*, profiles (*)), application_status_history (*)')
        .order('applied_at', { ascending: false }),
      supabase
        .from('interviews')
        .select('*, placement_drives (company_name, job_title), student_profiles (profiles (full_name))')
        .order('scheduled_at', { ascending: true }),
      supabase.from('internship_opportunities').select('*').order('created_at', { ascending: false }),
      supabase.from('alumni_referrals').select('*').order('created_at', { ascending: false }),
      supabase.from('mock_drives').select('*').order('scheduled_at', { ascending: true }),
      supabase
        .from('mock_drive_participants')
        .select('*, mock_drives (title), student_profiles (profiles (full_name))')
        .order('completed_at', { ascending: false }),
      supabase.from('notifications').select('*').order('created_at', { ascending: false }),
      supabase.from('audit_logs').select('*').order('timestamp', { ascending: false }).limit(200),
      supabase.from('noc_requests').select('*').order('start_date', { ascending: true }),
    ]);

    res.json({
      success: true,
      database: 'Supabase Cloud',
      isSupabaseConfigured: true,
      data: {
        users: (usersRes.data || []).map(mapUserFromDB),
        students: (studentsRes.data || []).map(mapStudentFromDB),
        drives: (drivesRes.data || []).map(mapDriveFromDB),
        applications: (appsRes.data || []).map(mapApplicationFromDB),
        interviews: (interviewsRes.data || []).map(mapInterviewFromDB),
        internships: (internshipsRes.data || []).map(mapInternshipFromDB),
        alumniReferrals: (referralsRes.data || []).map(mapReferralFromDB),
        mockDrives: (mockDrivesRes.data || []).map(mapMockDriveFromDB),
        mockResults: (mockResultsRes.data || []).map(mapMockResultFromDB),
        notifications: (notifsRes.data || []).map(mapNotificationFromDB),
        auditLogs: (auditLogsRes.data || []).map(mapAuditLogFromDB),
        nocRequests: (nocRes.data || []).map(mapNocFromDB),
      },
    });
  } catch (err) {
    console.error('Error bootstrapping portal:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/portal/reset
router.post('/reset', async (req, res) => {
  try {
    const mode = getDbMode();
    if (mode === 'local_postgres') {
      const pool = getPgPool();
      // Remove non-seed records created during tests/demos while preserving core seeded UUIDs
      await pool.query("DELETE FROM public.interviews WHERE id::text NOT LIKE '1%'");
      await pool.query('DELETE FROM public.drive_applications');
      await pool.query('DELETE FROM public.audit_logs');
      await pool.query('DELETE FROM public.notifications');
      await pool.query("DELETE FROM public.placement_drives WHERE id::text NOT LIKE 'd1000000%'");
      await pool.query("DELETE FROM public.internship_opportunities WHERE id::text NOT LIKE 'b1000000%'");
      await pool.query("DELETE FROM public.alumni_referrals WHERE id::text NOT LIKE 'a1000000%'");
      await pool.query("DELETE FROM public.mock_drives WHERE id::text NOT LIKE 'f1000000%'");
      await pool.query("DELETE FROM public.student_profiles WHERE id::text NOT LIKE 'e1000000%'");
      await pool.query("DELETE FROM public.profiles WHERE id::text NOT LIKE '00000000%'");
      await pool.query("DELETE FROM auth.users WHERE id::text NOT LIKE '00000000%'");
      await pool.query(
        "UPDATE public.noc_requests SET status = 'Pending Verification', remarks = NULL WHERE id = '91000000-0000-0000-0000-000000000101'"
      );
      const counts = await pool.query(`
        SELECT
          (SELECT count(*)::int FROM public.profiles) AS users,
          (SELECT count(*)::int FROM public.student_profiles) AS students,
          (SELECT count(*)::int FROM public.placement_drives) AS drives,
          (SELECT count(*)::int FROM public.internship_opportunities) AS internships,
          (SELECT count(*)::int FROM public.alumni_referrals) AS referrals,
          (SELECT count(*)::int FROM public.mock_drives) AS mock_drives,
          (SELECT count(*)::int FROM public.noc_requests) AS noc_requests
      `);
      return res.json({ success: true, summary: counts.rows[0] });
    }

    const state = resetDemoState();
    res.json({
      success: true,
      summary: {
        users: state.users.length,
        studentProfiles: state.students.length,
        placementDrives: state.drives.length,
        driveApplications: state.applications.length,
        interviews: state.interviews.length,
        internships: state.internships.length,
        alumniReferrals: state.alumniReferrals.length,
        mockDrives: state.mockDrives.length,
        mockResults: state.mockResults.length,
        notifications: state.notifications.length,
        auditLogs: state.auditLogs.length,
        nocRequests: state.nocRequests.length,
      },
    });
  } catch (err) {
    console.error('Error resetting portal:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
