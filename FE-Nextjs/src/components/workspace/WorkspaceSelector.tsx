import React, { useState } from 'react';
import { ChevronDown, Plus, Check, FolderOpen, Briefcase, Code, Users } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '@/lib/utils';

export interface Workspace {
  id: string;
  name: string;
  icon: 'folder' | 'briefcase' | 'code' | 'users';
  color: string;
  agentCount: number;
}

interface WorkspaceSelectorProps {
  workspaces: Workspace[];
  currentWorkspace: Workspace;
  onSelectWorkspace: (workspace: Workspace) => void;
  onCreateWorkspace: () => void;
}

const iconMap = {
  folder: FolderOpen,
  briefcase: Briefcase,
  code: Code,
  users: Users,
};

export const WorkspaceSelector: React.FC<WorkspaceSelectorProps> = ({
  workspaces,
  currentWorkspace,
  onSelectWorkspace,
  onCreateWorkspace,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const Icon = iconMap[currentWorkspace?.icon ?? 'folder'];

  return (
    <div className="relative">
      {/* Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          "flex items-center gap-3 px-6 h-[48px] rounded-full bg-white border border-zinc-100/80",
          "hover:border-zinc-200 hover:shadow-[0_4px_20px_rgba(0,0,0,0.02)]",
          "transition-all duration-300 active:scale-98",
          isOpen && "border-zinc-200 shadow-[0_4px_20px_rgba(0,0,0,0.02)] ring-1 ring-zinc-100"
        )}
      >
        <div 
          className="w-8 h-8 rounded-full flex items-center justify-center"
          style={{ backgroundColor: `${currentWorkspace?.color}15` }}
        >
          <Icon className="w-4 h-4" style={{ color: currentWorkspace?.color }} />
        </div>
        <div className="flex flex-col items-start min-w-[140px]">
          <span className="text-[13px] font-semibold text-zinc-900 leading-none mb-1">
            {currentWorkspace?.name}
          </span>
          <span className="text-[11px] text-zinc-400 leading-none">
            {currentWorkspace?.agentCount} {currentWorkspace?.agentCount === 1 ? 'agent' : 'agents'}
          </span>
        </div>
        <ChevronDown 
          className={cn(
            "w-4 h-4 text-zinc-400 transition-transform duration-300 ml-2",
            isOpen && "rotate-180"
          )} 
        />
      </button>

      {/* Dropdown Menu */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop */}
            <div 
              className="fixed inset-0 z-40" 
              onClick={() => setIsOpen(false)}
            />
            
            {/* Dropdown Panel */}
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.95 }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className={cn(
                "absolute top-full left-0 mt-2 w-[280px] z-50",
                "bg-white/95 backdrop-blur-xl border border-zinc-100",
                "rounded-[24px] shadow-[0_24px_48px_rgba(0,0,0,0.08)]",
                "overflow-hidden"
              )}
            >
              {/* Header */}
              <div className="px-4 py-3 border-b border-zinc-50">
                <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-[0.15em]">
                  Switch workspace
                </p>
              </div>

              {/* Workspace List */}
              <div className="p-2 max-h-[320px] overflow-y-auto custom-scrollbar">
                {workspaces.map((workspace) => {
                  const WorkspaceIcon = iconMap[workspace.icon];
                  const isActive = workspace.id === currentWorkspace.id;
                  
                  return (
                    <button
                      key={workspace.id}
                      onClick={() => {
                        onSelectWorkspace(workspace);
                        setIsOpen(false);
                      }}
                      className={cn(
                        "w-full flex items-center gap-3 px-3 py-3 rounded-[16px]",
                        "transition-all duration-200 group relative",
                        isActive 
                          ? "bg-zinc-50" 
                          : "hover:bg-zinc-50/50"
                      )}
                    >
                      <div 
                        className={cn(
                          "w-10 h-10 rounded-full flex items-center justify-center shrink-0",
                          "transition-all duration-200"
                        )}
                        style={{ backgroundColor: `${workspace.color}${isActive ? '20' : '15'}` }}
                      >
                        <WorkspaceIcon 
                          className="w-5 h-5" 
                          style={{ color: workspace.color }} 
                        />
                      </div>
                      
                      <div className="flex-1 flex flex-col items-start min-w-0">
                        <span className={cn(
                          "text-[14px] font-semibold leading-none mb-1.5 truncate w-full text-left",
                          isActive ? "text-zinc-900" : "text-zinc-700"
                        )}>
                          {workspace.name}
                        </span>
                        <span className="text-[11px] text-zinc-400 leading-none">
                          {workspace.agentCount} {workspace.agentCount === 1 ? 'agent' : 'agents'}
                        </span>
                      </div>
                      
                      {isActive && (
                        <motion.div
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          className="shrink-0"
                        >
                          <div className="w-6 h-6 rounded-full bg-emerald-500 flex items-center justify-center">
                            <Check className="w-3.5 h-3.5 text-white" />
                          </div>
                        </motion.div>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Create New Workspace */}
              <div className="p-2 border-t border-zinc-50">
                <button
                  onClick={() => {
                    onCreateWorkspace();
                    setIsOpen(false);
                  }}
                  className={cn(
                    "w-full flex items-center gap-3 px-3 py-3 rounded-[16px]",
                    "bg-gradient-to-r from-zinc-50/50 to-transparent hover:from-zinc-50",
                    "border border-dashed border-zinc-200 hover:border-zinc-300",
                    "transition-all duration-200 group"
                  )}
                >
                  <div className="w-10 h-10 rounded-full bg-zinc-100 flex items-center justify-center shrink-0 group-hover:bg-zinc-900 group-hover:scale-110 transition-all">
                    <Plus className="w-5 h-5 text-zinc-400 group-hover:text-white transition-colors" />
                  </div>
                  <span className="text-[14px] font-semibold text-zinc-700 group-hover:text-zinc-900 transition-colors">
                    Create new workspace
                  </span>
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};
