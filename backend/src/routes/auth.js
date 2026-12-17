const express = require('express');
const crypto = require('crypto');
const router = express.Router();
const { getDbMode, getSupabase, getPgPool, getDemoState } = require('../db');
const { mapUserFromDB, mapStudentFromDB } = require('../mappers');

// GET /api/auth/users
router.get('/users', async (req, res) => {
  try {
    const mode = getDbMode();
    if (mode === 'supabase') {
      const { data, error } = await getSupabase().from('profiles').select('*');
      if (error) throw error;
      return res.json({ success: true, users: (data || []).map(mapUserFromDB) });
    }
    if (mode === 'local_postgres') {
      const result = await getPgPool().query('SELECT * FROM public.profiles ORDER BY created_at ASC');
      return res.json({ success: true, users: result.rows.map(mapUserFromDB) });
    }
    res.json({ success: true, users: getDemoState().users });
  } catch (err) {
    console.error('Error fetching users:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password, role } = req.body || {};
    if (!email) return res.status(400).json({ success: false, message: 'Email is required' });
    const normalizedEmail = String(email).trim().toLowerCase();
    const mode = getDbMode();

    if (mode === 'demo') {
      const state = getDemoState();
      const existing = state.users.find((u) => u.email.toLowerCase() === normalizedEmail);
      if (existing) return res.json({ success: true, user: existing });

      const roleMatch = role ? state.users.find((u) => u.role === role) : null;
      if (roleMatch) return res.json({ success: true, user: roleMatch });

      return res.status(401).json({
        success: false,
        message: 'No account found with that email. Use Register or 1-Click Demo access.',
      });
    }

    if (mode === 'local_postgres') {
      const pool = getPgPool();
      const exactRes = await pool.query('SELECT * FROM public.profiles WHERE LOWER(email) = $1 LIMIT 1', [
        normalizedEmail,
      ]);
      if (exactRes.rows.length > 0) {
        return res.json({ success: true, user: mapUserFromDB(exactRes.rows[0]) });
      }
      if (role) {
        const roleRes = await pool.query('SELECT * FROM public.profiles WHERE role = $1 LIMIT 1', [
          role,
        ]);
        if (roleRes.rows.length > 0) {
          return res.json({ success: true, user: mapUserFromDB(roleRes.rows[0]) });
        }
      }
      return res.status(401).json({
        success: false,
        message: 'No account found with that email. Use New Registration or 1-Click Demo access.',
      });
    }

    const supabase = getSupabase();
    if (password) {
      const { data: authData, error: authErr } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      });
      if (!authErr && authData?.user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', authData.user.id)
          .maybeSingle();
        if (profile) return res.json({ success: true, user: mapUserFromDB(profile) });
      }
    }

    const { data: profileMatch } = await supabase
      .from('profiles')
      .select('*')
      .eq('email', normalizedEmail)
      .maybeSingle();
    if (profileMatch) return res.json({ success: true, user: mapUserFromDB(profileMatch) });

    if (role) {
      const { data: roleProfile } = await supabase
        .from('profiles')
        .select('*')
        .eq('role', role)
        .limit(1)
        .maybeSingle();
      if (roleProfile) return res.json({ success: true, user: mapUserFromDB(roleProfile) });
    }

    return res.status(401).json({
      success: false,
      message: 'Invalid credentials. Use New Registration or 1-Click Demo access.',
    });
  } catch (err) {
    console.error('Error during login:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { fullName, email, password, universityId, branch, role } = req.body || {};
    if (!fullName || !email) {
      return res.status(400).json({ success: false, message: 'fullName and email are required' });
    }
    const normalizedEmail = String(email).trim().toLowerCase();
    const userRole = role || 'STUDENT';
    const mode = getDbMode();

    if (mode === 'demo') {
      const state = getDemoState();
      if (state.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
        return res.status(409).json({
          success: false,
          message: 'An account with this email already exists.',
        });
      }
      const userId = `user-${Date.now()}`;
      const newUser = {
        id: userId,
        name: fullName.trim(),
        email: normalizedEmail,
        role: userRole,
        department: branch || 'Training & Placement Cell',
      };
      state.users.push(newUser);

      let studentProfile = null;
      if (userRole === 'STUDENT') {
        studentProfile = {
          id: `student-${Date.now()}`,
          userId,
          fullName: fullName.trim(),
          universityId: universityId || `2026REG${Math.floor(1000 + Math.random() * 9000)}`,
          email: normalizedEmail,
          phone: '',
          branch: branch || 'Computer Science & Engineering',
          degree: 'B.Tech',
          graduationYear: 2026,
          cgpa: 8.0,
          tenthPercentage: 85.0,
          twelfthPercentage: 85.0,
          activeBacklogs: 0,
          historyOfBacklogs: 0,
          skills: ['Data Structures', 'Algorithms'],
          projects: [],
          certifications: [],
          internships: [],
          profileCompletionPercentage: 42,
          placementStatus: 'Not Placed',
        };
        state.students.push(studentProfile);
      }
      return res.status(201).json({ success: true, user: newUser, studentProfile });
    }

    if (mode === 'local_postgres') {
      const pool = getPgPool();
      const existing = await pool.query('SELECT id FROM public.profiles WHERE LOWER(email) = $1', [
        normalizedEmail,
      ]);
      if (existing.rows.length > 0) {
        return res.status(409).json({
          success: false,
          message: 'An account with this email already exists.',
        });
      }

      const userId = crypto.randomUUID();
      await pool.query(
        'INSERT INTO auth.users (id, email) VALUES ($1, $2) ON CONFLICT (id) DO NOTHING',
        [userId, normalizedEmail]
      );
      const profRes = await pool.query(
        `INSERT INTO public.profiles (id, email, full_name, role, department)
         VALUES ($1, $2, $3, $4, $5) RETURNING *`,
        [userId, normalizedEmail, fullName.trim(), userRole, branch || 'Training & Placement Cell']
      );

      let studentProfile = null;
      if (userRole === 'STUDENT') {
        const spRes = await pool.query(
          `INSERT INTO public.student_profiles (
            id, user_id, university_id, branch, degree, graduation_year,
            cgpa, tenth_percentage, twelfth_percentage, skills, profile_completion_percentage
          ) VALUES ($1,$2,$3,$4,'B.Tech',2026,8.0,85.0,85.0,$5,42) RETURNING *`,
          [
            crypto.randomUUID(),
            userId,
            universityId || `2026REG${Math.floor(1000 + Math.random() * 9000)}`,
            branch || 'Computer Science & Engineering',
            ['Data Structures', 'Algorithms'],
          ]
        );
        studentProfile = mapStudentFromDB({
          ...spRes.rows[0],
          full_name: fullName.trim(),
          email: normalizedEmail,
        });
      }

      return res.status(201).json({
        success: true,
        user: mapUserFromDB(profRes.rows[0]),
        studentProfile,
      });
    }

    const supabase = getSupabase();
    const { data: signUpData, error: signUpErr } = await supabase.auth.signUp({
      email: normalizedEmail,
      password: password || 'campuslink@2026',
      options: { data: { full_name: fullName.trim(), role: userRole } },
    });
    if (signUpErr) {
      return res.status(400).json({ success: false, message: signUpErr.message });
    }

    const userId = signUpData.user.id;
    const { data: profileRow, error: profileErr } = await supabase
      .from('profiles')
      .upsert({
        id: userId,
        email: normalizedEmail,
        full_name: fullName.trim(),
        role: userRole,
        department: branch || 'Training & Placement Cell',
      })
      .select()
      .single();
    if (profileErr) throw profileErr;

    let studentProfile = null;
    if (userRole === 'STUDENT') {
      const { data: spRow, error: spErr } = await supabase
        .from('student_profiles')
        .insert({
          user_id: userId,
          university_id: universityId || `2026REG${Math.floor(1000 + Math.random() * 9000)}`,
          branch: branch || 'Computer Science & Engineering',
          graduation_year: 2026,
          cgpa: 8.0,
          tenth_percentage: 85.0,
          twelfth_percentage: 85.0,
          skills: ['Data Structures', 'Algorithms'],
        })
        .select('*, profiles (*)')
        .single();
      if (spErr) throw spErr;
      studentProfile = mapStudentFromDB(spRow);
    }

    res.status(201).json({
      success: true,
      user: mapUserFromDB(profileRow),
      studentProfile,
    });
  } catch (err) {
    console.error('Error registering user:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
