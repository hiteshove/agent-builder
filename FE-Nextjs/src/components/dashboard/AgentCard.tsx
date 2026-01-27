import React from 'react';
import { Mic, MessageSquare, Globe, Server,Gauge } from 'lucide-react';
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
      case 'chat': return <MessageSquare className="w-3 h-3 text-white" />;
      default: return <Gauge className="w-3 h-3 text-white" />;
    }
  };

  const getTypeColor = () => {
    switch (agent.type) {
      case 'voice': return "bg-rose-500";
      case 'iframe': return "bg-indigo-500";
      case 'api': return "bg-slate-800";
      case 'chat': return "bg-blue-500";
      default: return "bg-yellow-500";
    }
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{
        y: -4,
        transition: { duration: 0.3, ease: [0.16, 1, 0.3, 1] }
      }}
      className={cn(
        "relative flex items-center gap-4 overflow-hidden cursor-pointer group",
        "bg-[var(--bg-surface-variant)] rounded-[16px] px-5 py-4", // Match specific bg color from reference
        "border-none", // Remove border
        "hover:bg-[var(--bg-tertiary)] hover:shadow-[0_8px_20px_var(--shadow-color)]",
        "transition-all duration-300",
        agent.status === 'draft' && "bg-[var(--bg-tertiary)]/60 border-dashed border"
      )}
      onClick={() => onClick(agent)}
    >
      <div className="relative shrink-0">
        <div className="w-12 h-12 rounded-full overflow-hidden bg-[var(--bg-card)] shadow-sm flex items-center justify-center">
          <ImageWithFallback src={agent.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${agent.name}`} alt={agent.name} className="w-full h-full object-cover" />
        </div>
        <div className={cn(
          "absolute -bottom-1 -right-1 w-5 h-5 rounded-full border-[2px] border-[var(--bg-surface-variant)] group-hover:border-[var(--bg-tertiary)] transition-colors shadow-sm flex items-center justify-center",
          getTypeColor()
        )}>
          {getTypeIcon()}
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-center min-w-0 gap-0.5 ml-1">
        <div className="flex items-center justify-between gap-2 w-full">
          <h3 className="text-[15px] font-bold text-[var(--text-primary)] leading-none truncate tracking-tight">
            {agent.name}
          </h3>
          <span className="text-[11px] font-medium text-[var(--text-muted)] shrink-0 whitespace-nowrap opacity-70">
            {agent.lastActive || 'Never'}
          </span>
        </div>
        <div className="flex items-center justify-between gap-2 w-full mt-1">
          <p className="text-[13px] text-[var(--text-secondary)] font-medium leading-tight truncate opacity-80">
            {agent.description}
          </p>
        </div>
      </div>
    </motion.div>
  );
};
