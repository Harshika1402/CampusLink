const express = require('express');
const router = express.Router();
const { getDbMode, getSupabase, getPgPool, getDemoState } = require('../db');
const { mapNocFromDB } = require('../mappers');

const NOC_ID_ALIASES = {
  'noc-101': '91000000-0000-0000-0000-000000000101',
  'noc-102': '91000000-0000-0000-0000-000000000102',
  'noc-103': '91000000-0000-0000-0000-000000000103',
  'noc-104': '91000000-0000-0000-0000-000000000104',
};

function resolveNocId(id) {
  return NOC_ID_ALIASES[id] || id;
}

// GET /api/noc-requests
router.get('/', async (req, res) => {
  try {
    const mode = getDbMode();
    if (mode === 'supabase') {
      const { data, error } = await getSupabase()
        .from('noc_requests')
        .select('*')
        .order('start_date', { ascending: true });
      if (error) throw error;
      const nocRequests = (data || []).map(mapNocFromDB);
      return res.json({ success: true, count: nocRequests.length, nocRequests });
    }
    if (mode === 'local_postgres') {
      const result = await getPgPool().query(
        'SELECT * FROM public.noc_requests ORDER BY start_date ASC'
      );
      const nocRequests = result.rows.map(mapNocFromDB);
      return res.json({ success: true, count: nocRequests.length, nocRequests });
    }
    const nocRequests = getDemoState().nocRequests;
    res.json({ success: true, count: nocRequests.length, nocRequests });
  } catch (err) {
    console.error('Error fetching NOC requests:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// PATCH /api/noc-requests/:id
router.patch('/:id', async (req, res) => {
  try {
    const { status, remarks } = req.body || {};
    if (!status) return res.status(400).json({ success: false, message: 'status is required' });
    const mode = getDbMode();

    if (mode === 'demo') {
      const noc = getDemoState().nocRequests.find((n) => n.id === req.params.id);
      if (!noc) return res.status(404).json({ success: false, message: 'NOC request not found' });
      noc.status = status;
      noc.remarks = remarks || '';
      return res.json({ success: true, nocRequest: noc });
    }

    const id = resolveNocId(req.params.id);

    if (mode === 'local_postgres') {
      const result = await getPgPool().query(
        'UPDATE public.noc_requests SET status = $1, remarks = $2 WHERE id = $3 RETURNING *',
        [status, remarks || '', id]
      );
      if (result.rows.length === 0) {
        return res.status(404).json({ success: false, message: 'NOC request not found' });
      }
      return res.json({ success: true, nocRequest: mapNocFromDB(result.rows[0]) });
    }

    const { data, error } = await getSupabase()
      .from('noc_requests')
      .update({ status, remarks: remarks || '' })
      .eq('id', id)
      .select()
      .maybeSingle();
    if (error) throw error;
    if (!data) return res.status(404).json({ success: false, message: 'NOC request not found' });
    res.json({ success: true, nocRequest: mapNocFromDB(data) });
  } catch (err) {
    console.error('Error updating NOC request:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
