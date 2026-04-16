import React, { useState } from 'react';
import { Mic, MessageSquare, Globe, Server, Gauge, MoreVertical, Play, Square, Pencil, Trash2, Loader2, AlertTriangle, RotateCcw } from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from "@/lib/utils";

import { Agent } from "@/types/api";
import { getQueuedAgentEtaLabel } from '@/lib/agent-contract';
import { ImageWithFallback } from '@/components/ui/image-with-fallback';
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
  onEdit?: (agent: Agent, data: { name: string; description: string }) => void;
  onDelete?: (agent: Agent) => void;
}

export const AgentCard: React.FC<AgentCardProps> = ({ agent, onClick, onStartStop, onRetryCreation, onEdit, onDelete }) => {
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [editName, setEditName] = useState(agent.name);
  const [editDescription, setEditDescription] = useState(agent.description);
  const queuedEtaLabel = getQueuedAgentEtaLabel(agent);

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

  const isRunning = agent.status === 'running';

  const handleStartStop = (e: React.MouseEvent) => {
    e.stopPropagation();
    onStartStop?.(agent);
  };

  const handleEditClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setEditName(agent.name);
    setEditDescription(agent.description);
    setIsEditModalOpen(true);
  };

  const handleRetryClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onRetryCreation?.(agent, 'existing');
  };

  const handleEditSave = () => {
    onEdit?.(agent, { name: editName, description: editDescription });
    setIsEditModalOpen(false);
  };

  const handleDeleteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = () => {
    onDelete?.(agent);
    setIsDeleteDialogOpen(false);
  };

  return (
    <>
      <motion.div
        layout
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        whileHover={{
          y: -4,
          transition: { duration: 0.3, ease: [0.16, 1, 0.3, 1] }
        }}
        className={cn(
          "relative flex items-center gap-4 overflow-hidden group",
          "bg-[var(--bg-surface-variant)] rounded-[16px] px-5 py-4",
          "border-none",
          agent.status === 'queued' ? "cursor-not-allowed opacity-75 ring-1 ring-[var(--accent-primary)]/20" : "cursor-pointer hover:bg-[var(--bg-tertiary)] hover:shadow-[0_8px_20px_var(--shadow-color)]",
          "transition-all duration-300",
          agent.status === 'draft' && "bg-[var(--bg-tertiary)]/60 border-dashed border"
        )}
        onClick={() => agent.status !== 'queued' && onClick(agent)}
      >
        <div className="relative shrink-0">
          <div className="w-12 h-12 rounded-full overflow-hidden bg-[var(--bg-card)] shadow-sm flex items-center justify-center">
            <ImageWithFallback src={agent.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${agent.name}`} alt={agent.name} className="w-full h-full object-cover" />
          </div>
          {/* Status indicator - only show for running or paused */}
          {(isRunning || agent.status === 'paused' || agent.status === 'queued' || agent.status === 'error') && (
            <div className={cn(
              "absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-[2px] border-[var(--bg-surface-variant)] group-hover:border-[var(--bg-tertiary)] transition-colors",
              isRunning && "bg-green-500",
              agent.status === 'paused' && "bg-red-500",
              agent.status === 'queued' && "bg-amber-500",
              agent.status === 'error' && "bg-red-600"
            )}>
              {(isRunning || agent.status === 'queued') && (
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
                className="min-w-[140px] bg-[var(--bg-card)] border-[var(--border-secondary)] shadow-xl"
                onClick={(e) => e.stopPropagation()}
              >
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
                <DropdownMenuItem 
                  onClick={handleEditClick}
                  className="flex items-center gap-2 cursor-pointer text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)] focus:bg-[var(--bg-tertiary)]"
                >
                  <Pencil className="w-4 h-4 text-blue-500" />
                  <span>Edit</span>
                </DropdownMenuItem>
                {agent.status === 'error' && (
                  <DropdownMenuItem
                    onClick={handleRetryClick}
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
              {agent.status === 'queued' ? (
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
              ) : agent.status === 'error' ? (
                <span className="flex items-center gap-1.5 text-red-500 font-semibold text-[12px]">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  {agent.description || 'Agent setup failed. Check files/services and retry.'}
                </span>
              ) : agent.description}
            </p>
          </div>
        </div>
      </motion.div>

      {/* Edit Modal */}
      <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
        <DialogContent className="bg-[var(--bg-card)] border-[var(--border-secondary)] text-[var(--text-primary)]">
          <DialogHeader>
            <DialogTitle className="text-[var(--text-primary)]">Edit Agent</DialogTitle>
            <DialogDescription className="text-[var(--text-muted)]">
              Update the agent name and description.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label htmlFor="agent-name" className="text-sm font-medium text-[var(--text-secondary)]">
                Agent Name
              </label>
              <input
                id="agent-name"
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[var(--bg-primary)] border border-[var(--border-primary)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)] focus:border-transparent transition-all"
                placeholder="Enter agent name"
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="agent-description" className="text-sm font-medium text-[var(--text-secondary)]">
                Description
              </label>
              <textarea
                id="agent-description"
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                rows={3}
                className="w-full px-3 py-2 rounded-lg bg-[var(--bg-primary)] border border-[var(--border-primary)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)] focus:border-transparent transition-all resize-none"
                placeholder="Enter agent description"
              />
            </div>
          </div>
          <DialogFooter>
            {agent.status === 'error' && (
              <>
                <button
                  onClick={() => {
                    setIsEditModalOpen(false);
                    onRetryCreation?.(agent, 'existing');
                  }}
                  className="px-4 py-2 rounded-lg text-amber-700 bg-amber-100 hover:bg-amber-200 transition-colors"
                >
                  Retry with existing files
                </button>
                <button
                  onClick={() => {
                    setIsEditModalOpen(false);
                    onRetryCreation?.(agent, 'new');
                  }}
                  className="px-4 py-2 rounded-lg text-[var(--text-inverse)] bg-[var(--accent-primary)] hover:opacity-90 transition-colors"
                >
                  Retry with new files
                </button>
              </>
            )}
            <button
              onClick={() => setIsEditModalOpen(false)}
              className="px-4 py-2 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)] transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleEditSave}
              className="px-4 py-2 rounded-lg bg-[var(--accent-primary)] text-[var(--text-inverse)] hover:bg-[var(--accent-primary-hover)] transition-colors"
            >
              Save Changes
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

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
    </>
  );
};
