const express = require('express');
const crypto = require('crypto');
const router = express.Router();
const { getDbMode, getSupabase, getPgPool, getDemoState } = require('../db');
const { mapNotificationFromDB } = require('../mappers');

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function safeUuid(id) {
  return id && UUID_REGEX.test(id) ? id : crypto.randomUUID();
}

// GET /api/notifications
router.get('/', async (req, res) => {
  try {
    const mode = getDbMode();
    if (mode === 'supabase') {
      const { data, error } = await getSupabase()
        .from('notifications')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      const notifications = (data || []).map(mapNotificationFromDB);
      return res.json({ success: true, count: notifications.length, notifications });
    }
    if (mode === 'local_postgres') {
      const result = await getPgPool().query(
        'SELECT * FROM public.notifications ORDER BY created_at DESC'
      );
      const notifications = result.rows.map(mapNotificationFromDB);
      return res.json({ success: true, count: notifications.length, notifications });
    }
    const notifications = getDemoState().notifications;
    res.json({ success: true, count: notifications.length, notifications });
  } catch (err) {
    console.error('Error fetching notifications:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/notifications
router.post('/', async (req, res) => {
  try {
    const body = req.body || {};
    const now = new Date().toISOString();
    const mode = getDbMode();

    if (mode === 'demo' || !body.userId || !UUID_REGEX.test(body.userId)) {
      const newNotif = {
        id: body.id || `notif-${Date.now()}`,
        userId: body.userId || 'user-student-1',
        title: body.title || 'Portal Notification',
        message: body.message || '',
        type: body.type || 'system',
        link: body.link || undefined,
        isRead: Boolean(body.isRead),
        createdAt: body.createdAt || now,
      };
      if (mode === 'demo') getDemoState().notifications.unshift(newNotif);
      return res.status(201).json({ success: true, notification: newNotif });
    }

    const row = {
      id: safeUuid(body.id),
      user_id: body.userId,
      title: body.title || 'Portal Notification',
      message: body.message || '',
      type: body.type || 'system',
      link: body.link || null,
      is_read: Boolean(body.isRead),
    };

    if (mode === 'supabase') {
      const { data, error } = await getSupabase()
        .from('notifications')
        .insert(row)
        .select()
        .single();
      if (error) throw error;
      return res.status(201).json({ success: true, notification: mapNotificationFromDB(data) });
    }

    const result = await getPgPool().query(
      `INSERT INTO public.notifications (id, user_id, title, message, type, link, is_read)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [row.id, row.user_id, row.title, row.message, row.type, row.link, row.is_read]
    );
    res.status(201).json({ success: true, notification: mapNotificationFromDB(result.rows[0]) });
  } catch (err) {
    console.error('Error creating notification:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// PATCH /api/notifications/read-all
router.patch('/read-all', async (req, res) => {
  try {
    const mode = getDbMode();
    if (mode === 'demo') {
      getDemoState().notifications.forEach((n) => {
        n.isRead = true;
      });
      return res.json({ success: true });
    }
    if (mode === 'local_postgres') {
      await getPgPool().query('UPDATE public.notifications SET is_read = TRUE WHERE is_read = FALSE');
      return res.json({ success: true });
    }
    const { error } = await getSupabase()
      .from('notifications')
      .update({ is_read: true })
      .eq('is_read', false);
    if (error) throw error;
    res.json({ success: true });
  } catch (err) {
    console.error('Error marking all notifications read:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// PATCH /api/notifications/:id/read
router.patch('/:id/read', async (req, res) => {
  try {
    const mode = getDbMode();
    if (mode === 'demo') {
      const notif = getDemoState().notifications.find((n) => n.id === req.params.id);
      if (notif) notif.isRead = true;
      return res.json({ success: true });
    }
    if (!UUID_REGEX.test(req.params.id)) {
      return res.json({ success: true });
    }
    if (mode === 'local_postgres') {
      await getPgPool().query('UPDATE public.notifications SET is_read = TRUE WHERE id = $1', [
        req.params.id,
      ]);
      return res.json({ success: true });
    }
    const { error } = await getSupabase()
      .from('notifications')
      .update({ is_read: true })
      .eq('id', req.params.id);
    if (error) throw error;
    res.json({ success: true });
  } catch (err) {
    console.error('Error marking notification read:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
