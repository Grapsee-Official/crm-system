import { clsx, type ClassValue } from 'clsx';

export const cn = (...inputs: ClassValue[]) => clsx(inputs);

export const formatCurrency = (value: number, currency = 'USD') => {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: 0 }).format(value);
};

export const formatDate = (dateStr: string) => {
  if (!dateStr) return '—';
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(dateStr));
};

export const formatRelativeTime = (dateStr: string) => {
  const date = new Date(dateStr);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (days > 7) return formatDate(dateStr);
  if (days > 0) return `${days}d ago`;
  if (hours > 0) return `${hours}h ago`;
  if (minutes > 0) return `${minutes}m ago`;
  return 'Just now';
};

export const getInitials = (name: string) => {
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
};

export const DEAL_STAGES = {
  lead: { label: 'Lead', color: 'bg-gray-100 text-gray-700' },
  qualified: { label: 'Qualified', color: 'bg-blue-100 text-blue-700' },
  proposal: { label: 'Proposal', color: 'bg-yellow-100 text-yellow-700' },
  negotiation: { label: 'Negotiation', color: 'bg-orange-100 text-orange-700' },
  closed_won: { label: 'Closed Won', color: 'bg-green-100 text-green-700' },
  closed_lost: { label: 'Closed Lost', color: 'bg-red-100 text-red-700' },
} as const;

export const CONTACT_STATUSES = {
  lead: { label: 'Lead', color: 'badge-lead' },
  prospect: { label: 'Prospect', color: 'badge-prospect' },
  customer: { label: 'Customer', color: 'badge-customer' },
  churned: { label: 'Churned', color: 'badge-churned' },
} as const;
