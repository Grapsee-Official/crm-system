const { v4: uuidv4 } = require('uuid');

const DEMO_MODE = process.env.DEMO_MODE === 'true';

let pool, nodemailer;
if (!DEMO_MODE) {
  pool = require('../config/database');
  nodemailer = require('nodemailer');
}

const { store, paginate } = DEMO_MODE ? require('../config/mockStore') : { store: null, paginate: null };

// ─── DEMO MODE ────────────────────────────────────────────────────────────────

const getEmailsDemo = (req, res) => {
  const { contact_id, deal_id, page = 1, limit = 20 } = req.query;
  let results = [...store.emails];
  if (contact_id) results = results.filter(e => e.contact_id === contact_id);
  if (deal_id) results = results.filter(e => e.deal_id === deal_id);
  results.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  res.json({ emails: paginate(results, parseInt(page), parseInt(limit)) });
};

const sendEmailDemo = (req, res) => {
  const { to_email, subject, body, contact_id, deal_id } = req.body;
  const contact = store.contacts.find(c => c.id === contact_id);
  const user = store.users.find(u => u.id === req.user.id);
  const email = {
    id: uuidv4(), subject, body,
    from_email: user?.email || req.user.email,
    to_email, direction: 'outbound', status: 'sent',
    contact_id, contact_name: contact ? `${contact.first_name} ${contact.last_name}` : null,
    deal_id, user_id: req.user.id, sent_by: user?.name || '',
    created_at: new Date().toISOString(),
  };
  store.emails.push(email);
  res.status(201).json(email);
};

const saveDraftDemo = (req, res) => {
  const { to_email, subject, body, contact_id, deal_id } = req.body;
  const email = {
    id: uuidv4(), subject, body,
    from_email: req.user.email, to_email,
    direction: 'outbound', status: 'draft',
    contact_id, deal_id, user_id: req.user.id,
    created_at: new Date().toISOString(),
  };
  store.emails.push(email);
  res.status(201).json(email);
};

// ─── REAL MODE ────────────────────────────────────────────────────────────────

const getEmails = async (req, res, next) => {
  try {
    const { contact_id, deal_id, page = 1, limit = 20 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    let query = `SELECT e.*, c.first_name || ' ' || c.last_name as contact_name, u.name as sent_by FROM emails e LEFT JOIN contacts c ON e.contact_id = c.id LEFT JOIN users u ON e.user_id = u.id WHERE 1=1`;
    const params = []; let p = 0;
    if (contact_id) { p++; query += ` AND e.contact_id = $${p}`; params.push(contact_id); }
    if (deal_id) { p++; query += ` AND e.deal_id = $${p}`; params.push(deal_id); }
    query += ` ORDER BY e.created_at DESC LIMIT $${p + 1} OFFSET $${p + 2}`;
    params.push(parseInt(limit), offset);
    const result = await pool.query(query, params);
    res.json({ emails: result.rows });
  } catch (err) { next(err); }
};

const sendEmail = async (req, res, next) => {
  try {
    const { to_email, subject, body, contact_id, deal_id, cc_emails, bcc_emails } = req.body;
    const saved = await pool.query(
      `INSERT INTO emails (subject, body, from_email, to_email, cc_emails, bcc_emails, direction, status, contact_id, deal_id, user_id) VALUES ($1,$2,$3,$4,$5,$6,'outbound','sent',$7,$8,$9) RETURNING *`,
      [subject, body, process.env.SMTP_FROM || req.user.email, to_email, cc_emails, bcc_emails, contact_id, deal_id, req.user.id]
    );
    try {
      if (process.env.SMTP_USER && process.env.SMTP_PASS) {
        const transporter = nodemailer.createTransport({ host: process.env.SMTP_HOST, port: parseInt(process.env.SMTP_PORT || '587'), secure: false, auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } });
        await transporter.sendMail({ from: process.env.SMTP_FROM || req.user.email, to: to_email, subject, html: body });
      }
    } catch (emailErr) {
      await pool.query('UPDATE emails SET status = $1 WHERE id = $2', ['failed', saved.rows[0].id]);
    }
    res.status(201).json(saved.rows[0]);
  } catch (err) { next(err); }
};

const saveDraft = async (req, res, next) => {
  try {
    const { to_email, subject, body, contact_id, deal_id } = req.body;
    const result = await pool.query(
      `INSERT INTO emails (subject, body, from_email, to_email, direction, status, contact_id, deal_id, user_id) VALUES ($1,$2,$3,$4,'outbound','draft',$5,$6,$7) RETURNING *`,
      [subject, body, req.user.email, to_email, contact_id, deal_id, req.user.id]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) { next(err); }
};

const getEmailTemplates = (req, res) => {
  res.json({ templates: [
    { id: 1, name: 'Introduction', subject: 'Introduction from {{company}}', body: '<p>Hi {{name}},</p><p>I wanted to reach out and introduce myself...</p>' },
    { id: 2, name: 'Follow Up', subject: 'Following up on our conversation', body: '<p>Hi {{name}},</p><p>I just wanted to follow up on our previous conversation...</p>' },
    { id: 3, name: 'Proposal', subject: 'Proposal for {{company}}', body: '<p>Hi {{name}},</p><p>Please find attached our proposal for your review...</p>' },
    { id: 4, name: 'Thank You', subject: 'Thank you for your time', body: '<p>Hi {{name}},</p><p>Thank you for taking the time to meet with me today...</p>' },
  ]});
};

module.exports = DEMO_MODE
  ? { getEmails: getEmailsDemo, sendEmail: sendEmailDemo, saveDraft: saveDraftDemo, getEmailTemplates }
  : { getEmails, sendEmail, saveDraft, getEmailTemplates };
