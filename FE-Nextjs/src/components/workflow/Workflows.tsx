import React, { useState } from 'react';
import { Plus, MoreVertical, Trash2, Edit3, Play, Copy, GitBranch, Zap } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { WorkflowEditor } from './WorkflowEditor';

export interface Workflow {
  id: string;
  name: string;
  description: string;
  nodes: number;
  lastRun?: string;
  status: 'active' | 'inactive' | 'draft';
  color: string;
  icon?: string;
  createdAt: string;
}

interface WorkflowsProps {
  workflows?: Workflow[];
  onCreateWorkflow: () => void;
  onEditWorkflow: (workflow: Workflow) => void;
  onRunWorkflow?: (workflow: Workflow) => void;
  onDeleteWorkflow?: (workflowId: string) => void;
  onDuplicateWorkflow?: (workflowId: string) => void;
}

const defaultWorkflows: Workflow[] = [
  {
    id: '1',
    name: 'Customer Onboarding Flow',
    description: 'Automated workflow for new customer registration and welcome sequence',
    nodes: 8,
    lastRun: '2 hours ago',
    status: 'active',
    color: '#10b981',
    createdAt: '2024-01-05',
  },
  {
    id: '2',
    name: 'Lead Qualification Pipeline',
    description: 'Multi-stage lead scoring and routing to sales teams',
    nodes: 12,
    lastRun: '5 mins ago',
    status: 'active',
    color: '#3b82f6',
    createdAt: '2024-01-04',
  },
  {
    id: '3',
    name: 'Content Approval Process',
    description: 'Review and approval workflow for blog posts and marketing materials',
    nodes: 6,
    lastRun: 'Yesterday',
    status: 'active',
    color: '#f59e0b',
    createdAt: '2024-01-03',
  },
  {
    id: '4',
    name: 'Data Processing Pipeline',
    description: 'ETL workflow for daily data synchronization and transformation',
    nodes: 15,
    status: 'draft',
    color: '#8b5cf6',
    createdAt: '2024-01-02',
  },
];

