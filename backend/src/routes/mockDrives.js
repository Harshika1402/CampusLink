const express = require('express');
const crypto = require('crypto');
const router = express.Router();
const { getDbMode, getSupabase, getPgPool, getDemoState } = require('../db');
const { mapMockDriveFromDB, mapMockResultFromDB } = require('../mappers');

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function safeUuid(id) {
  return id && UUID_REGEX.test(id) ? id : crypto.randomUUID();
}

// GET /api/mock-drives
router.get('/', async (req, res) => {
  try {
    const mode = getDbMode();
    if (mode === 'supabase') {
      const { data, error } = await getSupabase()
        .from('mock_drives')
        .select('*')
        .order('scheduled_at', { ascending: true });
      if (error) throw error;
      const mockDrives = (data || []).map(mapMockDriveFromDB);
      return res.json({ success: true, count: mockDrives.length, mockDrives });
    }
    if (mode === 'local_postgres') {
      const result = await getPgPool().query(
        'SELECT * FROM public.mock_drives ORDER BY scheduled_at ASC'
      );
      const mockDrives = result.rows.map(mapMockDriveFromDB);
      return res.json({ success: true, count: mockDrives.length, mockDrives });
    }
    const mockDrives = getDemoState().mockDrives;
    res.json({ success: true, count: mockDrives.length, mockDrives });
  } catch (err) {
    console.error('Error fetching mock drives:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/mock-drives
router.post('/', async (req, res) => {
  try {
    const body = req.body || {};
    if (!body.title) return res.status(400).json({ success: false, message: 'title is required' });
    const mode = getDbMode();

    if (mode === 'demo') {
      const newMock = {
        id: body.id || `mock-${Date.now()}`,
        title: body.title,
        description: body.description || '',
        rounds: Array.isArray(body.rounds) && body.rounds.length > 0
          ? body.rounds
          : ['Aptitude', 'Coding', 'Interview'],
        durationMinutes: Number(body.durationMinutes ?? 90),
        totalMarks: Number(body.totalMarks ?? 100),
        scheduledAt: body.scheduledAt || new Date().toISOString(),
        status: body.status || 'Upcoming',
        registeredCount: 0,
        completedCount: 0,
      };
      getDemoState().mockDrives.unshift(newMock);
      return res.status(201).json({ success: true, mockDrive: newMock });
    }

    const row = {
      id: safeUuid(body.id),
      title: body.title,
      description: body.description || '',
      rounds: Array.isArray(body.rounds) && body.rounds.length > 0
        ? body.rounds
        : ['Aptitude', 'Coding', 'Interview'],
      duration_minutes: Number(body.durationMinutes ?? 90),
      total_marks: Number(body.totalMarks ?? 100),
      scheduled_at: body.scheduledAt || new Date().toISOString(),
      status: body.status || 'Upcoming',
    };

    if (mode === 'supabase') {
      const { data, error } = await getSupabase()
        .from('mock_drives')
        .insert(row)
        .select()
        .single();
      if (error) throw error;
      return res.status(201).json({ success: true, mockDrive: mapMockDriveFromDB(data) });
    }

    const result = await getPgPool().query(
      `INSERT INTO public.mock_drives (
        id, title, description, rounds, duration_minutes, total_marks, scheduled_at, status
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [
        row.id,
        row.title,
        row.description,
        row.rounds,
        row.duration_minutes,
        row.total_marks,
        row.scheduled_at,
        row.status,
      ]
    );
    res.status(201).json({ success: true, mockDrive: mapMockDriveFromDB(result.rows[0]) });
  } catch (err) {
    console.error('Error creating mock drive:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/mock-drives/results
router.get('/results', async (req, res) => {
  try {
    const mode = getDbMode();
    if (mode === 'supabase') {
      const { data, error } = await getSupabase()
        .from('mock_drive_participants')
        .select('*, mock_drives (title), student_profiles (profiles (full_name))')
        .order('completed_at', { ascending: false });
      if (error) throw error;
      const mockResults = (data || []).map(mapMockResultFromDB);
      return res.json({ success: true, count: mockResults.length, mockResults });
    }
    if (mode === 'local_postgres') {
      const result = await getPgPool().query(`
        SELECT r.*, m.title AS mock_title, p.full_name AS student_name
        FROM public.mock_drive_participants r
        JOIN public.mock_drives m ON r.mock_drive_id = m.id
        JOIN public.student_profiles s ON r.student_id = s.id
        JOIN public.profiles p ON s.user_id = p.id
        ORDER BY r.completed_at DESC
      `);
      const mockResults = result.rows.map((row) =>
        mapMockResultFromDB({
          ...row,
          mock_drives: { title: row.mock_title },
          student_profiles: { profiles: { full_name: row.student_name } },
        })
      );
      return res.json({ success: true, count: mockResults.length, mockResults });
    }
    const mockResults = getDemoState().mockResults;
    res.json({ success: true, count: mockResults.length, mockResults });
  } catch (err) {
    console.error('Error fetching mock results:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
