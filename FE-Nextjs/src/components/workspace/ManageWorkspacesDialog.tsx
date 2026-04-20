import React, { useState } from 'react';
import { X, Plus, Pencil, Trash2, FolderOpen, Briefcase, Code, Users as UsersIcon } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '@/lib/utils';
import type { Workspace } from '@/components/workspace/WorkspaceSelector';

interface ManageWorkspacesDialogProps {
  isOpen: boolean;
  onClose: () => void;
  workspaces: Workspace[];
  currentWorkspace: Workspace;
  onCreateWorkspace: (workspace: { name: string; icon: string; color: string }) => Promise<boolean>;
  onEditWorkspace?: (workspaceId: string, data: { name: string; color: string }) => Promise<boolean>;
  onDeleteWorkspace?: (workspaceId: string) => void;
  canCreateWorkspace?: boolean;
  canEditWorkspace?: boolean;
  canDeleteWorkspace?: boolean;
}

const iconMap = {
  folder: FolderOpen,
  briefcase: Briefcase,
  code: Code,
  users: UsersIcon,
};

const colorOptions = [
  { id: 'indigo', value: '#6366f1' },
  { id: 'violet', value: '#8b5cf6' },
  { id: 'pink', value: '#ec4899' },
  { id: 'amber', value: '#f59e0b' },
  { id: 'emerald', value: '#10b981' },
  { id: 'cyan', value: '#06b6d4' },
  { id: 'red', value: '#ef4444' },
  { id: 'orange', value: '#f97316' },
  { id: 'lime', value: '#84cc16' },
  { id: 'teal', value: '#14b8a6' },
];

