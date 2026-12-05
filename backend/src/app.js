const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const authRoutes = require('./routes/auth');
const browseRoutes = require('./routes/browse');
const eventsRoutes = require('./routes/events');
const approvalsRoutes = require('./routes/approvals');
const adminRoutes = require('./routes/admin');
const followsRoutes = require('./routes/follows');
const settingsRoutes = require('./routes/settings');
const registrationsRoutes = require('./routes/registrations');
const discoverRoutes = require('./routes/discover');
const engagementRoutes = require('./routes/engagement');
const attendanceRoutes = require('./routes/attendance');
const notificationsRoutes = require('./routes/notifications');
const meRoutes = require('./routes/me');
const jobsRoutes = require('./routes/jobs');
const adminNotificationsRoutes = require('./routes/adminNotifications');
const connectDB = require('./config/db');

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(morgan('dev'));

// On serverless hosts (Vercel) nothing runs server.js, so connect on the first request.
// The promise is cached, so later requests do not reconnect. Locally, server.js connects
// first and this does nothing.
let dbReady = null;
app.use(async (req, res, next) => {
  try {
    if (!dbReady) dbReady = connectDB();
    await dbReady;
    next();
  } catch (err) {
    dbReady = null;
    next(err);
  }
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.get('/api/v1/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1', eventsRoutes); 
app.use('/api/v1', discoverRoutes);
app.use('/api/v1', browseRoutes);
app.use('/api/v1', followsRoutes);
app.use('/api/v1', settingsRoutes);
app.use('/api/v1', registrationsRoutes);
app.use('/api/v1', engagementRoutes);
app.use('/api/v1', attendanceRoutes);
app.use('/api/v1/notifications', notificationsRoutes);
app.use('/api/v1/me', meRoutes);
app.use('/api/v1/jobs', jobsRoutes);
app.use('/api/v1/approvals', approvalsRoutes);
app.use('/api/v1/admin', adminNotificationsRoutes);
app.use('/api/v1/admin', adminRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;