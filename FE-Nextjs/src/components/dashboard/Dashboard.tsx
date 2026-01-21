import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { AgentCard } from "./AgentCard";
import type { Agent } from "@/types/api";
import { DashboardSearch } from "./DashboardSearch";
import { WorkspaceSelector } from "@/components/workspace/WorkspaceSelector";
import type { Workspace } from "@/components/workspace/WorkspaceSelector";
import { motion, AnimatePresence } from "motion/react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { WorkflowBuilder } from "@/components/workflow/WorkflowBuilder";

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

  const recentAgents = agents
    .slice()
    .sort((a, b) => (b.lastActiveTimestamp || 0) - (a.lastActiveTimestamp || 0)) // Sort by recent timestamp
    .slice(0, 4);

  const filteredAgents = agents
    .filter(a => a.name.toLowerCase().includes(search.toLowerCase()) || a.description.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'tasks') return (b.tasksCompleted || 0) - (a.tasksCompleted || 0);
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

                {/* Recent Agents Section */}
                {search === '' && recentAgents.length > 0 && (
                  <div className="space-y-6">
                    <h2 className="text-[18px] font-bold text-[var(--text-primary)] tracking-tight">Recent</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                      {recentAgents.map((agent, i) => (
                        <motion.div
                          key={`recent-${agent.id}`}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: i * 0.04 }}
                        >
                          <AgentCard agent={agent} onClick={() => onSelectAgent(agent)} />
                        </motion.div>
                      ))}
                    </div>
                  </div>
                )}

                {/* All Agents Section */}
                <div className="space-y-6">
                  <h2 className="text-[18px] font-bold text-[var(--text-primary)] tracking-tight">All Agents</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 pb-12">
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

                    {/* Create New Placeholder Card - Compact Version */}
                    <motion.button
                      onClick={() => setShowWorkflowBuilder(true)}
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
                  </div>
                </div>
              </div>
            </div>
          </main>
        )}
      </AnimatePresence>
    </div>
  );
};