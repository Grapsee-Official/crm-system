import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-hot-toast';
import { Plus, Send, Mail, Clock, CheckCircle, AlertCircle, X } from 'lucide-react';
import { emailsApi, contactsApi } from '@/utils/api';
import { formatRelativeTime } from '@/utils/helpers';
import type { Email } from '@/types';

const statusIcon = (status: string) => {
  if (status === 'sent') return <CheckCircle className="w-3.5 h-3.5 text-green-500" />;
  if (status === 'draft') return <Clock className="w-3.5 h-3.5 text-gray-400" />;
  if (status === 'failed') return <AlertCircle className="w-3.5 h-3.5 text-red-500" />;
  return <Mail className="w-3.5 h-3.5 text-blue-500" />;
};

interface ComposeForm {
  to_email: string;
  subject: string;
  body: string;
  contact_id: string;
}

export default function EmailPage() {
  const qc = useQueryClient();
  const [composeOpen, setComposeOpen] = useState(false);
  const [form, setForm] = useState<ComposeForm>({ to_email: '', subject: '', body: '', contact_id: '' });
  const [selectedTemplate, setSelectedTemplate] = useState('');

  const { data: emailsData, isLoading } = useQuery({
    queryKey: ['emails'],
    queryFn: emailsApi.getAll,
    select: d => d.data.emails as Email[],
  });

  const { data: contactsData } = useQuery({
    queryKey: ['contacts-select'],
    queryFn: () => contactsApi.getAll({ limit: 100 }),
    select: d => d.data.contacts,
    enabled: composeOpen,
  });

  const { data: templatesData } = useQuery({
    queryKey: ['email-templates'],
    queryFn: emailsApi.getTemplates,
    select: d => d.data.templates,
    enabled: composeOpen,
  });

  const sendMutation = useMutation({
    mutationFn: (data: ComposeForm) => emailsApi.send(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['emails'] });
      toast.success('Email sent successfully');
      setComposeOpen(false);
      setForm({ to_email: '', subject: '', body: '', contact_id: '' });
    },
    onError: () => toast.error('Failed to send email'),
  });

  const handleTemplateChange = (templateId: string) => {
    setSelectedTemplate(templateId);
    const template = templatesData?.find((t: { id: number }) => String(t.id) === templateId);
    if (template) {
      setForm(f => ({ ...f, subject: template.subject, body: template.body }));
    }
  };

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Email</h1>
          <p className="text-sm text-gray-500 mt-0.5">{emailsData?.length || 0} emails in history</p>
        </div>
        <button className="btn-primary" onClick={() => setComposeOpen(true)}>
          <Plus className="w-4 h-4" /> Compose
        </button>
      </div>

      {/* Email list */}
      <div className="card overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-gray-400">Loading emails...</div>
        ) : !emailsData?.length ? (
          <div className="p-12 text-center text-gray-400">
            <Mail className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <div className="font-medium">No emails yet</div>
            <div className="text-sm mt-1">Compose your first email to a contact</div>
          </div>
        ) : (
          <div className="divide-y divide-gray-50">
            {emailsData.map((email: Email) => (
              <div key={email.id} className="flex items-start gap-3 px-5 py-4 hover:bg-gray-50/50 transition-colors">
                <div className="mt-0.5 flex-shrink-0">{statusIcon(email.status)}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-medium text-sm text-gray-900 truncate">{email.subject}</div>
                    <span className="text-xs text-gray-400 flex-shrink-0">{formatRelativeTime(email.created_at)}</span>
                  </div>
                  <div className="text-xs text-gray-500 mt-0.5">
                    {email.direction === 'outbound' ? `To: ${email.to_email}` : `From: ${email.from_email}`}
                    {email.contact_name && ` · ${email.contact_name}`}
                  </div>
                  <div
                    className="text-xs text-gray-400 mt-1 line-clamp-1"
                    dangerouslySetInnerHTML={{ __html: email.body.replace(/<[^>]*>/g, ' ').slice(0, 100) }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Compose modal */}
      {composeOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="fixed inset-0 bg-black/40" onClick={() => setComposeOpen(false)} />
          <div className="relative bg-white rounded-t-xl sm:rounded-xl shadow-xl w-full max-w-xl animate-slide-in">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <h2 className="font-semibold text-gray-900">New Email</h2>
              <button onClick={() => setComposeOpen(false)} className="p-1.5 hover:bg-gray-100 rounded-lg">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3">
              {/* Template picker */}
              {templatesData && (
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1.5">Template</label>
                  <select className="input text-sm" value={selectedTemplate} onChange={e => handleTemplateChange(e.target.value)}>
                    <option value="">Select a template...</option>
                    {templatesData.map((t: { id: number; name: string }) => (
                      <option key={t.id} value={String(t.id)}>{t.name}</option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1.5">Contact</label>
                <select className="input text-sm" value={form.contact_id} onChange={e => {
                  const contact = contactsData?.find((c: { id: string; email?: string }) => c.id === e.target.value);
                  setForm({ ...form, contact_id: e.target.value, to_email: contact?.email || form.to_email });
                }}>
                  <option value="">Select a contact</option>
                  {contactsData?.map((c: { id: string; first_name: string; last_name: string; email?: string }) => (
                    <option key={c.id} value={c.id}>{c.first_name} {c.last_name} {c.email ? `<${c.email}>` : ''}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1.5">To *</label>
                <input type="email" required className="input text-sm" value={form.to_email}
                  onChange={e => setForm({ ...form, to_email: e.target.value })} placeholder="recipient@company.com" />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1.5">Subject *</label>
                <input required className="input text-sm" value={form.subject}
                  onChange={e => setForm({ ...form, subject: e.target.value })} placeholder="Email subject" />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1.5">Message *</label>
                <textarea rows={6} required className="input text-sm resize-none" value={form.body}
                  onChange={e => setForm({ ...form, body: e.target.value })} placeholder="Write your message..." />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 px-5 py-4 border-t border-gray-100">
              <button className="btn-secondary" onClick={() => setComposeOpen(false)}>Cancel</button>
              <button
                className="btn-primary"
                disabled={sendMutation.isPending || !form.to_email || !form.subject || !form.body}
                onClick={() => sendMutation.mutate(form)}
              >
                <Send className="w-3.5 h-3.5" />
                {sendMutation.isPending ? 'Sending...' : 'Send Email'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
