'use client';

import React from 'react';
import { X, Activity, DollarSign, Target, MessageSquare, TrendingUp, Zap, Clock, HelpCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Agent } from '@/types/api';
import { cn } from '@/lib/utils';

interface AgentAnalyticsDialogProps {
  agent: Agent;
  isOpen: boolean;
  onClose: () => void;
}

// Generate mock analytics data from agent properties
function getAnalyticsData(agent: Agent) {
  const execCount = agent.executionCount || agent.tasksCompleted || 0;
  const totalQueries = Math.max(execCount, 1);
  const resolvedQueries = Math.round(totalQueries * 0.92);
  const avgResponseTime = 1.2 + Math.random() * 0.8; // 1.2-2.0s
  const accuracy = 85 + Math.round(Math.random() * 12); // 85-97%
  const totalCost = agent.pricing?.totalCost ?? totalQueries * 0.05;
  const costPerQuery = agent.pricing?.costPerUnit ?? 0.05;
  const monthlySpend = agent.pricing?.monthlySpend ?? totalCost;

  const topQueries = [
    { query: 'How do I reset my password?', count: Math.max(Math.round(totalQueries * 0.18), 1) },
    { query: 'What are the pricing plans?', count: Math.max(Math.round(totalQueries * 0.14), 1) },
    { query: 'How to contact support?', count: Math.max(Math.round(totalQueries * 0.11), 1) },
    { query: 'Where can I find my invoices?', count: Math.max(Math.round(totalQueries * 0.08), 1) },
    { query: 'How to upgrade my account?', count: Math.max(Math.round(totalQueries * 0.06), 1) },
  ];

  return { totalQueries, resolvedQueries, avgResponseTime, accuracy, totalCost, costPerQuery, monthlySpend, topQueries };
}

export const AgentAnalyticsDialog: React.FC<AgentAnalyticsDialogProps> = ({ agent, isOpen, onClose }) => {
  if (!isOpen) return null;

  const data = getAnalyticsData(agent);

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="bg-[var(--bg-card)] rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden border border-[var(--border-primary)] max-h-[85vh] flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-5 border-b border-[var(--border-primary)] shrink-0">
              <div>
                <h2 className="text-lg font-bold text-[var(--text-primary)]">Agent Analytics</h2>
                <p className="text-sm text-[var(--text-muted)] mt-0.5">{agent.name} — performance overview</p>
              </div>
              <button
                onClick={onClose}
                className="w-8 h-8 rounded-lg hover:bg-[var(--bg-tertiary)] flex items-center justify-center transition-colors"
              >
                <X className="w-5 h-5 text-[var(--text-muted)]" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6 space-y-6 overflow-y-auto custom-scrollbar">
              {/* Usage Stats */}
              <div>
                <h3 className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-[0.15em] mb-3 flex items-center gap-2">
                  <Activity className="w-3.5 h-3.5" />
                  Usage Stats
                </h3>
                <div className="grid grid-cols-3 gap-3">
                  <StatBox
                    label="Total Queries"
                    value={data.totalQueries.toLocaleString()}
                    icon={MessageSquare}
                    color="bg-blue-500"
                  />
                  <StatBox
                    label="Resolved"
                    value={data.resolvedQueries.toLocaleString()}
                    icon={Zap}
                    color="bg-emerald-500"
                  />
                  <StatBox
                    label="Avg Response"
                    value={`${data.avgResponseTime.toFixed(1)}s`}
                    icon={Clock}
                    color="bg-amber-500"
                  />
                </div>
              </div>

              {/* Billing */}
              <div>
                <h3 className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-[0.15em] mb-3 flex items-center gap-2">
                  <DollarSign className="w-3.5 h-3.5" />
                  Billing
                </h3>
                <div className="grid grid-cols-3 gap-3">
                  <StatBox
                    label="Total Cost"
                    value={`$${data.totalCost.toFixed(2)}`}
                    icon={DollarSign}
                    color="bg-violet-500"
                  />
                  <StatBox
                    label="Per Query"
                    value={`$${data.costPerQuery.toFixed(3)}`}
                    icon={TrendingUp}
                    color="bg-indigo-500"
                  />
                  <StatBox
                    label="This Month"
                    value={`$${data.monthlySpend.toFixed(2)}`}
                    icon={DollarSign}
                    color="bg-cyan-500"
                  />
                </div>
              </div>

              {/* Accuracy */}
              <div>
                <h3 className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-[0.15em] mb-3 flex items-center gap-2">
                  <Target className="w-3.5 h-3.5" />
                  Accuracy
                </h3>
                <div className="flex items-center gap-4 p-4 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-primary)]">
                  <div className="relative w-16 h-16 shrink-0">
                    <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
                      <circle cx="32" cy="32" r="28" fill="none" stroke="var(--border-primary)" strokeWidth="5" />
                      <circle
                        cx="32" cy="32" r="28" fill="none"
                        stroke={data.accuracy >= 90 ? 'var(--color-success)' : data.accuracy >= 70 ? 'var(--color-warning)' : 'var(--color-error)'}
                        strokeWidth="5"
                        strokeDasharray={`${(data.accuracy / 100) * 175.9} 175.9`}
                        strokeLinecap="round"
                      />
                    </svg>
                    <span className="absolute inset-0 flex items-center justify-center text-sm font-bold text-[var(--text-primary)]">
                      {data.accuracy}%
                    </span>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[var(--text-primary)]">Answer Accuracy</p>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">
                      {data.accuracy >= 90 ? 'Excellent — highly reliable' :
                        data.accuracy >= 70 ? 'Good — room for improvement' :
                          'Needs attention — consider retraining'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Top 5 Queries */}
              <div>
                <h3 className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-[0.15em] mb-3 flex items-center gap-2">
                  <HelpCircle className="w-3.5 h-3.5" />
                  Top 5 Queries
                </h3>
                <div className="rounded-xl border border-[var(--border-primary)] overflow-hidden">
                  {data.topQueries.map((item, idx) => (
                    <div
                      key={idx}
                      className={cn(
                        "flex items-center justify-between px-4 py-3",
                        idx !== data.topQueries.length - 1 && "border-b border-[var(--border-primary)]"
                      )}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-6 h-6 rounded-full bg-[var(--bg-tertiary)] text-[var(--text-muted)] text-xs font-bold flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <p className="text-sm text-[var(--text-primary)] truncate">{item.query}</p>
                      </div>
                      <span className="text-xs font-bold text-[var(--text-muted)] bg-[var(--bg-tertiary)] px-2 py-0.5 rounded-full shrink-0 ml-3">
                        {item.count}×
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end px-6 py-4 border-t border-[var(--border-primary)] bg-[var(--bg-primary)]/50 shrink-0">
              <button
                onClick={onClose}
                className="px-6 py-2 bg-[var(--accent-primary)] text-[var(--text-inverse)] text-sm font-semibold rounded-xl hover:opacity-90 transition-colors"
              >
                Close
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

function StatBox({ label, value, icon: Icon, color }: { label: string; value: string; icon: React.ElementType; color: string }) {
  return (
    <div className="flex items-center gap-3 p-3.5 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-primary)]">
      <div className={cn("p-2 rounded-lg", color)}>
        <Icon className="w-4 h-4 text-white" />
      </div>
      <div>
        <p className="text-[10px] text-[var(--text-muted)] font-medium uppercase tracking-wider">{label}</p>
        <p className="text-base font-bold text-[var(--text-primary)] leading-tight">{value}</p>
      </div>
    </div>
  );
}

export default AgentAnalyticsDialog;
