
require('dotenv').config();

const express = require('express');
const cors = require('cors');

const passengerRoutes = require('./routes/passengers');
const referenceRoutes = require('./routes/reference');
const authRoutes = require('./routes/auth');

const app = express();
const port = Number(process.env.PORT) || 5000;

app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173'
}));

app.use(express.json({ limit: '1mb' }));

// API information
app.get('/', (_req, res) => res.json({
  name: 'Bus Link API',
  status: 'running',
  endpoints: [
    '/api/health',
    '/api/auth/login',
    '/api/passengers',
    '/api/buses',
    '/api/routes',
    '/api/conductors',
    '/api/payment-methods',
    '/api/transactions'
  ]
}));

// Health check
app.get('/api/health', (_req, res) => res.json({
  status: 'ok',
  service: 'Bus Link API'
}));

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/passengers', passengerRoutes);
app.use('/api', referenceRoutes);

// Error handler
app.use((err, _req, res, _next) => {
  console.error(err);

  res.status(500).json({
    error: 'Internal server error.'
  });
});

// Start server
app.listen(port, () => {
  console.log(`Bus Link API running at http://localhost:${port}`);
});