export const Workflows: React.FC<WorkflowsProps> = ({
  workflows: propWorkflows,
  onCreateWorkflow,
  onEditWorkflow,
  onRunWorkflow,
  onDeleteWorkflow,
  onDuplicateWorkflow,
}) => {
  // Use props workflows if provided, otherwise use local state
  const [localWorkflows, setLocalWorkflows] = useState<Workflow[]>(defaultWorkflows);
  const workflows = propWorkflows || localWorkflows;

  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [viewMode, _setViewMode] = useState<'grid' | 'list'>('grid');
  const [runningWorkflow, setRunningWorkflow] = useState<string | null>(null);

  const handleDelete = (id: string, name: string) => {
    if (onDeleteWorkflow) {
      onDeleteWorkflow(id);
    } else {
      setLocalWorkflows(prev => prev.filter(wf => wf.id !== id));
      toast.success(`"${name}" deleted`);
    }
    setOpenMenuId(null);
  };

  const handleDuplicate = (workflow: Workflow) => {
    if (onDuplicateWorkflow) {
      onDuplicateWorkflow(workflow.id);
    } else {
      const duplicated: Workflow = {
        ...workflow,
        id: `${workflow.id}-copy-${Date.now()}`,
        name: `${workflow.name} (Copy)`,
        status: 'draft',
        lastRun: undefined,
        createdAt: new Date().toISOString().split('T')[0],
      };
      setLocalWorkflows(prev => [duplicated, ...prev]);
      toast.success(`Workflow duplicated`);
    }
    setOpenMenuId(null);
  };

  const handleRun = (workflow: Workflow) => {
    setOpenMenuId(null);
    if (onRunWorkflow) {
      onRunWorkflow(workflow);
    } else {
      setRunningWorkflow(workflow.name);
      toast.success(`Running "${workflow.name}"...`);
    }
  };

  const getStatusColor = (status: Workflow['status']) => {
    switch (status) {
      case 'active':
        return 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20';
      case 'inactive':
        return 'bg-zinc-500/10 text-zinc-600 border-zinc-500/20';
      case 'draft':
        return 'bg-amber-500/10 text-amber-600 border-amber-500/20';
    }
  };

  return (
    <div className="flex-1 flex flex-col bg-[var(--bg-primary)] overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-8 py-6 border-b border-[var(--border-primary)]">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--text-primary)]">Workflows</h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">{workflows.length} workflow{workflows.length !== 1 ? 's' : ''} total</p>
        </div>
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={onCreateWorkflow}
          className="flex items-center gap-2 px-6 py-2.5 bg-[var(--accent-secondary)] text-[var(--text-inverse)] text-sm font-semibold rounded-full hover:opacity-90 transition-colors shadow-lg shadow-[var(--accent-secondary)]/20"
        >
          <Plus className="w-4 h-4" />
          Create workflow
        </motion.button>
      </div>

      {/* Workflows Grid */}
      <div className="flex-1 overflow-y-auto custom-scrollbar">
        <div className="max-w-7xl mx-auto px-8 py-6">
          {workflows.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="w-16 h-16 rounded-2xl bg-[var(--bg-card)] shadow-sm border border-[var(--border-primary)] flex items-center justify-center mb-4">
                <GitBranch className="w-8 h-8 text-[var(--text-muted)]" />
              </div>
              <h3 className="text-lg font-medium text-[var(--text-primary)] mb-2">No workflows yet</h3>
              <p className="text-sm text-[var(--text-muted)] mb-6 max-w-sm">
                Create your first workflow to automate complex tasks and connect multiple agents.
              </p>
              <button
                onClick={onCreateWorkflow}
                className="px-6 py-2.5 bg-[var(--accent-secondary)] text-[var(--text-inverse)] text-sm font-semibold rounded-full hover:opacity-90 transition-colors"
              >
                Create first workflow
              </button>
            </div>
          ) : (
            <div className={cn(
              "gap-4",
              viewMode === 'grid' ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3" : "flex flex-col"
            )}>
              <AnimatePresence>
                {workflows.map((workflow, index) => (
                  <motion.div
                    key={workflow.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ delay: index * 0.05 }}
                    className={cn(
                      "group relative bg-[var(--bg-card)] rounded-2xl p-6 border border-[var(--border-primary)] hover:border-[var(--border-secondary)] hover:shadow-lg transition-all duration-200",
                      viewMode === 'list' && "flex items-center gap-4"
                    )}
                  >
                    {/* Workflow Icon/Color */}
                    <div
                      className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 mb-4"
                      style={{ backgroundColor: `${workflow.color}20` }}
                    >
                      <GitBranch className="w-6 h-6" style={{ color: workflow.color }} />
                    </div>

                    {/* Workflow Info */}
                    <div className={cn("flex-1", viewMode === 'list' && "ml-4")}>
                      <div className="flex items-start justify-between mb-2">
                        <h3 className="text-base font-semibold text-[var(--text-primary)] leading-tight">
                          {workflow.name}
                        </h3>

                        {/* Actions Menu */}
                        <div className="relative -mt-1 -mr-2">
                          <button
                            onClick={() => setOpenMenuId(openMenuId === workflow.id ? null : workflow.id)}
                            className="w-8 h-8 rounded-lg hover:bg-[var(--bg-tertiary)] flex items-center justify-center transition-colors opacity-0 group-hover:opacity-100"
                          >
                            <MoreVertical className="w-4 h-4 text-[var(--text-muted)]" />
                          </button>

                          <AnimatePresence>
                            {openMenuId === workflow.id && (
                              <>
                                <div
                                  className="fixed inset-0 z-40"
                                  onClick={() => setOpenMenuId(null)}
                                />

                                <motion.div
                                  initial={{ opacity: 0, scale: 0.95, y: -10 }}
                                  animate={{ opacity: 1, scale: 1, y: 0 }}
                                  exit={{ opacity: 0, scale: 0.95, y: -10 }}
                                  transition={{ type: "spring", stiffness: 300, damping: 30 }}
                                  className="absolute right-0 top-10 z-50 w-48 bg-white rounded-xl shadow-xl border border-black/10 overflow-hidden"
                                >
                                  {workflow.status !== 'draft' && (
                                    <button
                                      onClick={() => handleRun(workflow)}
                                      className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-zinc-700 hover:bg-zinc-50 transition-colors"
                                    >
                                      <Play className="w-4 h-4" />
                                      Run workflow
                                    </button>
                                  )}
                                  <button
                                    onClick={() => {
                                      onEditWorkflow(workflow);
                                      setOpenMenuId(null);
                                    }}
                                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-zinc-700 hover:bg-zinc-50 transition-colors"
                                  >
                                    <Edit3 className="w-4 h-4" />
                                    Edit
                                  </button>
                                  <button
                                    onClick={() => handleDuplicate(workflow)}
                                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-zinc-700 hover:bg-zinc-50 transition-colors"
                                  >
                                    <Copy className="w-4 h-4" />
                                    Duplicate
                                  </button>
                                  <div className="border-t border-black/5" />
                                  <button
                                    onClick={() => handleDelete(workflow.id, workflow.name)}
                                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                    Delete
                                  </button>
                                </motion.div>
                              </>
                            )}
                          </AnimatePresence>
                        </div>
                      </div>

                      <p className="text-sm text-[var(--text-muted)] mb-4 line-clamp-2">
                        {workflow.description}
                      </p>

                      {/* Metadata */}
                      <div className="flex items-center gap-4 text-xs text-zinc-500">
                        <div className="flex items-center gap-1.5">
                          <Zap className="w-3.5 h-3.5" />
                          <span>{workflow.nodes} nodes</span>
                        </div>
                        {workflow.lastRun && (
                          <div className="flex items-center gap-1.5">
                            <div className="w-1 h-1 rounded-full bg-zinc-300" />
                            <span>Ran {workflow.lastRun}</span>
                          </div>
                        )}
                      </div>

                      {/* Status Badge */}
                      <div className="mt-4 pt-4 border-t border-[var(--border-primary)]">
                        <span className={cn(
                          "inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border capitalize",
                          getStatusColor(workflow.status)
                        )}>
                          {workflow.status}
                        </span>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>

      <Dialog open={!!runningWorkflow} onOpenChange={(open) => !open && setRunningWorkflow(null)}>
        <DialogContent className="sm:max-w-[70vw] h-[80vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>Running Workflow: {runningWorkflow}</DialogTitle>
            <DialogDescription>
              This is a visualization of the running workflow.
            </DialogDescription>
          </DialogHeader>
          <div className="flex-1 w-full min-h-0 border rounded-md">
            <WorkflowEditor />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
