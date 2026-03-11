require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const pool = require('../config/database');
const bcrypt = require('bcryptjs');

async function seed() {
  const client = await pool.connect();
  try {
    console.log('🌱 Seeding database...');
    await client.query('BEGIN');

    // Create admin user
    const hashedPassword = await bcrypt.hash('admin123', 12);
    const adminResult = await client.query(
      `INSERT INTO users (name, email, password, role) VALUES ($1, $2, $3, $4)
       ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name RETURNING id`,
      ['Admin User', 'admin@crm.com', hashedPassword, 'admin']
    );
    const adminId = adminResult.rows[0].id;

    // Create agent user
    const agentPassword = await bcrypt.hash('agent123', 12);
    const agentResult = await client.query(
      `INSERT INTO users (name, email, password, role) VALUES ($1, $2, $3, $4)
       ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name RETURNING id`,
      ['Jane Smith', 'jane@crm.com', agentPassword, 'agent']
    );
    const agentId = agentResult.rows[0].id;

    // Create sample contacts
    const contacts = [
      ['John', 'Doe', 'john@acmecorp.com', '+1 555-0101', 'Acme Corp', 'CEO', 'customer', adminId],
      ['Sarah', 'Connor', 'sarah@techstart.io', '+1 555-0102', 'TechStart', 'CTO', 'prospect', agentId],
      ['Michael', 'Brown', 'michael@innovate.co', '+1 555-0103', 'Innovate Co', 'VP Sales', 'lead', adminId],
      ['Emily', 'Davis', 'emily@globalinc.com', '+1 555-0104', 'Global Inc', 'Director', 'prospect', agentId],
      ['Robert', 'Wilson', 'robert@ventures.com', '+1 555-0105', 'Ventures LLC', 'Founder', 'customer', adminId],
      ['Lisa', 'Anderson', 'lisa@startup.dev', '+1 555-0106', 'Startup Dev', 'CEO', 'lead', agentId],
    ];

    const contactIds = [];
    for (const [firstName, lastName, email, phone, company, jobTitle, status, ownerId] of contacts) {
      const result = await client.query(
        `INSERT INTO contacts (first_name, last_name, email, phone, company, job_title, status, owner_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8) ON CONFLICT (email) DO UPDATE SET company = EXCLUDED.company RETURNING id`,
        [firstName, lastName, email, phone, company, jobTitle, status, ownerId]
      );
      contactIds.push(result.rows[0].id);
    }

    // Create sample deals
    const deals = [
      ['Enterprise License Deal', 85000, 'negotiation', 75, contactIds[0], adminId],
      ['SaaS Subscription Q4', 24000, 'proposal', 60, contactIds[1], agentId],
      ['Platform Integration', 45000, 'qualified', 40, contactIds[2], adminId],
      ['Annual Support Contract', 18000, 'closed_won', 100, contactIds[4], agentId],
      ['Consulting Package', 32000, 'lead', 20, contactIds[5], adminId],
      ['Product Expansion', 95000, 'proposal', 55, contactIds[3], agentId],
    ];

    for (const [title, value, stage, probability, contactId, ownerId] of deals) {
      await client.query(
        `INSERT INTO deals (title, value, stage, probability, contact_id, owner_id)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [title, value, stage, probability, contactId, ownerId]
      );
    }

    // Create sample activities
    await client.query(
      `INSERT INTO activities (type, title, description, contact_id, user_id, is_completed)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      ['call', 'Follow-up call with John', 'Discuss contract renewal options', contactIds[0], adminId, true]
    );
    await client.query(
      `INSERT INTO activities (type, title, description, contact_id, user_id, due_date)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      ['meeting', 'Product demo for Sarah', 'Show new features dashboard', contactIds[1], agentId, new Date(Date.now() + 86400000)]
    );

    await client.query('COMMIT');
    console.log('✅ Database seeded successfully');
    console.log('📧 Admin login: admin@crm.com / admin123');
    console.log('📧 Agent login: jane@crm.com / agent123');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Seeding failed:', err);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

seed().catch(process.exit.bind(process, 1));
