require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

const routes = require('./routes');
const { errorHandler, notFound } = require('./middleware/errorHandler');

const DEMO_MODE = process.env.DEMO_MODE === 'true';

// Only connect to DB/Redis if not in demo mode
if (!DEMO_MODE) {
  require('./config/database');
  require('./config/redis');
}

const app = express();
const PORT = process.env.PORT || 5000;

app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 500, standardHeaders: true, legacyHeaders: false });
app.use('/api/', limiter);

app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

if (process.env.NODE_ENV !== 'test') app.use(morgan('dev'));

app.get('/health', (req, res) => {
  res.json({ status: 'ok', mode: DEMO_MODE ? 'demo' : 'production', timestamp: new Date().toISOString() });
});

app.use('/api', routes);
app.use(notFound);
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`🚀 CRM Server running on http://localhost:${PORT}`);
  if (DEMO_MODE) {
    console.log('⚡ Running in DEMO MODE — no database required');
    console.log('📧 Login: admin@crm.com / admin123');
  }
});

module.exports = app;
