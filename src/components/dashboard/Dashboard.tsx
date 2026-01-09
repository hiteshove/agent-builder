import React, { useState } from 'react';
import { Search, Filter, Plus, Zap, ArrowUpRight } from 'lucide-react';
import { AgentCard } from "./AgentCard";
import type { Agent } from "@/types/api";
import { DashboardSearch } from "./DashboardSearch";
import { WorkspaceSelector } from "@/components/workspace/WorkspaceSelector";
import type { Workspace } from "@/components/workspace/WorkspaceSelector";
import { motion, AnimatePresence } from "motion/react";
import { UnifiedInput } from "@/components/chat/UnifiedInput";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { WorkflowBuilder } from "@/components/workflow/WorkflowBuilder";
import { api } from '@/lib/api-client';

interface DashboardProps {
  agents: Agent[];
  onSelectAgent: (agent: Agent) => void;
  onCreateAgent: (agentData: Partial<Agent>) => void;
  workspaces: Workspace[];
  currentWorkspace: Workspace;
  onSelectWorkspace: (workspace: Workspace) => void;
  onOpenManageWorkspaces: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  agents,
  onSelectAgent,
  onCreateAgent,
  workspaces,
  currentWorkspace,
  onSelectWorkspace,
  onOpenManageWorkspaces,
}) => {
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'name' | 'tasks' | 'recent'>('name');

  const handleSortChange = (value: 'name' | 'tasks' | 'recent') => {
    setSortBy(value);
    const labels = { name: 'name', tasks: 'task completion', recent: 'recent activity' };
    // Use a unique ID to prevent stacking and replace the previous toast immediately
    toast.success(`Sorted by ${labels[value]}`, { id: 'dashboard-sort-toast' });
  };

  const filteredAgents = agents
    .filter(a => a.name.toLowerCase().includes(search.toLowerCase()) || a.description.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'tasks') return (b.tasksCompleted || 0) - (a.tasksCompleted || 0);
      // For demo, recent uses ID comparison or we could add a date field
      return b.id.localeCompare(a.id);
    });

  const [showWorkflowBuilder, setShowWorkflowBuilder] = useState(false);

  const handleCreateAgent = (agentData: Partial<Agent>) => {
    onCreateAgent(agentData);
    setShowWorkflowBuilder(false);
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
              onBack={() => setShowWorkflowBuilder(false)}
              onComplete={handleCreateAgent}
            />
          </motion.div>
        ) : (
          <main className="flex-1 overflow-y-auto bg-[var(--bg-secondary)] custom-scrollbar w-full relative">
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

            <div className="relative z-10 p-12 md:p-14 lg:p-16 flex flex-col gap-12 max-w-full mx-auto">
              {/* Aesthetic Hero Header */}
              <header className="relative w-full">
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex flex-col lg:flex-row justify-between items-center gap-10"
                >
                  <div className="space-y-2">
                    <h1 className="text-[48px] font-bold tracking-tight text-[var(--text-primary)] leading-none">My agents</h1>
                    <p className="text-[var(--text-muted)] text-[15px] max-w-xl font-normal leading-relaxed">
                      Orchestrate your automated workforce with precision and clarity.
                    </p>
                  </div>

                  {/* Floating Stats Box - Matched to pill shape and precise spacing */}
                  <div className="flex items-center gap-12 px-12 py-9 rounded-[40px] bg-[var(--bg-card)] border border-[var(--border-secondary)] shadow-[0_4px_24px_var(--shadow-color)] transition-all">
                    <div className="text-center min-w-[70px]">
                      <p className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-[0.2em] mb-4">Active</p>
                      <p className="text-[32px] font-medium text-[var(--text-primary)] leading-none">
                        {agents.filter(a => a.status === 'running').length}
                      </p>
                    </div>
                    <div className="w-[1px] h-12 bg-[var(--border-secondary)]" />
                    <div className="text-center min-w-[90px]">
                      <p className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-[0.2em] mb-4">Tasks</p>
                      <p className="text-[32px] font-medium text-[var(--text-primary)] leading-none">
                        {agents.reduce((acc, curr) => acc + (curr.tasksCompleted || 0), 0).toLocaleString()}
                      </p>
                    </div>
                    <div className="w-[1px] h-12 bg-[var(--border-secondary)]" />
                    <div className="text-center min-w-[70px]">
                      <p className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-[0.2em] mb-4">Health</p>
                      <p className="text-[32px] font-semibold text-[var(--color-success)] leading-none">98%</p>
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
                        onClick={() => setShowWorkflowBuilder(true)}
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
                      onFilterClick={() => toast.info("Filter options coming soon")}
                      sortBy={sortBy}
                      onSortChange={handleSortChange}
                    />
                  </div>
                </div>

                {/* Dynamic Responsive Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 3xl:grid-cols-6 gap-8 pb-12">
                  {filteredAgents.map((agent, i) => (
                    <motion.div
                      key={agent.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.04, type: "spring", stiffness: 260, damping: 20 }}
                    >
                      <AgentCard agent={agent} onClick={() => onSelectAgent(agent)} />
                    </motion.div>
                  ))}

                  {/* Create New Placeholder Card */}
                  <motion.button
                    onClick={() => setShowWorkflowBuilder(true)}
                    whileHover={{
                      y: -8,
                      transition: { duration: 0.4, ease: [0.16, 1, 0.3, 1] }
                    }}
                    className="group relative flex flex-col items-center justify-center gap-6 h-full min-h-[400px] rounded-[40px] border-2 border-dashed border-[var(--border-primary)] bg-[var(--bg-tertiary)]/20 hover:bg-[var(--bg-card)] hover:border-[var(--border-secondary)] hover:shadow-[0_24px_48px_var(--shadow-color)] transition-all duration-500 overflow-hidden"
                  >
                    {/* Animated Background Pattern */}
                    <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none">
                      <div className="absolute top-0 right-0 w-64 h-64 bg-[var(--glow-color)] blur-[80px] rounded-full -translate-y-1/2 translate-x-1/2" />
                      <div className="absolute bottom-0 left-0 w-64 h-64 bg-[var(--color-success)]/10 blur-[80px] rounded-full translate-y-1/2 -translate-x-1/2" />
                    </div>

                    <div className="relative z-10 flex flex-col items-center gap-6">
                      <div className="w-20 h-20 rounded-full bg-[var(--bg-card)] border border-[var(--border-secondary)] flex items-center justify-center shadow-sm group-hover:scale-110 group-hover:shadow-md transition-all duration-700 ease-out">
                        <Plus className="w-8 h-8 text-[var(--text-muted)] group-hover:text-[var(--text-primary)] transition-colors" />
                      </div>
                      <div className="text-center px-8">
                        <p className="text-[20px] font-semibold text-[var(--text-primary)] mb-2">Create new agent</p>
                        <p className="text-[14px] text-[var(--text-muted)] leading-relaxed max-w-[200px] mx-auto">Deploy a specialized worker to your team</p>
                      </div>
                    </div>
                  </motion.button>
                </div>
              </div>
            </div>
          </main>
        )}
      </AnimatePresence>
    </div>
  );
};