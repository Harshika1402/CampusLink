const express = require('express');
const crypto = require('crypto');
const router = express.Router();
const { getDbMode, getSupabase, getPgPool, getDemoState } = require('../db');
const { mapInterviewFromDB } = require('../mappers');

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function safeUuid(id) {
  return id && UUID_REGEX.test(id) ? id : crypto.randomUUID();
}

// GET /api/interviews
router.get('/', async (req, res) => {
  try {
    const mode = getDbMode();
    if (mode === 'supabase') {
      const { data, error } = await getSupabase()
        .from('interviews')
        .select('*, placement_drives (company_name, job_title), student_profiles (profiles (full_name))')
        .order('scheduled_at', { ascending: true });
      if (error) throw error;
      const interviews = (data || []).map(mapInterviewFromDB);
      return res.json({ success: true, count: interviews.length, interviews });
    }
    if (mode === 'local_postgres') {
      const result = await getPgPool().query(`
        SELECT i.*, d.company_name, d.job_title, p.full_name AS student_name
        FROM public.interviews i
        JOIN public.placement_drives d ON i.drive_id = d.id
        JOIN public.student_profiles s ON i.student_id = s.id
        JOIN public.profiles p ON s.user_id = p.id
        ORDER BY i.scheduled_at ASC
      `);
      const interviews = result.rows.map((row) =>
        mapInterviewFromDB({
          ...row,
          placement_drives: { company_name: row.company_name, job_title: row.job_title },
          student_profiles: { profiles: { full_name: row.student_name } },
        })
      );
      return res.json({ success: true, count: interviews.length, interviews });
    }
    const interviews = getDemoState().interviews;
    res.json({ success: true, count: interviews.length, interviews });
  } catch (err) {
    console.error('Error fetching interviews:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/interviews
router.post('/', async (req, res) => {
  try {
    const body = req.body || {};
    if (!body.studentName || !body.companyName || !body.roundName) {
      return res.status(400).json({
        success: false,
        message: 'studentName, companyName, and roundName are required',
      });
    }
    const mode = getDbMode();

    if (mode === 'demo') {
      const newInterview = {
        id: body.id || `int-${Date.now()}`,
        applicationId: body.applicationId || '',
        driveId: body.driveId || '',
        studentId: body.studentId || '',
        studentName: body.studentName,
        companyName: body.companyName,
        jobTitle: body.jobTitle || 'Role',
        roundName: body.roundName,
        scheduledAt: body.scheduledAt || new Date().toISOString(),
        mode: body.mode || 'Virtual',
        locationOrLink: body.locationOrLink || '',
        interviewerName: body.interviewerName || 'Corporate Technical Panel',
        status: body.status || 'Scheduled',
        feedback: body.feedback || undefined,
      };
      getDemoState().interviews.unshift(newInterview);
      return res.status(201).json({ success: true, interview: newInterview });
    }

    const row = {
      id: safeUuid(body.id),
      application_id: body.applicationId && UUID_REGEX.test(body.applicationId) ? body.applicationId : null,
      drive_id: body.driveId,
      student_id: body.studentId,
      round_name: body.roundName,
      scheduled_at: body.scheduledAt || new Date().toISOString(),
      mode: body.mode || 'Virtual',
      location_or_link: body.locationOrLink || '',
      interviewer_name: body.interviewerName || 'Corporate Technical Panel',
      status: body.status || 'Scheduled',
      feedback: body.feedback || null,
    };

    if (mode === 'supabase') {
      const { data, error } = await getSupabase()
        .from('interviews')
        .insert(row)
        .select('*, placement_drives (company_name, job_title), student_profiles (profiles (full_name))')
        .single();
      if (error) throw error;
      return res.status(201).json({ success: true, interview: mapInterviewFromDB(data) });
    }

    const pool = getPgPool();
    const insRes = await pool.query(
      `INSERT INTO public.interviews (
        id, application_id, drive_id, student_id, round_name, scheduled_at,
        mode, location_or_link, interviewer_name, status, feedback
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
      [
        row.id,
        row.application_id,
        row.drive_id,
        row.student_id,
        row.round_name,
        row.scheduled_at,
        row.mode,
        row.location_or_link,
        row.interviewer_name,
        row.status,
        row.feedback,
      ]
    );

    const created = insRes.rows[0];
    res.status(201).json({
      success: true,
      interview: mapInterviewFromDB({
        ...created,
        placement_drives: { company_name: body.companyName, job_title: body.jobTitle || 'Role' },
        student_profiles: { profiles: { full_name: body.studentName } },
      }),
    });
  } catch (err) {
    console.error('Error scheduling interview:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
