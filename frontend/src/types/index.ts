export interface User {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'manager' | 'agent';
  avatar?: string;
  is_active: boolean;
  last_login?: string;
  created_at: string;
}

export interface Contact {
  id: string;
  first_name: string;
  last_name: string;
  email?: string;
  phone?: string;
  company?: string;
  job_title?: string;
  address?: string;
  city?: string;
  country?: string;
  status: 'lead' | 'prospect' | 'customer' | 'churned';
  source?: string;
  tags?: string[];
  notes?: string;
  avatar?: string;
  owner_id?: string;
  owner_name?: string;
  created_at: string;
  updated_at: string;
}

export type DealStage = 'lead' | 'qualified' | 'proposal' | 'negotiation' | 'closed_won' | 'closed_lost';

export interface Deal {
  id: string;
  title: string;
  value: number;
  currency: string;
  stage: DealStage;
  probability: number;
  expected_close_date?: string;
  actual_close_date?: string;
  contact_id?: string;
  contact_name?: string;
  contact_company?: string;
  owner_id?: string;
  owner_name?: string;
  description?: string;
  tags?: string[];
  created_at: string;
  updated_at: string;
}

export interface Activity {
  id: string;
  type: 'call' | 'email' | 'meeting' | 'note' | 'task';
  title: string;
  description?: string;
  due_date?: string;
  completed_at?: string;
  is_completed: boolean;
  contact_id?: string;
  deal_id?: string;
  user_id?: string;
  user_name?: string;
  created_at: string;
}

export interface Email {
  id: string;
  subject: string;
  body: string;
  from_email: string;
  to_email: string;
  cc_emails?: string[];
  bcc_emails?: string[];
  direction: 'inbound' | 'outbound';
  status: 'draft' | 'sent' | 'failed' | 'received';
  opened_at?: string;
  contact_id?: string;
  contact_name?: string;
  deal_id?: string;
  user_id?: string;
  sent_by?: string;
  created_at: string;
}

export interface DashboardStats {
  contacts: { total: string; customers: string; new_this_month: string };
  deals: { total: string; won: string; lost: string };
  revenue: number;
  pipeline: number;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export interface PipelineBoard {
  lead: { deals: Deal[]; total: number };
  qualified: { deals: Deal[]; total: number };
  proposal: { deals: Deal[]; total: number };
  negotiation: { deals: Deal[]; total: number };
  closed_won: { deals: Deal[]; total: number };
  closed_lost: { deals: Deal[]; total: number };
}
