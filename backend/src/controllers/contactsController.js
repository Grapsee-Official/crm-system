const { v4: uuidv4 } = require('uuid');

const DEMO_MODE = process.env.DEMO_MODE === 'true';

let pool, cache;
if (!DEMO_MODE) {
  pool = require('../config/database');
  cache = require('../config/redis').cache;
}

const { store, paginate } = DEMO_MODE ? require('../config/mockStore') : { store: null, paginate: null };

// ─── DEMO MODE ────────────────────────────────────────────────────────────────

const getContactsDemo = (req, res) => {
  const { page = 1, limit = 15, search = '', status = '' } = req.query;
  let results = [...store.contacts];
  if (search) {
    const q = search.toLowerCase();
    results = results.filter(c =>
      c.first_name.toLowerCase().includes(q) ||
      c.last_name.toLowerCase().includes(q) ||
      (c.email || '').toLowerCase().includes(q) ||
      (c.company || '').toLowerCase().includes(q)
    );
  }
  if (status) results = results.filter(c => c.status === status);
  results.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  const total = results.length;
  const contacts = paginate(results, parseInt(page), parseInt(limit));
  res.json({ contacts, pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) } });
};

const getContactDemo = (req, res) => {
  const contact = store.contacts.find(c => c.id === req.params.id);
  if (!contact) return res.status(404).json({ error: 'Contact not found' });
  const activities = store.activities.filter(a => a.contact_id === req.params.id);
  const deals = store.deals.filter(d => d.contact_id === req.params.id);
  res.json({ ...contact, activities, deals });
};

const createContactDemo = (req, res) => {
  const { first_name, last_name, email, phone, company, job_title, address, city, country, status, source, tags, notes } = req.body;
  // Check duplicate email
  if (email && store.contacts.find(c => c.email === email)) {
    return res.status(409).json({ error: 'email already exists' });
  }
  const owner = store.users.find(u => u.id === req.user.id);
  const contact = {
    id: uuidv4(), first_name, last_name, email, phone, company, job_title,
    address, city, country, status: status || 'lead', source, tags: tags || [], notes,
    owner_id: req.user.id, owner_name: owner?.name || '',
    created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
  };
  store.contacts.push(contact);
  res.status(201).json(contact);
};

const updateContactDemo = (req, res) => {
  const idx = store.contacts.findIndex(c => c.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Contact not found' });
  store.contacts[idx] = { ...store.contacts[idx], ...req.body, updated_at: new Date().toISOString() };
  res.json(store.contacts[idx]);
};

const deleteContactDemo = (req, res) => {
  const idx = store.contacts.findIndex(c => c.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Contact not found' });
  store.contacts.splice(idx, 1);
  res.json({ message: 'Contact deleted' });
};

// ─── REAL MODE ────────────────────────────────────────────────────────────────

const CACHE_TTL = 120;

const getContacts = async (req, res, next) => {
  try {
    const { page = 1, limit = 15, search, status, owner_id } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    const cacheKey = `contacts:${JSON.stringify(req.query)}:${req.user.id}`;
    const cached = await cache.get(cacheKey);
    if (cached) return res.json(cached);
    let query = `SELECT c.*, u.name as owner_name, COUNT(*) OVER() as total_count FROM contacts c LEFT JOIN users u ON c.owner_id = u.id WHERE 1=1`;
    const params = [];
    let p = 0;
    if (search) { p++; query += ` AND (c.first_name ILIKE $${p} OR c.last_name ILIKE $${p} OR c.email ILIKE $${p} OR c.company ILIKE $${p})`; params.push(`%${search}%`); }
    if (status) { p++; query += ` AND c.status = $${p}`; params.push(status); }
    if (owner_id) { p++; query += ` AND c.owner_id = $${p}`; params.push(owner_id); }
    query += ` ORDER BY c.created_at DESC LIMIT $${p + 1} OFFSET $${p + 2}`;
    params.push(parseInt(limit), offset);
    const result = await pool.query(query, params);
    const totalCount = result.rows[0]?.total_count || 0;
    const response = { contacts: result.rows, pagination: { page: parseInt(page), limit: parseInt(limit), total: parseInt(totalCount), pages: Math.ceil(totalCount / parseInt(limit)) } };
    await cache.set(cacheKey, response, CACHE_TTL);
    res.json(response);
  } catch (err) { next(err); }
};

const getContact = async (req, res, next) => {
  try {
    const { id } = req.params;
    const cacheKey = `contact:${id}`;
    const cached = await cache.get(cacheKey);
    if (cached) return res.json(cached);
    const result = await pool.query(`SELECT c.*, u.name as owner_name FROM contacts c LEFT JOIN users u ON c.owner_id = u.id WHERE c.id = $1`, [id]);
    if (!result.rows[0]) return res.status(404).json({ error: 'Contact not found' });
    const activities = await pool.query(`SELECT a.*, u.name as user_name FROM activities a LEFT JOIN users u ON a.user_id = u.id WHERE a.contact_id = $1 ORDER BY a.created_at DESC LIMIT 10`, [id]);
    const deals = await pool.query('SELECT * FROM deals WHERE contact_id = $1 ORDER BY created_at DESC', [id]);
    const data = { ...result.rows[0], activities: activities.rows, deals: deals.rows };
    await cache.set(cacheKey, data, CACHE_TTL);
    res.json(data);
  } catch (err) { next(err); }
};

const createContact = async (req, res, next) => {
  try {
    const { first_name, last_name, email, phone, company, job_title, address, city, country, status, source, tags, notes } = req.body;
    const result = await pool.query(
      `INSERT INTO contacts (first_name, last_name, email, phone, company, job_title, address, city, country, status, source, tags, notes, owner_id) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) RETURNING *`,
      [first_name, last_name, email, phone, company, job_title, address, city, country, status || 'lead', source, tags, notes, req.user.id]
    );
    await cache.delPattern('contacts:*');
    res.status(201).json(result.rows[0]);
  } catch (err) { next(err); }
};

const updateContact = async (req, res, next) => {
  try {
    const { id } = req.params;
    const fields = ['first_name', 'last_name', 'email', 'phone', 'company', 'job_title', 'address', 'city', 'country', 'status', 'source', 'tags', 'notes'];
    const updates = []; const values = []; let p = 0;
    for (const field of fields) {
      if (req.body[field] !== undefined) { p++; updates.push(`${field} = $${p}`); values.push(req.body[field]); }
    }
    if (!updates.length) return res.status(400).json({ error: 'No fields to update' });
    values.push(id);
    const result = await pool.query(`UPDATE contacts SET ${updates.join(', ')} WHERE id = $${p + 1} RETURNING *`, values);
    if (!result.rows[0]) return res.status(404).json({ error: 'Contact not found' });
    await cache.del(`contact:${id}`);
    await cache.delPattern('contacts:*');
    res.json(result.rows[0]);
  } catch (err) { next(err); }
};

const deleteContact = async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await pool.query('DELETE FROM contacts WHERE id = $1 RETURNING id', [id]);
    if (!result.rows[0]) return res.status(404).json({ error: 'Contact not found' });
    await cache.del(`contact:${id}`);
    await cache.delPattern('contacts:*');
    res.json({ message: 'Contact deleted' });
  } catch (err) { next(err); }
};

module.exports = DEMO_MODE
  ? { getContacts: getContactsDemo, getContact: getContactDemo, createContact: createContactDemo, updateContact: updateContactDemo, deleteContact: deleteContactDemo }
  : { getContacts, getContact, createContact, updateContact, deleteContact };
