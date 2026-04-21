import React, { useState } from 'react';
import { Plus, Loader2, RefreshCw, Clock, CheckCircle2, AlertCircle } from 'lucide-react';
import { AgentCard } from "./AgentCard";
import type { Agent, AgentCreationQueueItem, DashboardStats } from "@/types/api";
import { DashboardSearch, type AgentFilterType } from "./DashboardSearch";
import { WorkspaceSelector } from "@/components/workspace/WorkspaceSelector";
import type { Workspace } from "@/components/workspace/WorkspaceSelector";
import { motion, AnimatePresence } from "motion/react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { WorkflowBuilder } from "@/components/workflow/WorkflowBuilder";
import { getCreationQueueEtaLabel } from '@/lib/agent-contract';

interface DashboardProps {
  agents: Agent[];
  stats?: DashboardStats | null;
  loading?: boolean;
  error?: string | null;
  creationQueue?: AgentCreationQueueItem[];
  nextRefreshLabel?: string | null;
  onSelectAgent: (agent: Agent) => void;
  onCreateAgent: (agentData: Partial<Agent>) => void;
  onStartStopAgent?: (agent: Agent) => void;
  onRetryAgentCreation?: (agent: Agent, mode?: 'existing' | 'new') => void;
  onEditAndRetry?: (agent: Agent) => void;
  onOpenWorkflowBuilder?: (agent: Agent) => void;
  onEditAgent?: (agent: Agent, data: { name: string; description: string }) => void;
  onDeleteAgent?: (agent: Agent) => void;
  workspaces: Workspace[];
  currentWorkspace: Workspace;
  onSelectWorkspace: (workspace: Workspace) => void;
  onOpenManageWorkspaces: () => void;
  onRefreshAgents?: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  agents,
  stats = null,
  loading = false,
  error = null,
  creationQueue = [],
  nextRefreshLabel = null,
  onSelectAgent,
  onCreateAgent,
  onStartStopAgent,
  onRetryAgentCreation,
  onEditAndRetry,
  onEditAgent,
  onDeleteAgent,
  workspaces,
  currentWorkspace,
  onSelectWorkspace,
  onOpenManageWorkspaces,
  onRefreshAgents,
}) => {
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'name' | 'tasks' | 'recent'>('name');
  const [filterByType, setFilterByType] = useState<AgentFilterType | null>(null);

  const handleSortChange = (value: 'name' | 'tasks' | 'recent') => {
    setSortBy(value);
    const labels = { name: 'name', tasks: 'task completion', recent: 'recent activity' };
    // Use a unique ID to prevent stacking and replace the previous toast immediately
    toast.success(`Sorted by ${labels[value]}`, { id: 'dashboard-sort-toast' });
  };

  const handleFilterChange = (type: AgentFilterType | null) => {
    setFilterByType(type);
    if (type) {
      toast.success(`Filtered by ${type}`, { id: 'dashboard-filter-toast' });
    } else {
      toast.success('Filter cleared', { id: 'dashboard-filter-toast' });
    }
  };

  const visibleAgents = agents.filter((agent) => agent.status !== 'queued');

  const filteredAgents = visibleAgents
    .filter(a => a.name.toLowerCase().includes(search.toLowerCase()) || a.description.toLowerCase().includes(search.toLowerCase()))
    .filter(a => !filterByType || a.type === filterByType)
    .sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'tasks') return (b.tasksCompleted || 0) - (a.tasksCompleted || 0);
      return (b.lastActiveTimestamp || 0) - (a.lastActiveTimestamp || 0);
    });

  // Exclude error-status agents from stats
  const healthyAgents = visibleAgents.filter(a => a.status !== 'error');
  const runningAgents = visibleAgents.filter(
    (agent) => agent.status === 'running' && agent.isActive === true
  );
  const dashboardStats = {
    totalAgents: runningAgents.length,
    activeTasks: stats?.activeTasks ?? healthyAgents.reduce((total, agent) => total + (agent.executionCount || agent.tasksCompleted || 0), 0),
    storageUsedMb: stats?.storageUsedMb ?? 0,
  };

  const [showWorkflowBuilder, setShowWorkflowBuilder] = useState(false);
  const [workflowDraftData, setWorkflowDraftData] = useState<Agent | undefined>(undefined);

  const handleCreateAgent = (agentData: Partial<Agent>) => {
    onCreateAgent(agentData);
    setShowWorkflowBuilder(false);
    setWorkflowDraftData(undefined);
  };

  const handleOpenWorkflowBuilder = (agent?: Agent) => {
    setWorkflowDraftData(agent);
    setShowWorkflowBuilder(true);
  };

  return (
    <div className="flex h-full w-full bg-[var(--bg-primary)] relative overflow-hidden z-0">
      <AnimatePresence mode="wait">
        {showWorkflowBuilder ? (
          <motion.div
            key="builder"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="absolute inset-0 z-50 bg-[var(--bg-primary)]"
          >
            <WorkflowBuilder
              onBack={() => { setShowWorkflowBuilder(false); setWorkflowDraftData(undefined); }}
              onComplete={handleCreateAgent}
              draftData={workflowDraftData}
            />
          </motion.div>
        ) : (
          <main className="flex-1 overflow-y-scroll bg-[var(--bg-secondary)]">
            {/* Aurora Background Ported from Home */}
            <div className="absolute inset-0 pointer-events-none z-0">
              <motion.div
                animate={{ rotate: [0, 360] }}
                transition={{ duration: 60, repeat: Infinity, ease: "linear" }}
                className="absolute inset-[-50%] opacity-[0.03] bg-[conic-gradient(from_0deg,red,orange,yellow,green,blue,indigo,violet,red)] blur-[120px]"
              />
              <motion.div
                animate={{ x: ['-20%', '20%', '-20%'], opacity: [0.05, 0.08, 0.05] }}
                transition={{ duration: 25, repeat: Infinity, ease: "easeInOut" }}
                className="absolute top-[-10%] left-0 w-[120%] h-[50%] bg-gradient-to-r from-transparent via-emerald-300/30 to-transparent blur-[100px]"
              />
              <motion.div
                animate={{ x: ['20%', '-20%', '20%'], opacity: [0.04, 0.07, 0.04] }}
                transition={{ duration: 30, repeat: Infinity, ease: "easeInOut" }}
                className="absolute top-[10%] left-0 w-[120%] h-[50%] bg-gradient-to-r from-transparent via-indigo-300/20 to-transparent blur-[120px]"
              />
              <motion.div
                animate={{ y: ['-10%', '10%', '-10%'], opacity: [0.03, 0.06, 0.03] }}
                transition={{ duration: 35, repeat: Infinity, ease: "easeInOut" }}
                className="absolute bottom-[-10%] left-0 w-[120%] h-[40%] bg-gradient-to-r from-transparent via-rose-300/20 to-transparent blur-[100px]"
              />
              <div className="absolute inset-0 flex justify-around opacity-20">
                {[...Array(6)].map((_, i) => (
                  <motion.div
                    key={i}
                    animate={{
                      opacity: [0.1, 0.3, 0.1],
                      height: ['60%', '100%', '60%'],
                      skewX: [-5, 5, -5],
                    }}
                    transition={{
                      duration: 20 + i * 5,
                      repeat: Infinity,
                      delay: i * 2,
                      ease: "easeInOut",
                    }}
                    className={cn(
                      "w-[1px] blur-2xl h-full",
                      i % 3 === 0 ? "bg-emerald-300/40" : i % 3 === 1 ? "bg-indigo-300/40" : "bg-rose-300/40"
                    )}
                  />
                ))}
              </div>
              <div className="absolute inset-0 opacity-[0.02] mix-blend-overlay pointer-events-none bg-[url('https://grainy-gradients.vercel.app/noise.svg')]" />
            </div>

            <div className="relative z-10 p-12 md:p-14 lg:p-16 flex flex-col gap-12 max-w-full mx-auto overflow-y-auto h-fit">
              {/* Aesthetic Hero Header */}
              <header className="relative w-full">
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex flex-col lg:flex-row justify-between items-center gap-10"
                >
                  <div className="space-y-2">
                    <h1 className="text-[48px] font-bold tracking-tight text-[var(--text-primary)] leading-none">My Agents</h1>
                    <p className="text-[var(--text-muted)] text-[15px] max-w-xl font-normal leading-relaxed">
                      Orchestrate your automated workforce with precision and clarity.
                    </p>
                  </div>

                  {/* Floating Stats Box - Matched to pill shape and precise spacing */}
                  <div className="flex items-center gap-12 px-12 py-9 rounded-[40px] bg-[var(--bg-card)] border border-[var(--border-secondary)] shadow-[0_4px_24px_var(--shadow-color)] transition-all">
                    <div className="text-center min-w-[70px]">
                      <p className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-[0.2em] mb-4">Agents</p>
                      <p className="text-[32px] font-medium text-[var(--text-primary)] leading-none">
                        {dashboardStats.totalAgents.toLocaleString()}
                      </p>
                    </div>
                    <div className="w-[1px] h-12 bg-[var(--border-secondary)]" />
                    <div className="text-center min-w-[90px]">
                      <p className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-[0.2em] mb-4">Tasks</p>
                      <p className="text-[32px] font-medium text-[var(--text-primary)] leading-none">
                        {dashboardStats.activeTasks.toLocaleString()}
                      </p>
                    </div>
                    <div className="w-[1px] h-12 bg-[var(--border-secondary)]" />
                    <div className="text-center min-w-[70px]">
                      <p className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-[0.2em] mb-4">Storage</p>
                      <p className="text-[32px] font-semibold text-[var(--color-success)] leading-none">{dashboardStats.storageUsedMb} MB</p>
                    </div>
                  </div>
                </motion.div>
              </header>

              <div className="space-y-12">
                {/* Workspace Selector & Search & Actions Bar */}
                <div className="flex flex-col gap-6 w-full">
                  {/* Workspace Selector Row */}
                  <div className="flex items-center justify-between">
                    <WorkspaceSelector
                      workspaces={workspaces}
                      currentWorkspace={currentWorkspace}
                      onSelectWorkspace={onSelectWorkspace}
                      onCreateWorkspace={onOpenManageWorkspaces}
                    />
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => handleOpenWorkflowBuilder()}
                        className="flex items-center justify-center gap-3 px-8 h-[48px] rounded-full bg-[var(--accent-primary)] text-[var(--text-inverse)] text-[14px] font-semibold hover:bg-[var(--accent-primary-hover)] transition-all shadow-xl shadow-[var(--shadow-color)] active:scale-95 whitespace-nowrap"
                      >
                        <Plus className="w-4 h-4" />
                        New agent
                      </button>
                    </div>
                  </div>

                  {/* Search Bar Row */}
                  <div className="w-full">
                    <DashboardSearch
                      value={search}
                      onChange={setSearch}
                      placeholder="Search agents by name or role..."
                      sortBy={sortBy}
                      onSortChange={handleSortChange}
                      filterByType={filterByType}
                      onFilterChange={handleFilterChange}
                    />
                  </div>
                </div>

                {/* Agent Creation Queue */}
                {creationQueue.length > 0 && (
                  <div className="space-y-4">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-[var(--text-muted)]" />
                      <h2 className="text-[14px] font-bold text-[var(--text-muted)] uppercase tracking-[0.1em]">Creation Queue</h2>
                      {nextRefreshLabel && (
                        <span className="text-[11px] text-[var(--text-muted)]">
                          Next refresh in {nextRefreshLabel}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-3">
                      {creationQueue.map((item) => (
                        <motion.div
                          key={item.id}
                          initial={{ opacity: 0, scale: 0.9 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.9 }}
                          className={cn(
                            "flex items-center gap-3 px-5 py-3 rounded-2xl border transition-all",
                            item.status === 'creating' && "bg-amber-50 dark:bg-amber-900/10 border-amber-200 dark:border-amber-800",
                            item.status === 'queued' && "bg-blue-50 dark:bg-blue-900/10 border-blue-200 dark:border-blue-800",
                            item.status === 'completed' && "bg-emerald-50 dark:bg-emerald-900/10 border-emerald-200 dark:border-emerald-800",
                            item.status === 'failed' && "bg-red-50 dark:bg-red-900/10 border-red-200 dark:border-red-800",
                          )}
                        >
                          {item.status === 'creating' && <Loader2 className="w-4 h-4 text-amber-600 animate-spin" />}
                          {item.status === 'queued' && <Clock className="w-4 h-4 text-blue-600" />}
                          {item.status === 'completed' && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                          {item.status === 'failed' && <AlertCircle className="w-4 h-4 text-red-600" />}
                          <div className="flex flex-col">
                            <span className="text-sm font-medium text-[var(--text-primary)]">{item.name}</span>
                            {(item.status === 'creating' || item.status === 'queued') && (
                              <span className="text-[11px] text-[var(--text-muted)]">
                                ETA: {getCreationQueueEtaLabel(item)}
                              </span>
                            )}
                          </div>
                          <span className={cn(
                            "text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full",
                            item.status === 'creating' && "text-amber-700 bg-amber-100 dark:text-amber-400 dark:bg-amber-900/30",
                            item.status === 'queued' && "text-blue-700 bg-blue-100 dark:text-blue-400 dark:bg-blue-900/30",
                            item.status === 'completed' && "text-emerald-700 bg-emerald-100 dark:text-emerald-400 dark:bg-emerald-900/30",
                            item.status === 'failed' && "text-red-700 bg-red-100 dark:text-red-400 dark:bg-red-900/30",
                          )}>
                            {item.status}
                          </span>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                )}

                {/* All Agents Section */}
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[18px] font-bold text-[var(--text-primary)] tracking-tight">All Agents</h2>
                    {onRefreshAgents && (
                      <button
                        onClick={onRefreshAgents}
                        disabled={loading}
                        className="flex items-center gap-2 px-4 py-2 rounded-xl text-[12px] font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)] transition-all active:scale-95 disabled:opacity-50"
                      >
                        <RefreshCw className={cn("w-3.5 h-3.5", loading && "animate-spin")} />
                        {nextRefreshLabel ? `Refresh now · auto in ${nextRefreshLabel}` : 'Refresh'}
                      </button>
                    )}
                  </div>

                  {/* Loading State */}
                  {loading && visibleAgents.length === 0 && creationQueue.length === 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 pb-12">
                      {[1, 2, 3, 4].map((i) => (
                        <div key={i} className="h-[200px] rounded-[12px] bg-[var(--bg-card)] border border-[var(--border-primary)] animate-pulse">
                          <div className="p-5 space-y-4">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-xl bg-[var(--bg-tertiary)]" />
                              <div className="flex-1 space-y-2">
                                <div className="h-4 bg-[var(--bg-tertiary)] rounded w-2/3" />
                                <div className="h-3 bg-[var(--bg-tertiary)] rounded w-1/3" />
                              </div>
                            </div>
                            <div className="h-3 bg-[var(--bg-tertiary)] rounded" />
                            <div className="h-3 bg-[var(--bg-tertiary)] rounded w-4/5" />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Error State */}
                  {error && (
                    <div className="flex flex-col items-center justify-center py-16 gap-4">
                      <AlertCircle className="w-8 h-8 text-red-400" />
                      <p className="text-sm text-red-400 font-medium">{error}</p>
                      {onRefreshAgents && (
                        <button
                          onClick={onRefreshAgents}
                          className="px-4 py-2 rounded-xl text-sm font-medium bg-[var(--accent-primary)] text-[var(--text-inverse)] hover:opacity-90 transition-all"
                        >
                          Try Again
                        </button>
                      )}
                    </div>
                  )}

                  {/* Empty State */}
                  {!loading && !error && visibleAgents.length === 0 && (
                    <div className="flex flex-col items-center justify-center py-20 gap-6">
                      <div className="w-16 h-16 rounded-2xl bg-[var(--bg-tertiary)] flex items-center justify-center">
                        <Plus className="w-8 h-8 text-[var(--text-muted)]" />
                      </div>
                      <div className="text-center space-y-2">
                        <h3 className="text-lg font-bold text-[var(--text-primary)]">No agents yet</h3>
                        <p className="text-sm text-[var(--text-muted)] max-w-sm">Create your first agent to get started with AI-powered automation.</p>
                      </div>
                      <button
                        onClick={() => handleOpenWorkflowBuilder()}
                        className="flex items-center gap-2 px-6 py-3 rounded-xl bg-[var(--accent-primary)] text-[var(--text-inverse)] text-sm font-semibold hover:opacity-90 transition-all active:scale-95"
                      >
                        <Plus className="w-4 h-4" />
                        Create your first agent
                      </button>
                    </div>
                  )}

                  {/* Agent Grid */}
                  {!error && (visibleAgents.length > 0 || !loading) && (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 pb-12 overflow-y-auto">
                      {filteredAgents.map((agent, i) => (
                        <motion.div
                          key={agent.id}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: i * 0.04, type: "spring", stiffness: 260, damping: 20 }}
                        >
                          <AgentCard
                            agent={agent}
                            onClick={() => onSelectAgent(agent)}
                            onStartStop={onStartStopAgent}
                            onRetryCreation={onRetryAgentCreation}
                            onOpenWorkflowBuilder={handleOpenWorkflowBuilder}
                            onDelete={onDeleteAgent}
                          />
                        </motion.div>
                      ))}

                      {/* Create New Placeholder Card - Compact Version */}
                      {visibleAgents.length > 0 && (
                        <motion.button
                          onClick={() => handleOpenWorkflowBuilder()}
                          whileHover={{
                            y: -4,
                            transition: { duration: 0.2 }
                          }}
                          className="group flex items-center justify-center gap-3 h-full min-h-[88px] rounded-[12px] border border-dashed border-[var(--border-primary)] bg-[var(--bg-tertiary)]/30 hover:bg-[var(--bg-card)] hover:border-[var(--border-secondary)] transition-all duration-300"
                        >
                          <div className="w-8 h-8 rounded-full bg-[var(--bg-tertiary)] flex items-center justify-center group-hover:bg-[var(--bg-primary)] transition-colors">
                            <Plus className="w-4 h-4 text-[var(--text-muted)] group-hover:text-[var(--text-primary)]" />
                          </div>
                          <span className="text-[14px] font-medium text-[var(--text-muted)] group-hover:text-[var(--text-primary)]">Create new agent</span>
                        </motion.button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </main>
        )}
      </AnimatePresence>
    </div>
  );
};
