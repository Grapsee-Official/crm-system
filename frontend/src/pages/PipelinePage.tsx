import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-hot-toast';
import { Plus, DollarSign, TrendingUp } from 'lucide-react';
import { dealsApi } from '@/utils/api';
import { formatCurrency, DEAL_STAGES } from '@/utils/helpers';
import type { Deal, PipelineBoard, DealStage } from '@/types';
import DealModal from '@/components/pipeline/DealModal';

const STAGE_ORDER: DealStage[] = ['lead', 'qualified', 'proposal', 'negotiation', 'closed_won', 'closed_lost'];

const DealCard = ({ deal, onEdit, onStageChange }: {
  deal: Deal;
  onEdit: (d: Deal) => void;
  onStageChange: (id: string, stage: DealStage) => void;
}) => (
  <div
    className="bg-white rounded-lg border border-gray-200 p-3.5 hover:shadow-md transition-all cursor-pointer group"
    onClick={() => onEdit(deal)}
  >
    <div className="font-medium text-sm text-gray-900 mb-1.5 group-hover:text-brand-700 transition-colors leading-snug">
      {deal.title}
    </div>
    {deal.contact_name && (
      <div className="text-xs text-gray-500 mb-2.5">{deal.contact_name} · {deal.contact_company}</div>
    )}
    <div className="flex items-center justify-between">
      <span className="text-sm font-semibold text-gray-900">{formatCurrency(deal.value)}</span>
      <span className="text-xs text-gray-400 bg-gray-50 px-1.5 py-0.5 rounded">{deal.probability}%</span>
    </div>
  </div>
);

const StageColumn = ({ stage, data, onAddDeal, onEdit, onStageChange }: {
  stage: DealStage;
  data: { deals: Deal[]; total: number };
  onAddDeal: (stage: DealStage) => void;
  onEdit: (d: Deal) => void;
  onStageChange: (id: string, stage: DealStage) => void;
}) => {
  const stageInfo = DEAL_STAGES[stage];
  return (
    <div className="flex-1 min-w-[220px] max-w-[280px]">
      <div className="flex items-center justify-between mb-3">
        <div>
          <span className={`badge ${stageInfo.color} text-xs`}>{stageInfo.label}</span>
          <div className="text-xs text-gray-500 mt-1">{formatCurrency(data.total)}</div>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-gray-400 bg-gray-100 w-5 h-5 rounded-full flex items-center justify-center font-medium">
            {data.deals.length}
          </span>
          <button
            onClick={() => onAddDeal(stage)}
            className="w-5 h-5 flex items-center justify-center text-gray-400 hover:text-brand-600 hover:bg-brand-50 rounded transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
      <div className="space-y-2 min-h-[100px]">
        {data.deals.map(deal => (
          <DealCard key={deal.id} deal={deal} onEdit={onEdit} onStageChange={onStageChange} />
        ))}
      </div>
    </div>
  );
};

export default function PipelinePage() {
  const qc = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [editDeal, setEditDeal] = useState<Deal | null>(null);
  const [defaultStage, setDefaultStage] = useState<DealStage>('lead');

  const { data, isLoading } = useQuery({
    queryKey: ['pipeline-board'],
    queryFn: dealsApi.getPipelineBoard,
    select: d => d.data as PipelineBoard,
  });

  const updateStageMutation = useMutation({
    mutationFn: ({ id, stage }: { id: string; stage: DealStage }) => dealsApi.update(id, { stage }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['pipeline-board'] });
      toast.success('Deal stage updated');
    },
    onError: () => toast.error('Failed to update stage'),
  });

  const handleAddDeal = (stage: DealStage) => {
    setDefaultStage(stage);
    setEditDeal(null);
    setModalOpen(true);
  };

  const handleEdit = (deal: Deal) => {
    setEditDeal(deal);
    setModalOpen(true);
  };

  const totalPipeline = data
    ? Object.values(data).reduce((sum, s) => sum + s.total, 0)
    : 0;

  const totalDeals = data
    ? Object.values(data).reduce((sum, s) => sum + s.deals.length, 0)
    : 0;

  return (
    <div className="p-6 h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between mb-5 flex-shrink-0">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Sales Pipeline</h1>
          <div className="flex items-center gap-4 mt-1">
            <span className="text-sm text-gray-500 flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5" /> {totalDeals} active deals
            </span>
            <span className="text-sm text-gray-500 flex items-center gap-1.5">
              <DollarSign className="w-3.5 h-3.5" /> {formatCurrency(totalPipeline)} total value
            </span>
          </div>
        </div>
        <button className="btn-primary" onClick={() => { setEditDeal(null); setModalOpen(true); }}>
          <Plus className="w-4 h-4" /> Add Deal
        </button>
      </div>

      {/* Kanban board */}
      {isLoading ? (
        <div className="flex-1 flex items-center justify-center text-gray-400">Loading pipeline...</div>
      ) : (
        <div className="flex-1 overflow-x-auto">
          <div className="flex gap-4 h-full pb-4" style={{ minWidth: STAGE_ORDER.length * 240 + 'px' }}>
            {STAGE_ORDER.map(stage => (
              <StageColumn
                key={stage}
                stage={stage}
                data={data?.[stage] || { deals: [], total: 0 }}
                onAddDeal={handleAddDeal}
                onEdit={handleEdit}
                onStageChange={(id, newStage) => updateStageMutation.mutate({ id, stage: newStage })}
              />
            ))}
          </div>
        </div>
      )}

      <DealModal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setEditDeal(null); }}
        deal={editDeal}
        defaultStage={defaultStage}
      />
    </div>
  );
}
