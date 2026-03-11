import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-hot-toast';
import { X, Trash2 } from 'lucide-react';
import { dealsApi, contactsApi } from '@/utils/api';
import { DEAL_STAGES } from '@/utils/helpers';
import type { Deal, DealStage } from '@/types';

interface Props {
  open: boolean;
  onClose: () => void;
  deal?: Deal | null;
  defaultStage?: DealStage;
}

const defaultForm = {
  title: '', value: '', stage: 'lead' as DealStage, probability: '20',
  expected_close_date: '', contact_id: '', description: '',
};

export default function DealModal({ open, onClose, deal, defaultStage }: Props) {
  const qc = useQueryClient();
  const [form, setForm] = useState(defaultForm);

  const { data: contactsData } = useQuery({
    queryKey: ['contacts-select'],
    queryFn: () => contactsApi.getAll({ limit: 100 }),
    select: d => d.data.contacts,
    enabled: open,
  });

  useEffect(() => {
    if (deal) {
      setForm({
        title: deal.title || '',
        value: String(deal.value || ''),
        stage: deal.stage,
        probability: String(deal.probability || '20'),
        expected_close_date: deal.expected_close_date?.split('T')[0] || '',
        contact_id: deal.contact_id || '',
        description: deal.description || '',
      });
    } else {
      setForm({ ...defaultForm, stage: defaultStage || 'lead' });
    }
  }, [deal, defaultStage, open]);

  const mutation = useMutation({
    mutationFn: (data: typeof form) =>
      deal ? dealsApi.update(deal.id, data) : dealsApi.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['pipeline-board'] });
      qc.invalidateQueries({ queryKey: ['deals'] });
      qc.invalidateQueries({ queryKey: ['dashboard-stats'] });
      toast.success(deal ? 'Deal updated' : 'Deal created');
      onClose();
    },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Error';
      toast.error(msg);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => dealsApi.delete(deal!.id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['pipeline-board'] });
      toast.success('Deal deleted');
      onClose();
    },
  });

  const stageProbabilities: Record<DealStage, number> = {
    lead: 20, qualified: 40, proposal: 60, negotiation: 75, closed_won: 100, closed_lost: 0,
  };

  const handleStageChange = (stage: DealStage) => {
    setForm({ ...form, stage, probability: String(stageProbabilities[stage]) });
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/40" onClick={onClose} />
      <div className="relative bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] flex flex-col animate-slide-in">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">{deal ? 'Edit Deal' : 'Add Deal'}</h2>
          <div className="flex items-center gap-2">
            {deal && (
              <button
                onClick={() => { if (confirm('Delete this deal?')) deleteMutation.mutate(); }}
                className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button onClick={onClose} className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto flex-1 p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Deal title *</label>
            <input required className="input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="e.g. Enterprise License Deal" />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Value (USD)</label>
              <input type="number" min="0" className="input" value={form.value} onChange={e => setForm({ ...form, value: e.target.value })} placeholder="0" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Probability %</label>
              <input type="number" min="0" max="100" className="input" value={form.probability} onChange={e => setForm({ ...form, probability: e.target.value })} />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Stage</label>
            <div className="grid grid-cols-3 gap-1.5">
              {Object.entries(DEAL_STAGES).map(([stage, info]) => (
                <button
                  key={stage}
                  type="button"
                  onClick={() => handleStageChange(stage as DealStage)}
                  className={`px-2 py-1.5 rounded-lg text-xs font-medium transition-all border ${
                    form.stage === stage
                      ? 'border-brand-500 bg-brand-50 text-brand-700'
                      : 'border-gray-200 text-gray-600 hover:border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  {info.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Contact</label>
            <select className="input" value={form.contact_id} onChange={e => setForm({ ...form, contact_id: e.target.value })}>
              <option value="">Select a contact</option>
              {contactsData?.map((c: { id: string; first_name: string; last_name: string; company?: string }) => (
                <option key={c.id} value={c.id}>
                  {c.first_name} {c.last_name} {c.company ? `· ${c.company}` : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Expected close date</label>
            <input type="date" className="input" value={form.expected_close_date} onChange={e => setForm({ ...form, expected_close_date: e.target.value })} />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Description</label>
            <textarea rows={3} className="input resize-none" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Deal notes..." />
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-100">
          <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
          <button
            className="btn-primary"
            disabled={mutation.isPending || !form.title}
            onClick={() => mutation.mutate(form)}
          >
            {mutation.isPending ? 'Saving...' : deal ? 'Save Changes' : 'Create Deal'}
          </button>
        </div>
      </div>
    </div>
  );
}
