const express = require('express');
const crypto = require('crypto');
const router = express.Router();
const { getDbMode, getSupabase, getPgPool, getDemoState } = require('../db');
const { mapAuditLogFromDB } = require('../mappers');

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function safeUuid(id) {
  return id && UUID_REGEX.test(id) ? id : crypto.randomUUID();
}

// GET /api/audit-logs
router.get('/', async (req, res) => {
  try {
    const mode = getDbMode();
    if (mode === 'supabase') {
      const { data, error } = await getSupabase()
        .from('audit_logs')
        .select('*')
        .order('timestamp', { ascending: false })
        .limit(200);
      if (error) throw error;
      const auditLogs = (data || []).map(mapAuditLogFromDB);
      return res.json({ success: true, count: auditLogs.length, auditLogs });
    }
    if (mode === 'local_postgres') {
      const result = await getPgPool().query(
        'SELECT * FROM public.audit_logs ORDER BY timestamp DESC LIMIT 200'
      );
      const auditLogs = result.rows.map(mapAuditLogFromDB);
      return res.json({ success: true, count: auditLogs.length, auditLogs });
    }
    const auditLogs = getDemoState().auditLogs;
    res.json({ success: true, count: auditLogs.length, auditLogs });
  } catch (err) {
    console.error('Error fetching audit logs:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/audit-logs
router.post('/', async (req, res) => {
  try {
    const body = req.body || {};
    const now = new Date().toISOString();
    const mode = getDbMode();

    if (mode === 'demo') {
      const entry = {
        id: body.id || `audit-${Date.now()}`,
        actorName: body.actorName || 'System',
        actorRole: body.actorRole || 'PLACEMENT_ADMIN',
        action: body.action || 'SYSTEM_EVENT',
        targetType: body.targetType || 'System',
        targetId: body.targetId || '',
        targetTitle: body.targetTitle || '',
        details: body.details || '',
        ipAddress: body.ipAddress || '10.0.4.18 (Campus Net)',
        timestamp: body.timestamp || now,
      };
      getDemoState().auditLogs.unshift(entry);
      return res.status(201).json({ success: true, auditLog: entry });
    }

    const row = {
      id: safeUuid(body.id),
      actor_name: body.actorName || 'System',
      actor_role: body.actorRole || 'PLACEMENT_ADMIN',
      action: body.action || 'SYSTEM_EVENT',
      target_type: body.targetType || 'System',
      target_id: String(body.targetId || ''),
      target_title: body.targetTitle || '',
      details: body.details || '',
      ip_address: body.ipAddress || '10.0.4.18 (Campus Net)',
      timestamp: body.timestamp || now,
    };

    if (mode === 'supabase') {
      const { data, error } = await getSupabase()
        .from('audit_logs')
        .insert(row)
        .select()
        .single();
      if (error) throw error;
      return res.status(201).json({ success: true, auditLog: mapAuditLogFromDB(data) });
    }

    const result = await getPgPool().query(
      `INSERT INTO public.audit_logs (
        id, actor_name, actor_role, action, target_type, target_id, target_title, details, ip_address, timestamp
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
      [
        row.id,
        row.actor_name,
        row.actor_role,
        row.action,
        row.target_type,
        row.target_id,
        row.target_title,
        row.details,
        row.ip_address,
        row.timestamp,
      ]
    );
    res.status(201).json({ success: true, auditLog: mapAuditLogFromDB(result.rows[0]) });
  } catch (err) {
    console.error('Error recording audit log:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
