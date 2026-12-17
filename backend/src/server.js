const express = require('express');
const cors = require('cors');
require('dotenv').config();

const { ensureLocalPostgresReady, getDbMode } = require('./db');

const healthRouter = require('./routes/health');
const drivesRouter = require('./routes/drives');
const applicationsRouter = require('./routes/applications');
const studentsRouter = require('./routes/students');
const internshipsRouter = require('./routes/internships');
const referralsRouter = require('./routes/referrals');
const mockDrivesRouter = require('./routes/mockDrives');
const analyticsRouter = require('./routes/analytics');
const interviewsRouter = require('./routes/interviews');
const notificationsRouter = require('./routes/notifications');
const auditLogsRouter = require('./routes/auditLogs');
const nocRequestsRouter = require('./routes/nocRequests');
const authRouter = require('./routes/auth');
const portalRouter = require('./routes/portal');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({
  origin: ['http://localhost:3000', 'http://127.0.0.1:3000'],
  credentials: true,
}));
app.use(express.json());

// Request logging in development
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`[${req.method}] ${req.originalUrl} -> ${res.statusCode} (${duration}ms)`);
  });
  next();
});

// API Routes
app.use('/api/health', healthRouter);
app.use('/api/drives', drivesRouter);
app.use('/api/applications', applicationsRouter);
app.use('/api/students', studentsRouter);
app.use('/api/internships', internshipsRouter);
app.use('/api/referrals', referralsRouter);
app.use('/api/mock-drives', mockDrivesRouter);
app.use('/api/analytics', analyticsRouter);
app.use('/api/interviews', interviewsRouter);
app.use('/api/notifications', notificationsRouter);
app.use('/api/audit-logs', auditLogsRouter);
app.use('/api/noc-requests', nocRequestsRouter);
app.use('/api/auth', authRouter);
app.use('/api/portal', portalRouter);

// Root Welcome Endpoint
app.get('/', (req, res) => {
  const mode = getDbMode();
  res.json({
    name: 'CampusLink Placement Cell Portal API',
    version: '2.0.0',
    database:
      mode === 'supabase'
        ? 'Supabase Cloud (Connected)'
        : mode === 'local_postgres'
        ? 'Local Supabase Postgres (Connected)'
        : 'Demo Fallback',
    documentation: {
      health: 'GET /api/health',
      bootstrap: 'GET /api/portal/bootstrap',
      drives: 'GET /api/drives, POST /api/drives, PUT /api/drives/:id, PATCH /api/drives/:id/status',
      applications: 'GET /api/applications, POST /api/applications, PATCH /api/applications/:id/status',
      students: 'GET /api/students, PUT /api/students/:id',
      interviews: 'GET /api/interviews, POST /api/interviews',
      internships: 'GET /api/internships, POST /api/internships, POST /api/internships/:id/apply',
      referrals: 'GET /api/referrals, POST /api/referrals',
      mockDrives: 'GET /api/mock-drives, POST /api/mock-drives',
      notifications: 'GET /api/notifications, PATCH /api/notifications/:id/read',
      auditLogs: 'GET /api/audit-logs, POST /api/audit-logs',
      nocRequests: 'GET /api/noc-requests, PATCH /api/noc-requests/:id',
      auth: 'POST /api/auth/login, POST /api/auth/register',
      analytics: 'GET /api/analytics/summary',
    },
  });
});

// 404 Handler
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route not found: ${req.originalUrl}` });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('[Internal Error]', err);
  res.status(500).json({ success: false, error: err.message || 'Internal Server Error' });
});

async function startServer() {
  await ensureLocalPostgresReady();
  const mode = getDbMode();

  app.listen(PORT, () => {
    console.log(`=======================================================`);
    console.log(` CampusLink Backend Server running on port ${PORT}`);
    console.log(
      ` Database Mode: ${
        mode === 'supabase'
          ? 'Supabase Cloud'
          : mode === 'local_postgres'
          ? 'Local Supabase Postgres (localhost:5432)'
          : 'Demo Fallback'
      }`
    );
    console.log(` Health check: http://localhost:${PORT}/api/health`);
    console.log(` Portal Bootstrap: http://localhost:${PORT}/api/portal/bootstrap`);
    console.log(`=======================================================`);
  });
}

startServer();

module.exports = app;
