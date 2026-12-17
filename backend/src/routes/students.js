const express = require('express');
const router = express.Router();
const { getDbMode, getSupabase, getPgPool, getDemoState } = require('../db');
const { mapStudentFromDB } = require('../mappers');

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function computeProfileCompletion(profile) {
  let filledCount = 0;
  const totalFields = 12;
  if (profile.fullName) filledCount++;
  if (profile.universityId) filledCount++;
  if (profile.email && profile.phone) filledCount++;
  if (profile.branch && profile.degree) filledCount++;
  if (profile.cgpa) filledCount++;
  if (profile.tenthPercentage && profile.twelfthPercentage) filledCount++;
  if (Array.isArray(profile.skills) && profile.skills.length > 0) filledCount++;
  if (Array.isArray(profile.projects) && profile.projects.length > 0) filledCount++;
  if (Array.isArray(profile.certifications) && profile.certifications.length > 0) filledCount++;
  if (Array.isArray(profile.internships) && profile.internships.length > 0) filledCount++;
  if (profile.resumeUrl) filledCount++;
  if (profile.linkedinUrl || profile.githubUrl) filledCount++;
  return Math.round((filledCount / totalFields) * 100);
}

// GET /api/students
router.get('/', async (req, res) => {
  try {
    const mode = getDbMode();
    if (mode === 'supabase') {
      const { data, error } = await getSupabase()
        .from('student_profiles')
        .select('*, profiles (*)')
        .order('cgpa', { ascending: false });
      if (error) throw error;
      const students = (data || []).map(mapStudentFromDB);
      return res.json({ success: true, count: students.length, students });
    }
    if (mode === 'local_postgres') {
      if (!UUID_REGEX.test(req.params.id)) {
        return res.status(404).json({ success: false, message: 'Student profile not found' });
      }
      const result = await getPgPool().query(
        'SELECT s.*, p.full_name, p.email FROM public.student_profiles s JOIN public.profiles p ON s.user_id = p.id ORDER BY s.cgpa DESC'
      );
      const students = result.rows.map(mapStudentFromDB);
      return res.json({ success: true, count: students.length, students });
    }
    const students = [...getDemoState().students].sort((a, b) => b.cgpa - a.cgpa);
    res.json({ success: true, count: students.length, students });
  } catch (err) {
    console.error('Error fetching students:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/students/:id
router.get('/:id', async (req, res) => {
  try {
    const mode = getDbMode();
    if (mode === 'supabase') {
      const { data, error } = await getSupabase()
        .from('student_profiles')
        .select('*, profiles (*)')
        .or(`id.eq.${req.params.id},user_id.eq.${req.params.id}`)
        .maybeSingle();
      if (error) throw error;
      if (!data) return res.status(404).json({ success: false, message: 'Student profile not found' });
      return res.json({ success: true, student: mapStudentFromDB(data) });
    }
    if (mode === 'local_postgres') {
      if (!UUID_REGEX.test(req.params.id)) {
        return res.status(404).json({ success: false, message: 'Student profile not found' });
      }
      const result = await getPgPool().query(
        'SELECT s.*, p.full_name, p.email FROM public.student_profiles s JOIN public.profiles p ON s.user_id = p.id WHERE s.id = $1 OR s.user_id = $1',
        [req.params.id]
      );
      if (result.rows.length === 0) {
        return res.status(404).json({ success: false, message: 'Student profile not found' });
      }
      return res.json({ success: true, student: mapStudentFromDB(result.rows[0]) });
    }
    const student = getDemoState().students.find(
      (s) => s.id === req.params.id || s.userId === req.params.id
    );
    if (!student) return res.status(404).json({ success: false, message: 'Student profile not found' });
    res.json({ success: true, student });
  } catch (err) {
    console.error('Error fetching student:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// PUT /api/students/:id
router.put('/:id', async (req, res) => {
  try {
    const body = req.body || {};
    const mode = getDbMode();

    if (mode === 'demo') {
      const students = getDemoState().students;
      const idx = students.findIndex((s) => s.id === req.params.id || s.userId === req.params.id);
      if (idx === -1) return res.status(404).json({ success: false, message: 'Student profile not found' });
      const merged = { ...students[idx], ...body };
      merged.profileCompletionPercentage = computeProfileCompletion(merged);
      students[idx] = merged;
      return res.json({ success: true, student: merged });
    }

    if (mode === 'local_postgres') {
      if (!UUID_REGEX.test(req.params.id)) {
        return res.status(404).json({ success: false, message: 'Student profile not found' });
      }
      const pool = getPgPool();
      const exRes = await pool.query(
        'SELECT s.*, p.full_name, p.email FROM public.student_profiles s JOIN public.profiles p ON s.user_id = p.id WHERE s.id = $1 OR s.user_id = $1',
        [req.params.id]
      );
      if (exRes.rows.length === 0) {
        return res.status(404).json({ success: false, message: 'Student profile not found' });
      }
      const existing = exRes.rows[0];
      const merged = { ...mapStudentFromDB(existing), ...body };
      const completion = computeProfileCompletion(merged);

      const updRes = await pool.query(
        `UPDATE public.student_profiles
         SET phone = $1, cgpa = $2, tenth_percentage = $3, twelfth_percentage = $4,
             active_backlogs = $5, skills = $6, projects = $7, certifications = $8,
             internships = $9, resume_url = $10, github_url = $11, linkedin_url = $12,
             portfolio_url = $13, bio = $14, profile_completion_percentage = $15, updated_at = NOW()
         WHERE id = $16 RETURNING *`,
        [
          merged.phone || '',
          Number(merged.cgpa),
          Number(merged.tenthPercentage),
          Number(merged.twelfthPercentage),
          Number(merged.activeBacklogs),
          merged.skills || [],
          JSON.stringify(merged.projects || []),
          JSON.stringify(merged.certifications || []),
          JSON.stringify(merged.internships || []),
          merged.resumeUrl || null,
          merged.githubUrl || null,
          merged.linkedinUrl || null,
          merged.portfolioUrl || null,
          merged.bio || null,
          completion,
          existing.id,
        ]
      );
      return res.json({
        success: true,
        student: mapStudentFromDB({
          ...updRes.rows[0],
          full_name: existing.full_name,
          email: existing.email,
        }),
      });
    }

    const supabase = getSupabase();
    const { data: existing, error: fetchErr } = await supabase
      .from('student_profiles')
      .select('*, profiles (*)')
      .or(`id.eq.${req.params.id},user_id.eq.${req.params.id}`)
      .maybeSingle();
    if (fetchErr) throw fetchErr;
    if (!existing) return res.status(404).json({ success: false, message: 'Student profile not found' });

    const merged = { ...mapStudentFromDB(existing), ...body };
    const completion = computeProfileCompletion(merged);

    const { data: updated, error: updateErr } = await supabase
      .from('student_profiles')
      .update({
        phone: merged.phone,
        cgpa: Number(merged.cgpa),
        tenth_percentage: Number(merged.tenthPercentage),
        twelfth_percentage: Number(merged.twelfthPercentage),
        active_backlogs: Number(merged.activeBacklogs),
        skills: merged.skills,
        projects: merged.projects,
        certifications: merged.certifications,
        internships: merged.internships,
        resume_url: merged.resumeUrl || null,
        github_url: merged.githubUrl || null,
        linkedin_url: merged.linkedinUrl || null,
        portfolio_url: merged.portfolioUrl || null,
        bio: merged.bio || null,
        profile_completion_percentage: completion,
        updated_at: new Date().toISOString(),
      })
      .eq('id', existing.id)
      .select('*, profiles (*)')
      .single();
    if (updateErr) throw updateErr;

    res.json({ success: true, student: mapStudentFromDB(updated) });
  } catch (err) {
    console.error('Error updating student:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
