const express = require('express');
const crypto = require('crypto');
const router = express.Router();
const { getDbMode, getSupabase, getPgPool, getDemoState } = require('../db');
const { mapInternshipFromDB } = require('../mappers');

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function safeUuid(id) {
  return id && UUID_REGEX.test(id) ? id : crypto.randomUUID();
}

// GET /api/internships
router.get('/', async (req, res) => {
  try {
    const mode = getDbMode();
    if (mode === 'supabase') {
      const { data, error } = await getSupabase()
        .from('internship_opportunities')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      const internships = (data || []).map(mapInternshipFromDB);
      return res.json({ success: true, count: internships.length, internships });
    }
    if (mode === 'local_postgres') {
      if (!UUID_REGEX.test(req.params.id)) {
        return res.status(404).json({ success: false, message: 'Internship not found' });
      }
      const result = await getPgPool().query(
        'SELECT * FROM public.internship_opportunities ORDER BY created_at DESC'
      );
      const internships = result.rows.map(mapInternshipFromDB);
      return res.json({ success: true, count: internships.length, internships });
    }
    const internships = getDemoState().internships;
    res.json({ success: true, count: internships.length, internships });
  } catch (err) {
    console.error('Error fetching internships:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/internships
router.post('/', async (req, res) => {
  try {
    const body = req.body || {};
    if (!body.companyName || !body.roleTitle) {
      return res.status(400).json({ success: false, message: 'companyName and roleTitle are required' });
    }
    const now = new Date().toISOString();
    const mode = getDbMode();

    if (mode === 'demo') {
      const newInternship = {
        id: body.id || `intern-${Date.now()}`,
        companyName: body.companyName,
        companyLogo: body.companyLogo || body.companyName.slice(0, 2).toUpperCase(),
        roleTitle: body.roleTitle,
        duration: body.duration || '6 Months',
        stipendMonthly: Number(body.stipendMonthly) || 0,
        location: body.location || 'Bengaluru, India',
        type: body.type || 'Hybrid',
        requiredSkills: Array.isArray(body.requiredSkills) ? body.requiredSkills : [],
        eligibilitySummary: body.eligibilitySummary || 'Open to eligible final-year students',
        applicationDeadline: body.applicationDeadline || now,
        description: body.description || '',
        openings: Number(body.openings ?? 5),
        status: body.status || 'Open',
        appliedCount: 0,
        createdAt: now,
      };
      getDemoState().internships.unshift(newInternship);
      return res.status(201).json({ success: true, internship: newInternship });
    }

    const row = {
      id: safeUuid(body.id),
      company_name: body.companyName,
      company_logo: body.companyLogo || body.companyName.slice(0, 2).toUpperCase(),
      role_title: body.roleTitle,
      duration: body.duration || '6 Months',
      stipend_monthly: Number(body.stipendMonthly) || 0,
      location: body.location || 'Bengaluru, India',
      type: body.type || 'Hybrid',
      required_skills: Array.isArray(body.requiredSkills) ? body.requiredSkills : [],
      eligibility_summary: body.eligibilitySummary || 'Open to eligible final-year students',
      application_deadline: body.applicationDeadline || now,
      description: body.description || '',
      openings: Number(body.openings ?? 5),
      status: body.status || 'Open',
    };

    if (mode === 'supabase') {
      const { data, error } = await getSupabase()
        .from('internship_opportunities')
        .insert(row)
        .select()
        .single();
      if (error) throw error;
      return res.status(201).json({ success: true, internship: mapInternshipFromDB(data) });
    }

    const result = await getPgPool().query(
      `INSERT INTO public.internship_opportunities (
        id, company_name, company_logo, role_title, duration, stipend_monthly,
        location, type, required_skills, eligibility_summary, application_deadline,
        description, openings, status
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) RETURNING *`,
      [
        row.id,
        row.company_name,
        row.company_logo,
        row.role_title,
        row.duration,
        row.stipend_monthly,
        row.location,
        row.type,
        row.required_skills,
        row.eligibility_summary,
        row.application_deadline,
        row.description,
        row.openings,
        row.status,
      ]
    );
    res.status(201).json({ success: true, internship: mapInternshipFromDB(result.rows[0]) });
  } catch (err) {
    console.error('Error creating internship:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/internships/:id/apply
router.post('/:id/apply', async (req, res) => {
  try {
    const mode = getDbMode();
    if (mode === 'demo') {
      const item = getDemoState().internships.find((i) => i.id === req.params.id);
      if (!item) return res.status(404).json({ success: false, message: 'Internship not found' });
      item.appliedCount = (item.appliedCount || 0) + 1;
      return res.json({ success: true, internship: item });
    }

    if (mode === 'local_postgres') {
      if (!UUID_REGEX.test(req.params.id)) {
        return res.status(404).json({ success: false, message: 'Internship not found' });
      }
      const result = await getPgPool().query(
        'UPDATE public.internship_opportunities SET applied_count = applied_count + 1 WHERE id = $1 RETURNING *',
        [req.params.id]
      );
      if (result.rows.length === 0) {
        return res.status(404).json({ success: false, message: 'Internship not found' });
      }
      return res.json({ success: true, internship: mapInternshipFromDB(result.rows[0]) });
    }

    const supabase = getSupabase();
    const { data: existing, error: fetchErr } = await supabase
      .from('internship_opportunities')
      .select('applied_count')
      .eq('id', req.params.id)
      .maybeSingle();
    if (fetchErr) throw fetchErr;
    if (!existing) return res.status(404).json({ success: false, message: 'Internship not found' });

    const { data: updated, error: updateErr } = await supabase
      .from('internship_opportunities')
      .update({ applied_count: (existing.applied_count || 0) + 1 })
      .eq('id', req.params.id)
      .select()
      .single();
    if (updateErr) throw updateErr;
    res.json({ success: true, internship: mapInternshipFromDB(updated) });
  } catch (err) {
    console.error('Error applying to internship:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
