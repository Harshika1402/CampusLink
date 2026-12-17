const express = require('express');
const crypto = require('crypto');
const router = express.Router();
const { getDbMode, getSupabase, getPgPool, getDemoState } = require('../db');
const { mapApplicationFromDB, mapDriveFromDB, mapStudentFromDB } = require('../mappers');

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function safeUuid(id) {
  return id && UUID_REGEX.test(id) ? id : crypto.randomUUID();
}

function enrichDemoApps(apps, state) {
  const driveMap = new Map(state.drives.map((d) => [d.id, d]));
  const studentMap = new Map(state.students.map((s) => [s.id, s]));
  return apps.map((app) => ({
    ...app,
    drive: app.drive || driveMap.get(app.driveId),
    student: app.student || studentMap.get(app.studentId),
  }));
}

async function fetchPgApplications(pool, filter = {}) {
  const conditions = [];
  const params = [];
  if (filter.studentId) {
    params.push(filter.studentId);
    conditions.push(`a.student_id = $${params.length}`);
  }
  if (filter.driveId) {
    params.push(filter.driveId);
    conditions.push(`a.drive_id = $${params.length}`);
  }
  if (filter.id) {
    params.push(filter.id);
    conditions.push(`a.id = $${params.length}`);
  }

  let sql = 'SELECT a.* FROM public.drive_applications a';
  if (conditions.length) sql += ' WHERE ' + conditions.join(' AND ');
  sql += ' ORDER BY a.applied_at DESC';

  const appsRes = await pool.query(sql, params);
  if (!appsRes.rows.length) return [];

  const [drivesRes, studentsRes, histRes] = await Promise.all([
    pool.query('SELECT * FROM public.placement_drives'),
    pool.query('SELECT s.*, p.full_name, p.email FROM public.student_profiles s JOIN public.profiles p ON s.user_id = p.id'),
    pool.query('SELECT * FROM public.application_status_history ORDER BY timestamp ASC'),
  ]);

  const driveMap = new Map(drivesRes.rows.map((r) => [r.id, mapDriveFromDB(r)]));
  const studentMap = new Map(studentsRes.rows.map((r) => [r.id, mapStudentFromDB(r)]));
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

  return appsRes.rows.map((row) => ({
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
}

// GET /api/applications
router.get('/', async (req, res) => {
  try {
    const { studentId, driveId } = req.query;
    const mode = getDbMode();

    if (mode === 'demo') {
      const state = getDemoState();
      let apps = state.applications;
      if (studentId) apps = apps.filter((a) => a.studentId === String(studentId));
      if (driveId) apps = apps.filter((a) => a.driveId === String(driveId));
      const enriched = enrichDemoApps(apps, state);
      return res.json({ success: true, count: enriched.length, applications: enriched });
    }

    if (mode === 'local_postgres') {
      const applications = await fetchPgApplications(getPgPool(), {
        studentId: studentId ? String(studentId) : undefined,
        driveId: driveId ? String(driveId) : undefined,
      });
      return res.json({ success: true, count: applications.length, applications });
    }

    let query = getSupabase()
      .from('drive_applications')
      .select(`
        *,
        placement_drives (*),
        student_profiles (*, profiles (*)),
        application_status_history (*)
      `)
      .order('applied_at', { ascending: false });

    if (studentId) query = query.eq('student_id', String(studentId));
    if (driveId) query = query.eq('drive_id', String(driveId));

    const { data, error } = await query;
    if (error) throw error;
    const applications = (data || []).map(mapApplicationFromDB);
    res.json({ success: true, count: applications.length, applications });
  } catch (err) {
    console.error('Error fetching applications:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/applications
router.post('/', async (req, res) => {
  try {
    const { driveId, studentId, resumeUrl, id } = req.body || {};
    if (!driveId || !studentId) {
      return res.status(400).json({ success: false, message: 'driveId and studentId are required' });
    }
    const now = new Date().toISOString();
    const mode = getDbMode();

    if (mode === 'demo') {
      const state = getDemoState();
      const existing = state.applications.find((a) => a.driveId === driveId && a.studentId === studentId);
      if (existing) {
        return res.status(400).json({ success: false, message: 'Already applied to this drive' });
      }
      const drive = state.drives.find((d) => d.id === driveId);
      if (!drive) return res.status(404).json({ success: false, message: 'Placement drive not found' });
      const student = state.students.find((s) => s.id === studentId);

      const newApp = {
        id: id || `app-${Date.now()}`,
        driveId,
        studentId,
        status: 'Applied',
        currentRound: 'Application Submitted',
        appliedAt: now,
        updatedAt: now,
        resumeUrl: resumeUrl || (student && student.resumeUrl) || undefined,
        history: [
          {
            status: 'Applied',
            roundName: 'Application Submission',
            timestamp: now,
            updatedBy: (student && student.fullName) || 'Student',
            remarks: 'Candidate verified credentials and applied through portal.',
          },
        ],
      };
      state.applications.unshift(newApp);
      drive.totalApplicants = (drive.totalApplicants || 0) + 1;
      drive.updatedAt = now;
      return res.status(201).json({
        success: true,
        application: { ...newApp, drive, student },
      });
    }

    if (mode === 'local_postgres') {
      const pool = getPgPool();
      const existing = await pool.query(
        'SELECT id FROM public.drive_applications WHERE drive_id = $1 AND student_id = $2',
        [driveId, studentId]
      );
      if (existing.rows.length > 0) {
        return res.status(400).json({ success: false, message: 'Already applied to this drive' });
      }

      const appId = safeUuid(id);
      await pool.query(
        `INSERT INTO public.drive_applications (id, drive_id, student_id, resume_url, status, current_round)
         VALUES ($1, $2, $3, $4, 'Applied', 'Application Submitted')`,
        [appId, driveId, studentId, resumeUrl || null]
      );

      await pool.query(
        `INSERT INTO public.application_status_history (application_id, status, round_name, updated_by, remarks)
         VALUES ($1, 'Applied', 'Application Submission', 'Student', 'Candidate verified credentials and applied through portal.')`,
        [appId]
      );

      await pool.query(
        'UPDATE public.placement_drives SET total_applicants = total_applicants + 1, updated_at = NOW() WHERE id = $1',
        [driveId]
      );

      const [enriched] = await fetchPgApplications(pool, { id: appId });
      return res.status(201).json({ success: true, application: enriched });
    }

    const supabase = getSupabase();
    const { data: existing } = await supabase
      .from('drive_applications')
      .select('id')
      .eq('drive_id', driveId)
      .eq('student_id', studentId)
      .maybeSingle();

    if (existing) {
      return res.status(400).json({ success: false, message: 'Already applied to this drive' });
    }

    const appId = safeUuid(id);
    const { data: inserted, error: insertErr } = await supabase
      .from('drive_applications')
      .insert({
        id: appId,
        drive_id: driveId,
        student_id: studentId,
        status: 'Applied',
        current_round: 'Application Submitted',
        resume_url: resumeUrl || null,
      })
      .select()
      .single();
    if (insertErr) throw insertErr;

    await supabase.from('application_status_history').insert({
      application_id: appId,
      status: 'Applied',
      round_name: 'Application Submission',
      updated_by: 'Student',
      remarks: 'Candidate verified credentials and applied through portal.',
    });

    const { data: driveRow } = await supabase
      .from('placement_drives')
      .select('total_applicants')
      .eq('id', driveId)
      .maybeSingle();
    if (driveRow) {
      await supabase
        .from('placement_drives')
        .update({ total_applicants: (driveRow.total_applicants || 0) + 1 })
        .eq('id', driveId);
    }

    const { data: fullApp, error: fetchErr } = await supabase
      .from('drive_applications')
      .select(`*, placement_drives (*), student_profiles (*, profiles (*)), application_status_history (*)`)
      .eq('id', inserted.id)
      .single();
    if (fetchErr) throw fetchErr;

    res.status(201).json({ success: true, application: mapApplicationFromDB(fullApp) });
  } catch (err) {
    console.error('Error submitting application:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// PATCH /api/applications/:id/status
router.patch('/:id/status', async (req, res) => {
  try {
    const { status, roundName, remarks, updatedBy } = req.body || {};
    if (!status) return res.status(400).json({ success: false, message: 'status is required' });
    const now = new Date().toISOString();
    const mode = getDbMode();

    if (mode === 'demo') {
      const state = getDemoState();
      const idx = state.applications.findIndex((a) => a.id === req.params.id);
      if (idx === -1) return res.status(404).json({ success: false, message: 'Application not found' });

      const prev = state.applications[idx];
      const historyEntry = {
        status,
        roundName: roundName || status,
        timestamp: now,
        updatedBy: updatedBy || 'Placement Cell',
        remarks: remarks || `Advanced to ${status}`,
      };
      state.applications[idx] = {
        ...prev,
        status,
        currentRound: roundName || status,
        feedback: remarks || prev.feedback,
        updatedAt: now,
        history: [...(prev.history || []), historyEntry],
      };

      const drive = state.drives.find((d) => d.id === prev.driveId);
      if (drive) {
        if (status === 'Shortlisted' && prev.status !== 'Shortlisted') drive.shortlistedCount += 1;
        if (status === 'Selected' && prev.status !== 'Selected') drive.selectedCount += 1;
      }

      const [enriched] = enrichDemoApps([state.applications[idx]], state);
      return res.json({ success: true, application: enriched });
    }

    if (mode === 'local_postgres') {
      const pool = getPgPool();
      const prevRes = await pool.query('SELECT * FROM public.drive_applications WHERE id = $1', [
        req.params.id,
      ]);
      if (prevRes.rows.length === 0) {
        return res.status(404).json({ success: false, message: 'Application not found' });
      }
      const prev = prevRes.rows[0];

      await pool.query(
        `UPDATE public.drive_applications
         SET status = $1, current_round = $2, feedback = COALESCE($3, feedback), updated_at = NOW()
         WHERE id = $4`,
        [status, roundName || status, remarks || null, req.params.id]
      );

      await pool.query(
        `INSERT INTO public.application_status_history (application_id, status, round_name, updated_by, remarks)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          req.params.id,
          status,
          roundName || status,
          updatedBy || 'Placement Cell',
          remarks || `Advanced to ${status}`,
        ]
      );

      if (status === 'Shortlisted' && prev.status !== 'Shortlisted') {
        await pool.query(
          'UPDATE public.placement_drives SET shortlisted_count = shortlisted_count + 1 WHERE id = $1',
          [prev.drive_id]
        );
      } else if (status === 'Selected' && prev.status !== 'Selected') {
        await pool.query(
          'UPDATE public.placement_drives SET selected_count = selected_count + 1 WHERE id = $1',
          [prev.drive_id]
        );
      }

      const [enriched] = await fetchPgApplications(pool, { id: req.params.id });
      return res.json({ success: true, application: enriched });
    }

    const supabase = getSupabase();
    const { data: updated, error: updateErr } = await supabase
      .from('drive_applications')
      .update({
        status,
        current_round: roundName || status,
        feedback: remarks || null,
        updated_at: now,
      })
      .eq('id', req.params.id)
      .select()
      .maybeSingle();
    if (updateErr) throw updateErr;
    if (!updated) return res.status(404).json({ success: false, message: 'Application not found' });

    await supabase.from('application_status_history').insert({
      application_id: req.params.id,
      status,
      round_name: roundName || status,
      updated_by: updatedBy || 'Placement Cell',
      remarks: remarks || `Advanced to ${status}`,
    });

    const { data: fullApp, error: fetchErr } = await supabase
      .from('drive_applications')
      .select(`*, placement_drives (*), student_profiles (*, profiles (*)), application_status_history (*)`)
      .eq('id', req.params.id)
      .single();
    if (fetchErr) throw fetchErr;

    res.json({ success: true, application: mapApplicationFromDB(fullApp) });
  } catch (err) {
    console.error('Error updating application status:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
