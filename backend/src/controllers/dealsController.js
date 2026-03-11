const { v4: uuidv4 } = require('uuid');

const DEMO_MODE = process.env.DEMO_MODE === 'true';

let pool, cache;
if (!DEMO_MODE) {
  pool = require('../config/database');
  cache = require('../config/redis').cache;
}

const { store, paginate } = DEMO_MODE ? require('../config/mockStore') : { store: null, paginate: null };

const STAGES = ['lead', 'qualified', 'proposal', 'negotiation', 'closed_won', 'closed_lost'];

// ─── DEMO MODE ────────────────────────────────────────────────────────────────

const getDealsDemo = (req, res) => {
  const { page = 1, limit = 20, stage = '', search = '' } = req.query;
  let results = [...store.deals];
  if (stage) results = results.filter(d => d.stage === stage);
  if (search) {
    const q = search.toLowerCase();
    results = results.filter(d => d.title.toLowerCase().includes(q) || (d.contact_company || '').toLowerCase().includes(q));
  }
  results.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  const total = results.length;
  const deals = paginate(results, parseInt(page), parseInt(limit));
  res.json({ deals, pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) } });
};

const getPipelineBoardDemo = (req, res) => {
  const board = {};
  for (const stage of STAGES) {
    const deals = store.deals.filter(d => d.stage === stage);
    board[stage] = { deals, total: deals.reduce((sum, d) => sum + parseFloat(d.value || 0), 0) };
  }
  res.json(board);
};

const createDealDemo = (req, res) => {
  const { title, value, stage, probability, expected_close_date, contact_id, description, tags } = req.body;
  const contact = store.contacts.find(c => c.id === contact_id);
  const owner = store.users.find(u => u.id === req.user.id);
  const deal = {
    id: uuidv4(), title, value: parseFloat(value) || 0, currency: 'USD',
    stage: stage || 'lead', probability: parseInt(probability) || 20,
    expected_close_date, actual_close_date: null,
    contact_id, contact_name: contact ? `${contact.first_name} ${contact.last_name}` : null,
    contact_company: contact?.company || null,
    owner_id: req.user.id, owner_name: owner?.name || '',
    description, tags: tags || [],
    created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
  };
  store.deals.push(deal);
  res.status(201).json(deal);
};

const updateDealDemo = (req, res) => {
  const idx = store.deals.findIndex(d => d.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Deal not found' });
  const updated = { ...store.deals[idx], ...req.body, updated_at: new Date().toISOString() };
  if (req.body.stage === 'closed_won' || req.body.stage === 'closed_lost') {
    updated.actual_close_date = new Date().toISOString();
  }
  if (req.body.contact_id) {
    const contact = store.contacts.find(c => c.id === req.body.contact_id);
    if (contact) {
      updated.contact_name = `${contact.first_name} ${contact.last_name}`;
      updated.contact_company = contact.company;
    }
  }
  store.deals[idx] = updated;
  res.json(updated);
};

const deleteDealDemo = (req, res) => {
  const idx = store.deals.findIndex(d => d.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Deal not found' });
  store.deals.splice(idx, 1);
  res.json({ message: 'Deal deleted' });
};

const getDashboardStatsDemo = (req, res) => {
  const totalContacts = store.contacts.length;
  const customers = store.contacts.filter(c => c.status === 'customer').length;
  const thirtyDaysAgo = new Date(Date.now() - 86400000 * 30);
  const newThisMonth = store.contacts.filter(c => new Date(c.created_at) > thirtyDaysAgo).length;
  const totalDeals = store.deals.length;
  const wonDeals = store.deals.filter(d => d.stage === 'closed_won');
  const lostDeals = store.deals.filter(d => d.stage === 'closed_lost');
  const revenue = wonDeals.reduce((sum, d) => sum + parseFloat(d.value || 0), 0);
  const pipeline = store.deals
    .filter(d => !['closed_won', 'closed_lost'].includes(d.stage))
    .reduce((sum, d) => sum + parseFloat(d.value || 0) * (d.probability / 100), 0);
  res.json({
    contacts: { total: String(totalContacts), customers: String(customers), new_this_month: String(newThisMonth) },
    deals: { total: String(totalDeals), won: String(wonDeals.length), lost: String(lostDeals.length) },
    revenue,
    pipeline,
  });
};

// ─── REAL MODE ────────────────────────────────────────────────────────────────

const CACHE_TTL = 120;

const getDeals = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, stage, owner_id, search } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    const cacheKey = `deals:${JSON.stringify(req.query)}`;
    const cached = await cache.get(cacheKey);
    if (cached) return res.json(cached);
    let query = `SELECT d.*, c.first_name || ' ' || c.last_name as contact_name, c.company as contact_company, u.name as owner_name, COUNT(*) OVER() as total_count FROM deals d LEFT JOIN contacts c ON d.contact_id = c.id LEFT JOIN users u ON d.owner_id = u.id WHERE 1=1`;
    const params = []; let p = 0;
    if (stage) { p++; query += ` AND d.stage = $${p}`; params.push(stage); }
    if (owner_id) { p++; query += ` AND d.owner_id = $${p}`; params.push(owner_id); }
    if (search) { p++; query += ` AND (d.title ILIKE $${p} OR c.company ILIKE $${p})`; params.push(`%${search}%`); }
    query += ` ORDER BY d.created_at DESC LIMIT $${p + 1} OFFSET $${p + 2}`;
    params.push(parseInt(limit), offset);
    const result = await pool.query(query, params);
    const total = parseInt(result.rows[0]?.total_count || 0);
    const response = { deals: result.rows, pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) } };
    await cache.set(cacheKey, response, CACHE_TTL);
    res.json(response);
  } catch (err) { next(err); }
};

