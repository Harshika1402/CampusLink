const express = require('express');
const crypto = require('crypto');
const router = express.Router();
const { getDbMode, getSupabase, getPgPool, getDemoState } = require('../db');
const { mapDriveFromDB } = require('../mappers');

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function safeUuid(id) {
  return id && UUID_REGEX.test(id) ? id : crypto.randomUUID();
}

// GET /api/drives
router.get('/', async (req, res) => {
  try {
    const mode = getDbMode();
    if (mode === 'supabase') {
      const { data, error } = await getSupabase()
        .from('placement_drives')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      const drives = (data || []).map(mapDriveFromDB);
      return res.json({ success: true, count: drives.length, drives });
    }
    if (mode === 'local_postgres') {
      const result = await getPgPool().query(
        'SELECT * FROM public.placement_drives ORDER BY created_at DESC'
      );
      const drives = result.rows.map(mapDriveFromDB);
      return res.json({ success: true, count: drives.length, drives });
    }
    const drives = getDemoState().drives;
    return res.json({ success: true, count: drives.length, drives });
  } catch (err) {
    console.error('Error fetching drives:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/drives/:id
router.get('/:id', async (req, res) => {
  try {
    const mode = getDbMode();
    if (mode === 'supabase') {
      const { data, error } = await getSupabase()
        .from('placement_drives')
        .select('*')
        .eq('id', req.params.id)
        .maybeSingle();
      if (error) throw error;
      if (!data) return res.status(404).json({ success: false, message: 'Drive not found' });
      return res.json({ success: true, drive: mapDriveFromDB(data) });
    }
    if (mode === 'local_postgres') {
      if (!UUID_REGEX.test(req.params.id)) {
        return res.status(404).json({ success: false, message: 'Drive not found' });
      }
      const result = await getPgPool().query('SELECT * FROM public.placement_drives WHERE id = $1', [
        req.params.id,
      ]);
      if (result.rows.length === 0) {
        return res.status(404).json({ success: false, message: 'Drive not found' });
      }
      return res.json({ success: true, drive: mapDriveFromDB(result.rows[0]) });
    }
    const drive = getDemoState().drives.find((d) => d.id === req.params.id);
    if (!drive) return res.status(404).json({ success: false, message: 'Drive not found' });
    return res.json({ success: true, drive });
  } catch (err) {
    console.error('Error fetching drive:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/drives
router.post('/', async (req, res) => {
  try {
    const body = req.body || {};
    if (!body.companyName || !body.jobTitle) {
      return res.status(400).json({ success: false, message: 'companyName and jobTitle are required' });
    }
    const now = new Date().toISOString();
    const mode = getDbMode();

    if (mode === 'demo') {
      const newDrive = {
        id: body.id || `drive-${Date.now()}`,
        companyName: body.companyName,
        companyLogo: body.companyLogo || body.companyName.slice(0, 2).toUpperCase(),
        companyTier: body.companyTier || 'Tier 1 (Dream)',
        jobTitle: body.jobTitle,
        jobDescription: body.jobDescription || '',
        jobLocation: body.jobLocation || 'Bengaluru / Hybrid',
        employmentType: body.employmentType || 'Full-Time',
        ctcLpa: Number(body.ctcLpa) || 0,
        stipendMonthly: body.stipendMonthly ? Number(body.stipendMonthly) : undefined,
        applicationDeadline: body.applicationDeadline || now,
        driveDate: body.driveDate || now,
        selectionRounds: body.selectionRounds || ['Online Assessment', 'Technical Interview', 'HR Interview'],
        eligibleBranches: body.eligibleBranches || ['Computer Science & Engineering', 'Information Technology'],
        minCgpa: Number(body.minCgpa ?? 6.5),
        maxBacklogs: Number(body.maxBacklogs ?? 0),
        minTenthPercentage: Number(body.minTenthPercentage ?? 60),
        minTwelfthPercentage: Number(body.minTwelfthPercentage ?? 60),
        allowedGraduationYears: body.allowedGraduationYears || [2026],
        requiredSkills: body.requiredSkills || [],
        otherConditions: body.otherConditions || undefined,
        status: body.status || 'Applications Open',
        totalApplicants: 0,
        shortlistedCount: 0,
        selectedCount: 0,
        createdBy: body.createdBy || 'user-admin-1',
        createdAt: now,
        updatedAt: now,
      };
      getDemoState().drives.unshift(newDrive);
      return res.status(201).json({ success: true, drive: newDrive });
    }

    const row = {
      id: safeUuid(body.id),
      company_name: body.companyName,
      company_logo: body.companyLogo || body.companyName.slice(0, 2).toUpperCase(),
      company_tier: body.companyTier || 'Tier 1 (Dream)',
      job_title: body.jobTitle,
      job_description: body.jobDescription || '',
      job_location: body.jobLocation || 'Bengaluru / Hybrid',
      employment_type: body.employmentType || 'Full-Time',
      ctc_lpa: Number(body.ctcLpa) || 0,
      stipend_monthly: body.stipendMonthly ? Number(body.stipendMonthly) : null,
      application_deadline: body.applicationDeadline || now,
      drive_date: body.driveDate || now,
      selection_rounds: body.selectionRounds || ['Online Assessment', 'Technical Interview', 'HR Interview'],
      eligible_branches: body.eligibleBranches || ['Computer Science & Engineering', 'Information Technology'],
      min_cgpa: Number(body.minCgpa ?? 6.5),
      max_backlogs: Number(body.maxBacklogs ?? 0),
      min_tenth_percentage: Number(body.minTenthPercentage ?? 60),
      min_twelfth_percentage: Number(body.minTwelfthPercentage ?? 60),
      allowed_graduation_years: body.allowedGraduationYears || [2026],
      required_skills: body.requiredSkills || [],
      other_conditions: body.otherConditions || null,
      status: body.status || 'Applications Open',
      created_by: body.createdBy && UUID_REGEX.test(body.createdBy) ? body.createdBy : null,
    };

    if (mode === 'supabase') {
      const { data, error } = await getSupabase()
        .from('placement_drives')
        .insert(row)
        .select()
        .single();
      if (error) throw error;
      return res.status(201).json({ success: true, drive: mapDriveFromDB(data) });
    }

    const result = await getPgPool().query(
      `INSERT INTO public.placement_drives (
        id, company_name, company_logo, company_tier, job_title, job_description,
        job_location, employment_type, ctc_lpa, stipend_monthly, application_deadline,
        drive_date, selection_rounds, eligible_branches, min_cgpa, max_backlogs,
        min_tenth_percentage, min_twelfth_percentage, allowed_graduation_years,
        required_skills, other_conditions, status, created_by
      ) VALUES (
        $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23
      ) RETURNING *`,
      [
        row.id,
        row.company_name,
        row.company_logo,
        row.company_tier,
        row.job_title,
        row.job_description,
        row.job_location,
        row.employment_type,
        row.ctc_lpa,
        row.stipend_monthly,
        row.application_deadline,
        row.drive_date,
        row.selection_rounds,
        row.eligible_branches,
        row.min_cgpa,
        row.max_backlogs,
        row.min_tenth_percentage,
        row.min_twelfth_percentage,
        row.allowed_graduation_years,
        row.required_skills,
        row.other_conditions,
        row.status,
        row.created_by,
      ]
    );
    res.status(201).json({ success: true, drive: mapDriveFromDB(result.rows[0]) });
  } catch (err) {
    console.error('Error creating drive:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// PUT /api/drives/:id
router.put('/:id', async (req, res) => {
  try {
    const body = req.body || {};
    const now = new Date().toISOString();
    const mode = getDbMode();

    if (mode === 'demo') {
      const drives = getDemoState().drives;
      const idx = drives.findIndex((d) => d.id === req.params.id);
      if (idx === -1) return res.status(404).json({ success: false, message: 'Drive not found' });
      drives[idx] = { ...drives[idx], ...body, updatedAt: now };
      return res.json({ success: true, drive: drives[idx] });
    }

    if (mode === 'supabase') {
      const patch = { updated_at: now };
      if (body.companyName !== undefined) patch.company_name = body.companyName;
      if (body.jobTitle !== undefined) patch.job_title = body.jobTitle;
      if (body.jobDescription !== undefined) patch.job_description = body.jobDescription;
      if (body.jobLocation !== undefined) patch.job_location = body.jobLocation;
      if (body.ctcLpa !== undefined) patch.ctc_lpa = Number(body.ctcLpa);
      if (body.status !== undefined) patch.status = body.status;
      if (body.minCgpa !== undefined) patch.min_cgpa = Number(body.minCgpa);
      if (body.maxBacklogs !== undefined) patch.max_backlogs = Number(body.maxBacklogs);

      const { data, error } = await getSupabase()
        .from('placement_drives')
        .update(patch)
        .eq('id', req.params.id)
        .select()
        .maybeSingle();
      if (error) throw error;
      if (!data) return res.status(404).json({ success: false, message: 'Drive not found' });
      return res.json({ success: true, drive: mapDriveFromDB(data) });
    }

    if (!UUID_REGEX.test(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Drive not found' });
    }
    const result = await getPgPool().query(
      `UPDATE public.placement_drives
       SET company_name = COALESCE($1, company_name),
           job_title = COALESCE($2, job_title),
           job_description = COALESCE($3, job_description),
           job_location = COALESCE($4, job_location),
           ctc_lpa = COALESCE($5, ctc_lpa),
           status = COALESCE($6, status),
           min_cgpa = COALESCE($7, min_cgpa),
           max_backlogs = COALESCE($8, max_backlogs),
           updated_at = NOW()
       WHERE id = $9 RETURNING *`,
      [
        body.companyName ?? null,
        body.jobTitle ?? null,
        body.jobDescription ?? null,
        body.jobLocation ?? null,
        body.ctcLpa != null ? Number(body.ctcLpa) : null,
        body.status ?? null,
        body.minCgpa != null ? Number(body.minCgpa) : null,
        body.maxBacklogs != null ? Number(body.maxBacklogs) : null,
        req.params.id,
      ]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Drive not found' });
    }
    res.json({ success: true, drive: mapDriveFromDB(result.rows[0]) });
  } catch (err) {
    console.error('Error updating drive:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// PATCH /api/drives/:id/status
router.patch('/:id/status', async (req, res) => {
  try {
    const { status } = req.body || {};
    if (!status) return res.status(400).json({ success: false, message: 'status is required' });
    const now = new Date().toISOString();
    const mode = getDbMode();

    if (mode === 'demo') {
      const drives = getDemoState().drives;
      const idx = drives.findIndex((d) => d.id === req.params.id);
      if (idx === -1) return res.status(404).json({ success: false, message: 'Drive not found' });
      drives[idx] = { ...drives[idx], status, updatedAt: now };
      return res.json({ success: true, drive: drives[idx] });
    }

    if (mode === 'supabase') {
      const { data, error } = await getSupabase()
        .from('placement_drives')
        .update({ status, updated_at: now })
        .eq('id', req.params.id)
        .select()
        .maybeSingle();
      if (error) throw error;
      if (!data) return res.status(404).json({ success: false, message: 'Drive not found' });
      return res.json({ success: true, drive: mapDriveFromDB(data) });
    }

    if (!UUID_REGEX.test(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Drive not found' });
    }
    const result = await getPgPool().query(
      'UPDATE public.placement_drives SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
      [status, req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Drive not found' });
    }
    res.json({ success: true, drive: mapDriveFromDB(result.rows[0]) });
  } catch (err) {
    console.error('Error updating drive status:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/drives/:id/duplicate
router.post('/:id/duplicate', async (req, res) => {
  try {
    const now = new Date().toISOString();
    const mode = getDbMode();

    if (mode === 'demo') {
      const drives = getDemoState().drives;
      const original = drives.find((d) => d.id === req.params.id);
      if (!original) return res.status(404).json({ success: false, message: 'Drive not found' });
      const duplicated = {
        ...original,
        id: (req.body && req.body.newId) || `drive-${Date.now()}`,
        jobTitle: `${original.jobTitle} (Duplicate)`,
        status: 'Draft',
        totalApplicants: 0,
        shortlistedCount: 0,
        selectedCount: 0,
        createdAt: now,
        updatedAt: now,
      };
      drives.unshift(duplicated);
      return res.status(201).json({ success: true, drive: duplicated });
    }

    if (mode === 'supabase') {
      const supabase = getSupabase();
      const { data: original, error: fetchErr } = await supabase
        .from('placement_drives')
        .select('*')
        .eq('id', req.params.id)
        .maybeSingle();
      if (fetchErr) throw fetchErr;
      if (!original) return res.status(404).json({ success: false, message: 'Drive not found' });

      const { data: inserted, error: insertErr } = await supabase
        .from('placement_drives')
        .insert({
          ...original,
          id: crypto.randomUUID(),
          job_title: `${original.job_title} (Duplicate)`,
          status: 'Draft',
          total_applicants: 0,
          shortlisted_count: 0,
          selected_count: 0,
          created_at: now,
          updated_at: now,
        })
        .select()
        .single();
      if (insertErr) throw insertErr;
      return res.status(201).json({ success: true, drive: mapDriveFromDB(inserted) });
    }

    if (!UUID_REGEX.test(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Drive not found' });
    }
    const pool = getPgPool();
    const origRes = await pool.query('SELECT * FROM public.placement_drives WHERE id = $1', [
      req.params.id,
    ]);
    if (origRes.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Drive not found' });
    }
    const orig = origRes.rows[0];
    const newId = safeUuid(req.body && req.body.newId);
    const insRes = await pool.query(
      `INSERT INTO public.placement_drives (
        id, company_name, company_logo, company_tier, job_title, job_description,
        job_location, employment_type, ctc_lpa, stipend_monthly, application_deadline,
        drive_date, selection_rounds, eligible_branches, min_cgpa, max_backlogs,
        min_tenth_percentage, min_twelfth_percentage, allowed_graduation_years,
        required_skills, other_conditions, status, created_by
      ) VALUES (
        $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,'Draft',$22
      ) RETURNING *`,
      [
        newId,
        orig.company_name,
        orig.company_logo,
        orig.company_tier,
        `${orig.job_title} (Duplicate)`,
        orig.job_description,
        orig.job_location,
        orig.employment_type,
        orig.ctc_lpa,
        orig.stipend_monthly,
        orig.application_deadline,
        orig.drive_date,
        orig.selection_rounds,
        orig.eligible_branches,
        orig.min_cgpa,
        orig.max_backlogs,
        orig.min_tenth_percentage,
        orig.min_twelfth_percentage,
        orig.allowed_graduation_years,
        orig.required_skills,
        orig.other_conditions,
        orig.created_by,
      ]
    );
    res.status(201).json({ success: true, drive: mapDriveFromDB(insRes.rows[0]) });
  } catch (err) {
    console.error('Error duplicating drive:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
