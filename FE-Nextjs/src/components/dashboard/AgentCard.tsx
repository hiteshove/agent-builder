import React, { useState } from 'react';
import { Mic, MessageSquare, Globe, Server, Gauge, MoreVertical, Play, Square, Pencil, Trash2, Loader2, AlertTriangle, RotateCcw, BarChart3 } from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from "@/lib/utils";

import { Agent } from "@/types/api";
import { getQueuedAgentEtaLabel } from '@/lib/agent-contract';
import { ImageWithFallback } from '@/components/ui/image-with-fallback';
import { AgentAnalyticsDialog } from '@/components/agent/AgentAnalyticsDialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

interface AgentCardProps {
  agent: Agent;
  onClick: (agent: Agent) => void;
  onStartStop?: (agent: Agent) => void;
  onRetryCreation?: (agent: Agent, mode?: 'existing' | 'new') => void;
  onOpenWorkflowBuilder?: (agent: Agent) => void;
  onDelete?: (agent: Agent) => void;
}

export const AgentCard: React.FC<AgentCardProps> = ({ agent, onClick, onStartStop, onRetryCreation, onOpenWorkflowBuilder, onDelete }) => {
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isAnalyticsOpen, setIsAnalyticsOpen] = useState(false);
  const queuedEtaLabel = getQueuedAgentEtaLabel(agent);

  const isError = agent.status === 'error';
  const isQueued = agent.status === 'queued';
  const isRunning = agent.status === 'running';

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

  const handleStartStop = (e: React.MouseEvent) => {
    e.stopPropagation();
    onStartStop?.(agent);
  };

  const handleEditClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onOpenWorkflowBuilder?.(agent);
  };

  const handleDeleteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = () => {
    onDelete?.(agent);
    setIsDeleteDialogOpen(false);
  };

  const handleAnalyticsClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsAnalyticsOpen(true);
  };

  const handleCardClick = () => {
    // Block opening for error and queued agents
    if (isError || isQueued) return;
    onClick(agent);
  };

  return (
    <>
      <motion.div
        layout
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        whileHover={!isError && !isQueued ? {
          y: -4,
          transition: { duration: 0.3, ease: [0.16, 1, 0.3, 1] }
        } : undefined}
        className={cn(
          "relative flex items-center gap-4 overflow-hidden group",
          "bg-[var(--bg-surface-variant)] rounded-[16px] px-5 py-4",
          "border-none",
          isQueued ? "cursor-not-allowed opacity-75 ring-1 ring-[var(--accent-primary)]/20" :
            isError ? "cursor-not-allowed opacity-85 ring-1 ring-red-500/20" :
              "cursor-pointer hover:bg-[var(--bg-tertiary)] hover:shadow-[0_8px_20px_var(--shadow-color)]",
          "transition-all duration-300",
          agent.status === 'draft' && "bg-[var(--bg-tertiary)]/60 border-dashed border"
        )}
        onClick={handleCardClick}
      >
        {/* Error overlay banner */}
        {isError && (
          <div className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-red-500 via-red-400 to-red-500" />
        )}

        <div className="relative shrink-0">
          <div className="w-12 h-12 rounded-full overflow-hidden bg-[var(--bg-card)] shadow-sm flex items-center justify-center">
            <ImageWithFallback src={agent.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${agent.name}`} alt={agent.name} className="w-full h-full object-cover" />
          </div>
          {/* Status indicator - only show for running or paused */}
          {(isRunning || agent.status === 'paused' || isQueued || isError) && (
            <div className={cn(
              "absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-[2px] border-[var(--bg-surface-variant)] group-hover:border-[var(--bg-tertiary)] transition-colors",
              isRunning && "bg-green-500",
              agent.status === 'paused' && "bg-red-500",
              isQueued && "bg-amber-500",
              isError && "bg-red-600"
            )}>
              {(isRunning || isQueued) && (
                <span className={cn(
                  "absolute inset-0 rounded-full animate-ping opacity-75",
                  isRunning ? "bg-green-500" : "bg-amber-500"
                )} />
              )}
            </div>
          )}
          {/* Type badge */}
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
            <DropdownMenu>
              <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                <button
                  className="p-1 rounded-md hover:bg-[var(--bg-primary)] transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
                  aria-label="Agent actions"
                >
                  <MoreVertical className="w-4 h-4 text-[var(--text-muted)]" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent 
                align="end" 
                className="min-w-[160px] bg-[var(--bg-card)] border-[var(--border-secondary)] shadow-xl"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Start/Stop — only for non-error, non-queued agents */}
                {!isError && !isQueued && (
                  <DropdownMenuItem 
                    onClick={handleStartStop}
                    className="flex items-center gap-2 cursor-pointer text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)] focus:bg-[var(--bg-tertiary)]"
                  >
                    {isRunning ? (
                      <>
                        <Square className="w-4 h-4 text-red-500" />
                        <span>Stop</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4 text-green-500" />
                        <span>Start</span>
                      </>
                    )}
                  </DropdownMenuItem>
                )}

                {/* Analytics — only for non-error, non-queued */}
                {!isError && !isQueued && (
                  <DropdownMenuItem
                    onClick={handleAnalyticsClick}
                    className="flex items-center gap-2 cursor-pointer text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)] focus:bg-[var(--bg-tertiary)]"
                  >
                    <BarChart3 className="w-4 h-4 text-indigo-500" />
                    <span>Analytics</span>
                  </DropdownMenuItem>
                )}

                {/* Edit — for non-error agents */}
                {!isError && (
                  <DropdownMenuItem 
                    onClick={handleEditClick}
                    className="flex items-center gap-2 cursor-pointer text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)] focus:bg-[var(--bg-tertiary)]"
                  >
                    <Pencil className="w-4 h-4 text-blue-500" />
                    <span>Edit</span>
                  </DropdownMenuItem>
                )}

                {/* Edit & Retry — for error agents, opens WorkflowBuilder with prefilled data */}
                {isError && (
                  <DropdownMenuItem
                    onClick={handleEditClick}
                    className="flex items-center gap-2 cursor-pointer text-amber-600 hover:bg-amber-500/10 focus:bg-amber-500/10"
                  >
                    <Pencil className="w-4 h-4" />
                    <span>Edit & Retry</span>
                  </DropdownMenuItem>
                )}

                {/* Retry creation — for error agents */}
                {isError && (
                  <DropdownMenuItem
                    onClick={(e) => { e.stopPropagation(); onRetryCreation?.(agent, 'existing'); }}
                    className="flex items-center gap-2 cursor-pointer text-amber-600 hover:bg-amber-500/10 focus:bg-amber-500/10"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Retry creation</span>
                  </DropdownMenuItem>
                )}

                <DropdownMenuItem 
                  onClick={handleDeleteClick}
                  className="flex items-center gap-2 cursor-pointer text-red-500 hover:bg-red-500/10 focus:bg-red-500/10"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Delete</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          <div className="flex items-center justify-between gap-2 w-full mt-1">
            <p className="text-[13px] text-[var(--text-secondary)] font-medium leading-tight truncate opacity-80">
              {isQueued ? (
                <span className="flex flex-col gap-1">
                  <span className="flex items-center gap-1.5 text-amber-500 font-bold uppercase tracking-wider text-[10px]">
                    <Loader2 className="w-3 h-3 animate-spin" />
                    Creating agent...
                  </span>
                  {queuedEtaLabel && (
                    <span className="text-[11px] font-medium text-amber-600/90 normal-case tracking-normal">
                      ETA: {queuedEtaLabel}
                    </span>
                  )}
                </span>
              ) : isError ? (
                <span className="flex items-center gap-1.5 text-red-500 font-semibold text-[12px]">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Setup failed — tap Edit & Retry to fix
                </span>
              ) : agent.description}
            </p>
          </div>
        </div>
      </motion.div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent className="bg-[var(--bg-card)] border-[var(--border-secondary)]">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-[var(--text-primary)]">Delete Agent</AlertDialogTitle>
            <AlertDialogDescription className="text-[var(--text-muted)]">
              Are you sure you want to delete <strong className="text-[var(--text-primary)]">{agent.name}</strong>? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-[var(--border-primary)] text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)]">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              className="bg-red-500 text-white hover:bg-red-600"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Analytics Dialog */}
      <AgentAnalyticsDialog
        agent={agent}
        isOpen={isAnalyticsOpen}
        onClose={() => setIsAnalyticsOpen(false)}
      />
    </>
  );
};