const getPipelineBoard = async (req, res, next) => {
  try {
    const cacheKey = 'pipeline:board';
    const cached = await cache.get(cacheKey);
    if (cached) return res.json(cached);
    const result = await pool.query(`SELECT d.*, c.first_name || ' ' || c.last_name as contact_name, c.company as contact_company, u.name as owner_name FROM deals d LEFT JOIN contacts c ON d.contact_id = c.id LEFT JOIN users u ON d.owner_id = u.id ORDER BY d.value DESC`);
    const board = STAGES.reduce((acc, stage) => {
      acc[stage] = { deals: result.rows.filter(d => d.stage === stage), total: result.rows.filter(d => d.stage === stage).reduce((sum, d) => sum + parseFloat(d.value || 0), 0) };
      return acc;
    }, {});
    await cache.set(cacheKey, board, CACHE_TTL);
    res.json(board);
  } catch (err) { next(err); }
};

const createDeal = async (req, res, next) => {
  try {
    const { title, value, stage, probability, expected_close_date, contact_id, description, tags } = req.body;
    const result = await pool.query(
      `INSERT INTO deals (title, value, stage, probability, expected_close_date, contact_id, owner_id, description, tags) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [title, value || 0, stage || 'lead', probability || 20, expected_close_date, contact_id, req.user.id, description, tags]
    );
    await cache.delPattern('deals:*'); await cache.del('pipeline:board');
    res.status(201).json(result.rows[0]);
  } catch (err) { next(err); }
};

const updateDeal = async (req, res, next) => {
  try {
    const { id } = req.params;
    const fields = ['title', 'value', 'stage', 'probability', 'expected_close_date', 'actual_close_date', 'contact_id', 'description', 'tags'];
    const updates = []; const values = []; let p = 0;
    for (const field of fields) {
      if (req.body[field] !== undefined) { p++; updates.push(`${field} = $${p}`); values.push(req.body[field]); }
    }
    if (req.body.stage === 'closed_won' || req.body.stage === 'closed_lost') { p++; updates.push(`actual_close_date = $${p}`); values.push(new Date()); }
    if (!updates.length) return res.status(400).json({ error: 'No fields to update' });
    values.push(id);
    const result = await pool.query(`UPDATE deals SET ${updates.join(', ')} WHERE id = $${p + 1} RETURNING *`, values);
    if (!result.rows[0]) return res.status(404).json({ error: 'Deal not found' });
    await cache.delPattern('deals:*'); await cache.del('pipeline:board');
    res.json(result.rows[0]);
  } catch (err) { next(err); }
};

const deleteDeal = async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await pool.query('DELETE FROM deals WHERE id = $1 RETURNING id', [id]);
    if (!result.rows[0]) return res.status(404).json({ error: 'Deal not found' });
    await cache.delPattern('deals:*'); await cache.del('pipeline:board');
    res.json({ message: 'Deal deleted' });
  } catch (err) { next(err); }
};

const getDashboardStats = async (req, res, next) => {
  try {
    const cacheKey = 'dashboard:stats';
    const cached = await cache.get(cacheKey);
    if (cached) return res.json(cached);
    const [contacts, deals, revenue, pipeline] = await Promise.all([
      pool.query(`SELECT COUNT(*) as total, COUNT(CASE WHEN status = 'customer' THEN 1 END) as customers, COUNT(CASE WHEN created_at > NOW() - INTERVAL '30 days' THEN 1 END) as new_this_month FROM contacts`),
      pool.query(`SELECT COUNT(*) as total, COUNT(CASE WHEN stage = 'closed_won' THEN 1 END) as won, COUNT(CASE WHEN stage = 'closed_lost' THEN 1 END) as lost FROM deals`),
      pool.query(`SELECT COALESCE(SUM(value), 0) as total FROM deals WHERE stage = 'closed_won'`),
      pool.query(`SELECT COALESCE(SUM(value * probability / 100), 0) as weighted FROM deals WHERE stage NOT IN ('closed_won', 'closed_lost')`),
    ]);
    const stats = { contacts: contacts.rows[0], deals: deals.rows[0], revenue: parseFloat(revenue.rows[0].total), pipeline: parseFloat(pipeline.rows[0].weighted) };
    await cache.set(cacheKey, stats, 60);
    res.json(stats);
  } catch (err) { next(err); }
};

module.exports = DEMO_MODE
  ? { getDeals: getDealsDemo, getPipelineBoard: getPipelineBoardDemo, createDeal: createDealDemo, updateDeal: updateDealDemo, deleteDeal: deleteDealDemo, getDashboardStats: getDashboardStatsDemo }
  : { getDeals, getPipelineBoard, createDeal, updateDeal, deleteDeal, getDashboardStats };
