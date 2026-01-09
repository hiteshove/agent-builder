import React from 'react';
import { ArrowUpRight, Mic, MessageSquare, Globe, Server } from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from "@/lib/utils";

import { Agent } from "@/types/api";
import { ImageWithFallback } from '@/components/ui/image-with-fallback';

interface AgentCardProps {
  agent: Agent;
  onClick: (agent: Agent) => void;
}

export const AgentCard: React.FC<AgentCardProps> = ({ agent, onClick }) => {
  const getTypeIcon = () => {
    switch (agent.type) {
      case 'voice': return <Mic className="w-3 h-3 text-white" />;
      case 'iframe': return <Globe className="w-3 h-3 text-white" />;
      case 'api': return <Server className="w-3 h-3 text-white" />;
      default: return <MessageSquare className="w-3 h-3 text-white" />;
    }
  };

  const getTypeColor = () => {
    switch (agent.type) {
      case 'voice': return "bg-rose-500";
      case 'iframe': return "bg-indigo-500";
      case 'api': return "bg-slate-800";
      default: return "bg-blue-500";
    }
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{
        y: -8,
        transition: { duration: 0.4, ease: [0.16, 1, 0.3, 1] }
      }}
      className={cn(
        "relative flex flex-col h-full overflow-hidden cursor-pointer group",
        "bg-[var(--bg-card)] rounded-[40px] p-8",
        "border border-[var(--border-primary)] shadow-sm",
        "hover:shadow-xl hover:border-[var(--border-secondary)]",
        "transition-all duration-500",
        agent.status === 'draft' && "bg-[var(--bg-tertiary)] border-dashed"
      )}
      onClick={() => onClick(agent)}
    >
      {/* Subtle Background Glow on Hover */}
      <div className="absolute top-0 left-0 w-full h-1/2 bg-gradient-to-b from-[var(--bg-tertiary)]/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none" />

      <div className="relative z-10 flex flex-col h-full">
        <div className="flex justify-between items-start mb-8">
          <div className="relative">
            <div className="w-16 h-16 rounded-[22px] overflow-hidden bg-[var(--bg-card)] border border-[var(--border-primary)] shadow-sm flex items-center justify-center p-0 ring-4 ring-[var(--bg-tertiary)]/50">
              <ImageWithFallback src={agent.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${agent.name}`} alt={agent.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 ease-out" />
            </div>
            <div className={cn(
              "absolute -bottom-2 -right-2 w-7 h-7 rounded-full border-[3px] border-[var(--bg-card)] shadow-sm flex items-center justify-center",
              getTypeColor()
            )}>
              {getTypeIcon()}
            </div>
          </div>

          <div className="flex flex-col items-end">
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--bg-tertiary)] border border-[var(--border-primary)] group-hover:bg-[var(--bg-card)] group-hover:border-[var(--border-secondary)] transition-colors duration-300">
              <span className="text-[9px] font-bold text-[var(--text-muted)] uppercase tracking-[0.1em]">
                {(agent.model || 'GPT-4').split('/')[0]}
              </span>
            </div>
          </div>
        </div>

        <div className="mb-6">
          <h3 className="text-[22px] font-semibold text-[var(--text-primary)] tracking-tight leading-tight mb-2 group-hover:text-[var(--text-primary)] transition-colors">
            {agent.name}
          </h3>
          <p className="text-[14px] text-[var(--text-secondary)] font-normal leading-relaxed line-clamp-2 min-h-[40px]">
            {agent.description}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4 mb-8">
          <div className="space-y-1">
            <p className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-[0.15em]">Executions</p>
            <p className="text-[15px] font-medium text-[var(--text-primary)] tabular-nums">
              {(agent.tasksCompleted || 0).toLocaleString()}
            </p>
          </div>
          <div className="space-y-1">
            <p className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-[0.15em]">Last run</p>
            <p className="text-[15px] font-medium text-[var(--text-primary)] whitespace-nowrap tabular-nums">
              {agent.lastActive || 'Never'}
            </p>
          </div>
        </div>

        <div className="mt-auto pt-6 flex items-center justify-between border-t border-[var(--border-primary)] group-hover:border-[var(--border-secondary)] transition-colors">
          <div className="flex items-center gap-2">
            <div className={cn(
              "w-1.5 h-1.5 rounded-full",
              agent.status === 'running' ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.4)]" : "bg-[var(--text-muted)]"
            )} />
            <span className="text-[12px] font-medium text-[var(--text-muted)] capitalize">{agent.status || 'idle'}</span>
          </div>

          <div className="flex items-center gap-2 text-[var(--text-muted)] group-hover:text-[var(--text-primary)] transition-colors duration-300">
            <span className="text-[13px] font-semibold opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all duration-300">View details</span>
            <ArrowUpRight className="w-4 h-4" />
          </div>
        </div>
      </div>
    </motion.div>
  );
};