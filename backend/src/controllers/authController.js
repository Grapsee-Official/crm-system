const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const DEMO_MODE = process.env.DEMO_MODE === 'true';

let pool, cache;
if (!DEMO_MODE) {
  pool = require('../config/database');
  cache = require('../config/redis').cache;
}

const { store } = DEMO_MODE ? require('../config/mockStore') : { store: null };

const generateToken = (user) => {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET || 'demo_secret_key',
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

// ─── DEMO MODE ────────────────────────────────────────────────────────────────

const loginDemo = async (req, res) => {
  const { email, password } = req.body;
  const user = store.users.find(u => u.email === email && u.is_active);
  if (!user) return res.status(401).json({ error: 'Invalid credentials' });
  const valid = await bcrypt.compare(password, user.password);
  if (!valid) return res.status(401).json({ error: 'Invalid credentials' });
  user.last_login = new Date().toISOString();
  const { password: _, ...safeUser } = user;
  const token = generateToken(safeUser);
  res.json({ user: safeUser, token });
};

const registerDemo = async (req, res) => {
  const { name, email, password, role = 'agent' } = req.body;
  if (store.users.find(u => u.email === email)) {
    return res.status(409).json({ error: 'Email already registered' });
  }
  const { v4: uuidv4 } = require('uuid');
  const hashed = await bcrypt.hash(password, 10);
  const user = { id: uuidv4(), name, email, password: hashed, role, is_active: true, last_login: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() };
  store.users.push(user);
  const { password: _, ...safeUser } = user;
  res.status(201).json({ user: safeUser, token: generateToken(safeUser) });
};

const getMeDemo = (req, res) => res.json({ user: req.user });
const logoutDemo = (req, res) => res.json({ message: 'Logged out' });

const updateProfileDemo = (req, res) => {
  const { name } = req.body;
  const user = store.users.find(u => u.id === req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  user.name = name;
  const { password: _, ...safeUser } = user;
  res.json({ user: safeUser });
};

// ─── REAL MODE ────────────────────────────────────────────────────────────────

const register = async (req, res, next) => {
  try {
    const { name, email, password, role = 'agent' } = req.body;
    const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (existing.rows.length) return res.status(409).json({ error: 'Email already registered' });
    const hashedPassword = await bcrypt.hash(password, 12);
    const result = await pool.query(
      `INSERT INTO users (name, email, password, role) VALUES ($1, $2, $3, $4) RETURNING id, name, email, role`,
      [name, email, hashedPassword, role]
    );
    const user = result.rows[0];
    res.status(201).json({ user, token: generateToken(user) });
  } catch (err) { next(err); }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const result = await pool.query(
      'SELECT id, name, email, password, role, is_active FROM users WHERE email = $1', [email]
    );
    const user = result.rows[0];
    if (!user || !user.is_active) return res.status(401).json({ error: 'Invalid credentials' });
    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) return res.status(401).json({ error: 'Invalid credentials' });
    await pool.query('UPDATE users SET last_login = NOW() WHERE id = $1', [user.id]);
    const { password: _, ...safeUser } = user;
    const token = generateToken(safeUser);
    await cache.set(`user:${user.id}`, safeUser, 300);
    res.json({ user: safeUser, token });
  } catch (err) { next(err); }
};

const logout = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (token) {
      await cache.set(`blacklist:${token}`, '1', 7 * 24 * 60 * 60);
      await cache.del(`user:${req.user.id}`);
    }
    res.json({ message: 'Logged out successfully' });
  } catch (err) { next(err); }
};

const getMe = async (req, res) => res.json({ user: req.user });

const updateProfile = async (req, res, next) => {
  try {
    const { name, avatar } = req.body;
    const result = await pool.query(
      'UPDATE users SET name = $1, avatar = $2 WHERE id = $3 RETURNING id, name, email, role, avatar',
      [name, avatar, req.user.id]
    );
    const updated = result.rows[0];
    await cache.set(`user:${req.user.id}`, updated, 300);
    res.json({ user: updated });
  } catch (err) { next(err); }
};

module.exports = DEMO_MODE
  ? { register: registerDemo, login: loginDemo, logout: logoutDemo, getMe: getMeDemo, updateProfile: updateProfileDemo }
  : { register, login, logout, getMe, updateProfile };