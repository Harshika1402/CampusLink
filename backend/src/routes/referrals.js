const express = require('express');
const crypto = require('crypto');
const router = express.Router();
const { getDbMode, getSupabase, getPgPool, getDemoState } = require('../db');
const { mapReferralFromDB } = require('../mappers');

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function safeUuid(id) {
  return id && UUID_REGEX.test(id) ? id : crypto.randomUUID();
}

// GET /api/referrals
router.get('/', async (req, res) => {
  try {
    const mode = getDbMode();
    if (mode === 'supabase') {
      const { data, error } = await getSupabase()
        .from('alumni_referrals')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      const referrals = (data || []).map(mapReferralFromDB);
      return res.json({ success: true, count: referrals.length, referrals });
    }
    if (mode === 'local_postgres') {
      const result = await getPgPool().query(
        'SELECT * FROM public.alumni_referrals ORDER BY created_at DESC'
      );
      const referrals = result.rows.map(mapReferralFromDB);
      return res.json({ success: true, count: referrals.length, referrals });
    }
    const referrals = getDemoState().alumniReferrals;
    res.json({ success: true, count: referrals.length, referrals });
  } catch (err) {
    console.error('Error fetching alumni referrals:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/referrals
router.post('/', async (req, res) => {
  try {
    const body = req.body || {};
    if (!body.companyName || !body.roleTitle) {
      return res.status(400).json({ success: false, message: 'companyName and roleTitle are required' });
    }
    const now = new Date().toISOString();
    const mode = getDbMode();

    if (mode === 'demo') {
      const newRef = {
        id: body.id || `ref-${Date.now()}`,
        alumniName: body.alumniName || 'Alumni Contributor',
        alumniBatch: body.alumniBatch || 'Class of 2022',
        alumniCurrentRole: body.alumniCurrentRole || 'Software Engineer',
        companyName: body.companyName,
        companyLogo: body.companyLogo || body.companyName.slice(0, 2).toUpperCase(),
        roleTitle: body.roleTitle,
        location: body.location || 'Bengaluru / Hybrid',
        jobType: body.jobType || 'Full-Time',
        experienceRequired: body.experienceRequired || '2026 Batch Graduates',
        skills: Array.isArray(body.skills) ? body.skills : [],
        referralDeadline: body.referralDeadline || now,
        referralInstructions: body.referralInstructions || '',
        contactEmail: body.contactEmail || 'alumni@university.edu',
        openings: Number(body.openings ?? 2),
        status: body.status || 'Active',
        createdAt: now,
      };
      getDemoState().alumniReferrals.unshift(newRef);
      return res.status(201).json({ success: true, referral: newRef });
    }

    const row = {
      id: safeUuid(body.id),
      alumni_name: body.alumniName || 'Alumni Contributor',
      alumni_batch: body.alumniBatch || 'Class of 2022',
      alumni_current_role: body.alumniCurrentRole || 'Software Engineer',
      company_name: body.companyName,
      company_logo: body.companyLogo || body.companyName.slice(0, 2).toUpperCase(),
      role_title: body.roleTitle,
      location: body.location || 'Bengaluru / Hybrid',
      job_type: body.jobType || 'Full-Time',
      experience_required: body.experienceRequired || '2026 Batch Graduates',
      skills: Array.isArray(body.skills) ? body.skills : [],
      referral_deadline: body.referralDeadline || now,
      referral_instructions: body.referralInstructions || '',
      contact_email: body.contactEmail || 'alumni@university.edu',
      openings: Number(body.openings ?? 2),
      status: body.status || 'Active',
    };

    if (mode === 'supabase') {
      const { data, error } = await getSupabase()
        .from('alumni_referrals')
        .insert(row)
        .select()
        .single();
      if (error) throw error;
      return res.status(201).json({ success: true, referral: mapReferralFromDB(data) });
    }

    const result = await getPgPool().query(
      `INSERT INTO public.alumni_referrals (
        id, alumni_name, alumni_batch, alumni_current_role, company_name, company_logo,
        role_title, location, job_type, experience_required, skills,
        referral_deadline, referral_instructions, contact_email, openings, status
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16) RETURNING *`,
      [
        row.id,
        row.alumni_name,
        row.alumni_batch,
        row.alumni_current_role,
        row.company_name,
        row.company_logo,
        row.role_title,
        row.location,
        row.job_type,
        row.experience_required,
        row.skills,
        row.referral_deadline,
        row.referral_instructions,
        row.contact_email,
        row.openings,
        row.status,
      ]
    );
    res.status(201).json({ success: true, referral: mapReferralFromDB(result.rows[0]) });
  } catch (err) {
    console.error('Error creating referral:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
