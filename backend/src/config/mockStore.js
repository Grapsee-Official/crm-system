const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcryptjs');

// In-memory data store
const store = {
  users: [],
  contacts: [],
  deals: [],
  activities: [],
  emails: [],
};

// Seed mock data
async function initMockData() {
  const adminPassword = await bcrypt.hash('admin123', 10);
  const agentPassword = await bcrypt.hash('agent123', 10);

  const adminId = uuidv4();
  const agentId = uuidv4();

  store.users = [
    { id: adminId, name: 'Admin User', email: 'admin@crm.com', password: adminPassword, role: 'admin', is_active: true, last_login: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
    { id: agentId, name: 'Jane Smith', email: 'jane@crm.com', password: agentPassword, role: 'agent', is_active: true, last_login: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  ];

  const contactIds = Array.from({ length: 6 }, () => uuidv4());

  store.contacts = [
    { id: contactIds[0], first_name: 'John', last_name: 'Doe', email: 'john@acmecorp.com', phone: '+1 555-0101', company: 'Acme Corp', job_title: 'CEO', status: 'customer', source: 'referral', tags: [], notes: 'Key account', owner_id: adminId, owner_name: 'Admin User', created_at: new Date(Date.now() - 86400000 * 10).toISOString(), updated_at: new Date().toISOString() },
    { id: contactIds[1], first_name: 'Sarah', last_name: 'Connor', email: 'sarah@techstart.io', phone: '+1 555-0102', company: 'TechStart', job_title: 'CTO', status: 'prospect', source: 'website', tags: [], notes: '', owner_id: agentId, owner_name: 'Jane Smith', created_at: new Date(Date.now() - 86400000 * 7).toISOString(), updated_at: new Date().toISOString() },
    { id: contactIds[2], first_name: 'Michael', last_name: 'Brown', email: 'michael@innovate.co', phone: '+1 555-0103', company: 'Innovate Co', job_title: 'VP Sales', status: 'lead', source: 'linkedin', tags: [], notes: '', owner_id: adminId, owner_name: 'Admin User', created_at: new Date(Date.now() - 86400000 * 5).toISOString(), updated_at: new Date().toISOString() },
    { id: contactIds[3], first_name: 'Emily', last_name: 'Davis', email: 'emily@globalinc.com', phone: '+1 555-0104', company: 'Global Inc', job_title: 'Director', status: 'prospect', source: 'cold outreach', tags: [], notes: '', owner_id: agentId, owner_name: 'Jane Smith', created_at: new Date(Date.now() - 86400000 * 3).toISOString(), updated_at: new Date().toISOString() },
    { id: contactIds[4], first_name: 'Robert', last_name: 'Wilson', email: 'robert@ventures.com', phone: '+1 555-0105', company: 'Ventures LLC', job_title: 'Founder', status: 'customer', source: 'conference', tags: [], notes: 'Upsell opportunity', owner_id: adminId, owner_name: 'Admin User', created_at: new Date(Date.now() - 86400000 * 2).toISOString(), updated_at: new Date().toISOString() },
    { id: contactIds[5], first_name: 'Lisa', last_name: 'Anderson', email: 'lisa@startup.dev', phone: '+1 555-0106', company: 'Startup Dev', job_title: 'CEO', status: 'lead', source: 'website', tags: [], notes: '', owner_id: agentId, owner_name: 'Jane Smith', created_at: new Date(Date.now() - 86400000 * 1).toISOString(), updated_at: new Date().toISOString() },
  ];

  store.deals = [
    { id: uuidv4(), title: 'Enterprise License Deal', value: 85000, currency: 'USD', stage: 'negotiation', probability: 75, expected_close_date: new Date(Date.now() + 86400000 * 14).toISOString(), contact_id: contactIds[0], contact_name: 'John Doe', contact_company: 'Acme Corp', owner_id: adminId, owner_name: 'Admin User', description: 'Annual enterprise license', tags: [], created_at: new Date(Date.now() - 86400000 * 8).toISOString(), updated_at: new Date().toISOString() },
    { id: uuidv4(), title: 'SaaS Subscription Q4', value: 24000, currency: 'USD', stage: 'proposal', probability: 60, expected_close_date: new Date(Date.now() + 86400000 * 21).toISOString(), contact_id: contactIds[1], contact_name: 'Sarah Connor', contact_company: 'TechStart', owner_id: agentId, owner_name: 'Jane Smith', description: '', tags: [], created_at: new Date(Date.now() - 86400000 * 6).toISOString(), updated_at: new Date().toISOString() },
    { id: uuidv4(), title: 'Platform Integration', value: 45000, currency: 'USD', stage: 'qualified', probability: 40, expected_close_date: new Date(Date.now() + 86400000 * 30).toISOString(), contact_id: contactIds[2], contact_name: 'Michael Brown', contact_company: 'Innovate Co', owner_id: adminId, owner_name: 'Admin User', description: '', tags: [], created_at: new Date(Date.now() - 86400000 * 4).toISOString(), updated_at: new Date().toISOString() },
    { id: uuidv4(), title: 'Annual Support Contract', value: 18000, currency: 'USD', stage: 'closed_won', probability: 100, expected_close_date: new Date(Date.now() - 86400000 * 2).toISOString(), actual_close_date: new Date(Date.now() - 86400000 * 2).toISOString(), contact_id: contactIds[4], contact_name: 'Robert Wilson', contact_company: 'Ventures LLC', owner_id: agentId, owner_name: 'Jane Smith', description: '', tags: [], created_at: new Date(Date.now() - 86400000 * 20).toISOString(), updated_at: new Date().toISOString() },
    { id: uuidv4(), title: 'Consulting Package', value: 32000, currency: 'USD', stage: 'lead', probability: 20, expected_close_date: new Date(Date.now() + 86400000 * 45).toISOString(), contact_id: contactIds[5], contact_name: 'Lisa Anderson', contact_company: 'Startup Dev', owner_id: adminId, owner_name: 'Admin User', description: '', tags: [], created_at: new Date(Date.now() - 86400000 * 1).toISOString(), updated_at: new Date().toISOString() },
    { id: uuidv4(), title: 'Product Expansion', value: 95000, currency: 'USD', stage: 'proposal', probability: 55, expected_close_date: new Date(Date.now() + 86400000 * 10).toISOString(), contact_id: contactIds[3], contact_name: 'Emily Davis', contact_company: 'Global Inc', owner_id: agentId, owner_name: 'Jane Smith', description: '', tags: [], created_at: new Date(Date.now() - 86400000 * 3).toISOString(), updated_at: new Date().toISOString() },
  ];

  store.emails = [
    { id: uuidv4(), subject: 'Introduction from CRM System', body: '<p>Hi John,</p><p>Just wanted to introduce myself...</p>', from_email: 'admin@crm.com', to_email: 'john@acmecorp.com', direction: 'outbound', status: 'sent', contact_id: contactIds[0], contact_name: 'John Doe', user_id: adminId, sent_by: 'Admin User', created_at: new Date(Date.now() - 86400000 * 3).toISOString() },
    { id: uuidv4(), subject: 'Follow up on our proposal', body: '<p>Hi Sarah,</p><p>Following up on the proposal we sent last week...</p>', from_email: 'jane@crm.com', to_email: 'sarah@techstart.io', direction: 'outbound', status: 'sent', contact_id: contactIds[1], contact_name: 'Sarah Connor', user_id: agentId, sent_by: 'Jane Smith', created_at: new Date(Date.now() - 86400000 * 1).toISOString() },
  ];
}

// Helper: paginate
function paginate(arr, page, limit) {
  const start = (page - 1) * limit;
  return arr.slice(start, start + limit);
}

initMockData();

module.exports = { store, paginate };