export const ManageWorkspacesDialog: React.FC<ManageWorkspacesDialogProps> = ({
  isOpen,
  onClose,
  workspaces,
  currentWorkspace,
  onCreateWorkspace,
  onEditWorkspace,
  onDeleteWorkspace,
  canCreateWorkspace = true,
  canEditWorkspace = true,
  canDeleteWorkspace = true,
}) => {
  const [isCreating, setIsCreating] = useState(false);
  const [newWorkspaceName, setNewWorkspaceName] = useState('');
  const [selectedColor, setSelectedColor] = useState('#6366f1');
  
  // Edit state
  const [editingWorkspaceId, setEditingWorkspaceId] = useState<string | null>(null);
  const [editWorkspaceName, setEditWorkspaceName] = useState('');
  const [editWorkspaceColor, setEditWorkspaceColor] = useState('');
  
  // Submission state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Delete confirmation state
  const [deletingWorkspaceId, setDeletingWorkspaceId] = useState<string | null>(null);

  const handleCreate = async () => {
    if (!canCreateWorkspace || isSubmitting) {
      return;
    }

    if (newWorkspaceName.trim()) {
      setIsSubmitting(true);
      setError(null);
      const success = await onCreateWorkspace({
        name: newWorkspaceName.trim(),
        icon: 'folder',
        color: selectedColor,
      });
      
      setIsSubmitting(false);
      
      if (success) {
        setNewWorkspaceName('');
        setSelectedColor('#6366f1');
        setIsCreating(false);
        setError(null);
      } else {
        setError("Failed to create workspace. Please check the details and try again.");
      }
    }
  };

  const handleCancel = () => {
    setNewWorkspaceName('');
    setSelectedColor('#6366f1');
    setIsCreating(false);
  };

  const handleClose = () => {
    handleCancel();
    setEditingWorkspaceId(null);
    setDeletingWorkspaceId(null);
    onClose();
  };
  
  const handleStartEdit = (workspace: Workspace) => {
    if (!canEditWorkspace) {
      return;
    }

    setEditingWorkspaceId(workspace.id);
    setEditWorkspaceName(workspace.name);
    setEditWorkspaceColor(workspace.color);
    setIsCreating(false);
    setError(null);
  };
  
  const handleSaveEdit = async () => {
    if (!canEditWorkspace || isSubmitting) {
      return;
    }

    if (editingWorkspaceId && editWorkspaceName.trim()) {
      setIsSubmitting(true);
      setError(null);
      const success = await onEditWorkspace?.(editingWorkspaceId, {
        name: editWorkspaceName.trim(),
        color: editWorkspaceColor,
      });
      
      setIsSubmitting(false);

      if (success) {
        setEditingWorkspaceId(null);
        setEditWorkspaceName('');
        setEditWorkspaceColor('');
        setError(null);
      } else {
        setError("Failed to update workspace. Please try again.");
      }
    }
  };
  
  const handleCancelEdit = () => {
    setEditingWorkspaceId(null);
    setEditWorkspaceName('');
    setEditWorkspaceColor('');
  };
  
  const handleDelete = (workspaceId: string) => {
    if (!canDeleteWorkspace) {
      return;
    }

    onDeleteWorkspace?.(workspaceId);
    setDeletingWorkspaceId(null);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
            onClick={handleClose}
          />

          {/* Dialog */}
          <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className={cn(
                "w-full max-w-[672px] bg-[#0A0A0F] rounded-3xl",
                "shadow-2xl border border-white/10",
                "overflow-hidden relative"
              )}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Background Gradient Effects */}
              <div className="absolute inset-0 pointer-events-none overflow-hidden opacity-40">
                <div className="absolute top-0 left-0 w-full h-48 bg-gradient-to-b from-emerald-500/5 via-transparent to-transparent blur-3xl" />
                <div className="absolute top-0 right-0 w-96 h-48 bg-gradient-to-l from-indigo-500/5 via-transparent to-transparent blur-3xl" />
              </div>

              {/* Header */}
              <div className="relative px-8 py-8 flex items-start justify-between border-b border-white/5">
                <div>
                  <h2 className="text-2xl font-bold text-white tracking-tight leading-tight mb-1">
                    Manage workspaces
                  </h2>
                  <p className="text-sm text-zinc-400 leading-relaxed">
                    Organize your agents across different workspaces
                  </p>
                </div>
                <button
                  onClick={handleClose}
                  className="w-10 h-10 rounded-2xl bg-white/5 hover:bg-white/10 flex items-center justify-center transition-all active:scale-95"
                >
                  <X className="w-5 h-5 text-zinc-400" />
                </button>
              </div>

              {/* Content */}
              <div className="relative px-8 py-8 space-y-6 max-h-[calc(100vh-200px)] overflow-y-auto">
                {/* New Workspace Section */}
                <AnimatePresence mode="wait">
                  {canCreateWorkspace && isCreating ? (
                    <motion.div
                      key="create-form"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className={cn(
                        "p-6 rounded-2xl",
                        "bg-white/5 border border-white/10",
                        "space-y-4"
                      )}
                    >
                      {/* Workspace Name */}
                      <div className="space-y-2">
                        <label className="text-sm text-zinc-300">
                          Workspace name
                        </label>
                        <input
                          type="text"
                          value={newWorkspaceName}
                          onChange={(e) => setNewWorkspaceName(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
                          placeholder="e.g., Marketing Team"
                          className={cn(
                            "w-full px-4 py-3 rounded-2xl",
                            "bg-[#0A0A0F] border border-white/10",
                            "focus:border-white/20 focus:ring-0",
                            "text-base text-white placeholder:text-zinc-500",
                            "transition-all outline-none"
                          )}
                          autoFocus
                        />
                      </div>

                      {/* Color Selection */}
                      <div className="space-y-3">
                        <label className="text-sm text-zinc-300">
                          Color
                        </label>
                        <div className="flex gap-2">
                          {colorOptions.map((color) => {
                            const isSelected = selectedColor === color.value;
                            return (
                              <button
                                key={color.id}
                                onClick={() => setSelectedColor(color.value)}
                                className={cn(
                                  "w-10 h-10 rounded-2xl transition-all shadow-lg",
                                  isSelected && "ring-2 ring-white ring-offset-2 ring-offset-[#0A0A0F]"
                                )}
                                style={{ backgroundColor: color.value }}
                              />
                            );
                          })}
                        </div>
                      </div>

                      {/* Error Message */}
                      {error && (
                        <div className="text-xs text-red-500 bg-red-500/10 border border-red-500/20 px-4 py-2 rounded-xl">
                          {error}
                        </div>
                      )}

                      {/* Action Buttons */}
                      <div className="flex gap-3 pt-2">
                        <button
                          onClick={handleCreate}
                          className={cn(
                            "flex-1 px-6 py-3 rounded-2xl",
                            "text-base font-bold transition-all flex items-center justify-center",
                            newWorkspaceName.trim() && !isSubmitting
                              ? "bg-white text-zinc-950 hover:bg-zinc-100"
                              : "bg-white/50 text-zinc-950/50 cursor-not-allowed"
                          )}
                        >
                          {isSubmitting ? (
                            <div className="w-5 h-5 border-2 border-zinc-950/20 border-t-zinc-950 rounded-full animate-spin" />
                          ) : (
                            "Create workspace"
                          )}
                        </button>
                        <button
                          onClick={handleCancel}
                          className={cn(
                            "px-6 py-3 rounded-2xl",
                            "bg-white/5 text-white hover:bg-white/10",
                            "text-base font-normal transition-all"
                          )}
                        >
                          Cancel
                        </button>
                      </div>
                    </motion.div>
                  ) : canCreateWorkspace ? (
                    <motion.button
                      key="create-button"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      onClick={() => setIsCreating(true)}
                      className={cn(
                        "w-full flex items-center gap-4 pl-5 py-5 rounded-2xl",
                        "border border-white/10",
                        "hover:bg-white/5 hover:border-white/20",
                        "transition-all duration-200 group text-left"
                      )}
                    >
                      <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center shrink-0 group-hover:bg-white/10 transition-all">
                        <Plus className="w-6 h-6 text-zinc-400 group-hover:text-white transition-colors" />
                      </div>
                      <div className="flex flex-col">
                        <span className="text-base font-bold text-white mb-0.5">
                          New workspace
                        </span>
                        <span className="text-sm text-zinc-400">
                          Create a new workspace for your agents
                        </span>
                      </div>
                    </motion.button>
                  ) : (
                    <div
                      className={cn(
                        "w-full rounded-2xl border border-white/10 bg-white/5 px-5 py-4",
                        "text-sm text-zinc-400"
                      )}
                    >
                      You do not have permission to create workspaces.
                    </div>
                  )}
                </AnimatePresence>

                {/* Your Workspaces Section */}
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-zinc-400 uppercase tracking-widest px-2">
                    Your workspaces
                  </h3>

                  <div className="space-y-3">
                    {workspaces.map((workspace) => {
                      const WorkspaceIcon = iconMap[workspace.icon];
                      const isActive = workspace.id === currentWorkspace.id;
                      const isEditing = editingWorkspaceId === workspace.id;
                      const isDeleting = deletingWorkspaceId === workspace.id;

                      return (
                        <div
                          key={workspace.id}
                          className={cn(
                            "rounded-2xl transition-all duration-200",
                            isActive
                              ? "bg-white/10 border border-white/20"
                              : "bg-white/5 border border-white/10"
                          )}
                        >
                          {isEditing ? (
                            // Edit Form
                            <div className="p-5 space-y-4">
                              <div className="space-y-2">
                                <label className="text-sm text-zinc-300">
                                  Workspace name
                                </label>
                                <input
                                  type="text"
                                  value={editWorkspaceName}
                                  onChange={(e) => setEditWorkspaceName(e.target.value)}
                                  onKeyDown={(e) => e.key === 'Enter' && handleSaveEdit()}
                                  className={cn(
                                    "w-full px-4 py-3 rounded-2xl",
                                    "bg-[#0A0A0F] border border-white/10",
                                    "focus:border-white/20 focus:ring-0",
                                    "text-base text-white placeholder:text-zinc-500",
                                    "transition-all outline-none"
                                  )}
                                  autoFocus
                                />
                              </div>

                              <div className="space-y-3">
                                <label className="text-sm text-zinc-300">
                                  Color
                                </label>
                                <div className="flex gap-2">
                                  {colorOptions.map((color) => {
                                    const isSelected = editWorkspaceColor === color.value;
                                    return (
                                      <button
                                        key={color.id}
                                        onClick={() => setEditWorkspaceColor(color.value)}
                                        className={cn(
                                          "w-10 h-10 rounded-2xl transition-all shadow-lg",
                                          isSelected && "ring-2 ring-white ring-offset-2 ring-offset-[#0A0A0F]"
                                        )}
                                        style={{ backgroundColor: color.value }}
                                      />
                                    );
                                  })}
                                </div>
                              </div>

                              {/* Error Message */}
                              {error && (
                                <div className="text-xs text-red-500 bg-red-500/10 border border-red-500/20 px-4 py-2 rounded-xl">
                                  {error}
                                </div>
                              )}

                              <div className="flex gap-3 pt-2">
                                <button
                                  onClick={handleSaveEdit}
                                  className={cn(
                                    "flex-1 px-6 py-3 rounded-2xl",
                                    "text-base font-bold transition-all flex items-center justify-center",
                                    editWorkspaceName.trim() && !isSubmitting
                                      ? "bg-white text-zinc-950 hover:bg-zinc-100"
                                      : "bg-white/50 text-zinc-950/50 cursor-not-allowed"
                                  )}
                                >
                                  {isSubmitting ? (
                                    <div className="w-5 h-5 border-2 border-zinc-950/20 border-t-zinc-950 rounded-full animate-spin" />
                                  ) : (
                                    "Save changes"
                                  )}
                                </button>
                                <button
                                  onClick={handleCancelEdit}
                                  className={cn(
                                    "px-6 py-3 rounded-2xl",
                                    "bg-white/5 text-white hover:bg-white/10",
                                    "text-base font-normal transition-all"
                                  )}
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          ) : isDeleting ? (
                            // Delete Confirmation
                            <div className="p-5">
                              <div className="flex items-center gap-4 mb-4">
                                <div
                                  className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-lg"
                                  style={{ backgroundColor: workspace.color }}
                                >
                                  <WorkspaceIcon className="w-6 h-6 text-white" />
                                </div>
                                <div className="flex-1">
                                  <p className="text-white font-bold mb-1">Delete {workspace.name}?</p>
                                  <p className="text-sm text-zinc-400">This action cannot be undone.</p>
                                </div>
                              </div>
                              <div className="flex gap-3">
                                <button
                                  onClick={() => handleDelete(workspace.id)}
                                  className="flex-1 px-6 py-3 rounded-2xl bg-red-500 text-white font-bold hover:bg-red-600 transition-all"
                                >
                                  Delete workspace
                                </button>
                                <button
                                  onClick={() => setDeletingWorkspaceId(null)}
                                  className="px-6 py-3 rounded-2xl bg-white/5 text-white hover:bg-white/10 transition-all"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          ) : (
                            // Normal View
                            <div className="flex items-center gap-4 px-5 py-5">
                              {/* Workspace Icon */}
                              <div
                                className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-lg"
                                style={{ backgroundColor: workspace.color }}
                              >
                                <WorkspaceIcon className="w-6 h-6 text-white" />
                              </div>

                              {/* Workspace Info */}
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-0.5">
                                  <span className="text-base font-bold text-white truncate">
                                    {workspace.name}
                                  </span>
                                  {isActive && (
                                    <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-500 rounded-full">
                                      Active
                                    </span>
                                  )}
                                </div>
                                <span className="text-sm text-zinc-400">
                                  {workspace.agentCount} {workspace.agentCount === 1 ? 'agent' : 'agents'}
                                </span>
                              </div>

                              {/* Action Buttons */}
                              {(canEditWorkspace || canDeleteWorkspace) && (
                                <div className="flex items-center gap-2 shrink-0">
                                  {canEditWorkspace && (
                                    <button
                                      onClick={() => handleStartEdit(workspace)}
                                      className="w-9 h-9 rounded-[10px] bg-white/5 hover:bg-white/10 flex items-center justify-center transition-all"
                                      title="Edit workspace"
                                    >
                                      <Pencil className="w-4 h-4 text-zinc-400" />
                                    </button>
                                  )}
                                  {canDeleteWorkspace && (
                                    <button
                                      onClick={() => setDeletingWorkspaceId(workspace.id)}
                                      className="w-9 h-9 rounded-[10px] bg-red-500/10 hover:bg-red-500/20 flex items-center justify-center transition-all"
                                      title="Delete workspace"
                                    >
                                      <Trash2 className="w-4 h-4 text-red-400" />
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
};
