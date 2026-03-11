const jwt = require('jsonwebtoken');

const DEMO_MODE = process.env.DEMO_MODE === 'true';

let pool, cache;
if (!DEMO_MODE) {
  pool = require('../config/database');
  cache = require('../config/redis').cache;
}

const { store } = DEMO_MODE ? require('../config/mockStore') : { store: null };

const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'demo_secret_key');

    if (DEMO_MODE) {
      const user = store.users.find(u => u.id === decoded.id);
      if (!user || !user.is_active) return res.status(401).json({ error: 'User not found' });
      const { password: _, ...safeUser } = user;
      req.user = safeUser;
      return next();
    }

    // Check blacklist
    const isBlacklisted = await cache.exists(`blacklist:${token}`);
    if (isBlacklisted) return res.status(401).json({ error: 'Token has been revoked' });

    const cachedUser = await cache.get(`user:${decoded.id}`);
    if (cachedUser) { req.user = cachedUser; return next(); }

    const result = await pool.query('SELECT id, name, email, role, is_active FROM users WHERE id = $1', [decoded.id]);
    if (!result.rows[0] || !result.rows[0].is_active) return res.status(401).json({ error: 'User not found or inactive' });
    req.user = result.rows[0];
    await cache.set(`user:${decoded.id}`, req.user, 300);
    next();
  } catch (err) {
    if (err.name === 'JsonWebTokenError') return res.status(401).json({ error: 'Invalid token' });
    if (err.name === 'TokenExpiredError') return res.status(401).json({ error: 'Token expired' });
    next(err);
  }
};

const authorize = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) return res.status(403).json({ error: 'Insufficient permissions' });
  next();
};

module.exports = { authenticate, authorize };
