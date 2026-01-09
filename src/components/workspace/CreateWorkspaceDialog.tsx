import React, { useState } from 'react';
import { X, FolderOpen, Briefcase, Code, Users, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '@/lib/utils';

interface CreateWorkspaceDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (workspace: { name: string; icon: string; color: string }) => void;
}

const iconOptions = [
  { id: 'folder', Icon: FolderOpen, label: 'General' },
  { id: 'briefcase', Icon: Briefcase, label: 'Business' },
  { id: 'code', Icon: Code, label: 'Development' },
  { id: 'users', Icon: Users, label: 'Team' },
];

const colorOptions = [
  { id: 'emerald', value: '#10b981', label: 'Emerald' },
  { id: 'blue', value: '#3b82f6', label: 'Blue' },
  { id: 'violet', value: '#8b5cf6', label: 'Violet' },
  { id: 'rose', value: '#f43f5e', label: 'Rose' },
  { id: 'amber', value: '#f59e0b', label: 'Amber' },
  { id: 'cyan', value: '#06b6d4', label: 'Cyan' },
  { id: 'pink', value: '#ec4899', label: 'Pink' },
  { id: 'indigo', value: '#6366f1', label: 'Indigo' },
];

export const CreateWorkspaceDialog: React.FC<CreateWorkspaceDialogProps> = ({
  isOpen,
  onClose,
  onCreate,
}) => {
  const [name, setName] = useState('');
  const [selectedIcon, setSelectedIcon] = useState('folder');
  const [selectedColor, setSelectedColor] = useState('#10b981');

  const handleCreate = () => {
    if (name.trim()) {
      onCreate({
        name: name.trim(),
        icon: selectedIcon,
        color: selectedColor,
      });
      setName('');
      setSelectedIcon('folder');
      setSelectedColor('#10b981');
      onClose();
    }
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
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50"
            onClick={onClose}
          />

          {/* Dialog */}
          <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className={cn(
                "w-full max-w-[480px] bg-white rounded-[32px]",
                "shadow-[0_24px_60px_rgba(0,0,0,0.15)]",
                "overflow-hidden relative"
              )}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Background Gradient */}
              <div className="absolute inset-0 pointer-events-none overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-b from-zinc-50/50 to-transparent" />
              </div>

              {/* Header */}
              <div className="relative px-8 pt-8 pb-6 flex items-start justify-between">
                <div>
                  <h2 className="text-[28px] font-bold text-zinc-900 tracking-tight leading-none mb-2">
                    Create workspace
                  </h2>
                  <p className="text-[14px] text-zinc-500 leading-relaxed">
                    Organize your agents into dedicated workspaces
                  </p>
                </div>
                <button
                  onClick={onClose}
                  className="w-10 h-10 rounded-full bg-zinc-100 hover:bg-zinc-200 flex items-center justify-center transition-all active:scale-95"
                >
                  <X className="w-5 h-5 text-zinc-600" />
                </button>
              </div>

              {/* Content */}
              <div className="relative px-8 pb-8 space-y-6">
                {/* Workspace Name */}
                <div className="space-y-3">
                  <label className="text-[12px] font-bold text-zinc-700 uppercase tracking-[0.1em]">
                    Workspace name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
                    placeholder="e.g., Personal Projects"
                    className={cn(
                      "w-full px-6 py-4 rounded-[20px]",
                      "bg-zinc-50 border border-zinc-100",
                      "focus:bg-white focus:border-zinc-300 focus:ring-4 focus:ring-zinc-100",
                      "text-[15px] text-zinc-900 placeholder:text-zinc-400",
                      "transition-all outline-none"
                    )}
                    autoFocus
                  />
                </div>

                {/* Icon Selection */}
                <div className="space-y-3">
                  <label className="text-[12px] font-bold text-zinc-700 uppercase tracking-[0.1em]">
                    Icon
                  </label>
                  <div className="grid grid-cols-4 gap-3">
                    {iconOptions.map((option) => {
                      const isSelected = selectedIcon === option.id;
                      return (
                        <button
                          key={option.id}
                          onClick={() => setSelectedIcon(option.id)}
                          className={cn(
                            "flex flex-col items-center gap-2 p-4 rounded-[16px]",
                            "border-2 transition-all",
                            isSelected
                              ? "border-zinc-900 bg-zinc-50"
                              : "border-zinc-100 hover:border-zinc-200 hover:bg-zinc-50/50"
                          )}
                        >
                          <div 
                            className={cn(
                              "w-10 h-10 rounded-full flex items-center justify-center transition-all",
                              isSelected ? "scale-110" : ""
                            )}
                            style={{ 
                              backgroundColor: isSelected ? `${selectedColor}20` : '#f4f4f5' 
                            }}
                          >
                            <option.Icon 
                              className="w-5 h-5" 
                              style={{ color: isSelected ? selectedColor : '#71717a' }} 
                            />
                          </div>
                          <span className={cn(
                            "text-[11px] font-medium",
                            isSelected ? "text-zinc-900" : "text-zinc-500"
                          )}>
                            {option.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Color Selection */}
                <div className="space-y-3">
                  <label className="text-[12px] font-bold text-zinc-700 uppercase tracking-[0.1em]">
                    Color
                  </label>
                  <div className="grid grid-cols-8 gap-2">
                    {colorOptions.map((color) => {
                      const isSelected = selectedColor === color.value;
                      return (
                        <button
                          key={color.id}
                          onClick={() => setSelectedColor(color.value)}
                          className={cn(
                            "w-10 h-10 rounded-full transition-all relative",
                            isSelected && "ring-2 ring-offset-2 ring-zinc-900 scale-110"
                          )}
                          style={{ backgroundColor: color.value }}
                          title={color.label}
                        >
                          {isSelected && (
                            <motion.div
                              initial={{ scale: 0 }}
                              animate={{ scale: 1 }}
                              className="absolute inset-0 flex items-center justify-center"
                            >
                              <div className="w-4 h-4 rounded-full bg-white/90 flex items-center justify-center">
                                <div className="w-2 h-2 rounded-full bg-zinc-900" />
                              </div>
                            </motion.div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="relative px-8 pb-8 flex items-center gap-3">
                <button
                  onClick={onClose}
                  className={cn(
                    "flex-1 px-6 py-4 rounded-full",
                    "bg-zinc-100 hover:bg-zinc-200 text-zinc-900",
                    "text-[14px] font-semibold transition-all active:scale-98"
                  )}
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreate}
                  disabled={!name.trim()}
                  className={cn(
                    "flex-1 px-6 py-4 rounded-full",
                    "bg-[#0D0D15] hover:bg-zinc-800 text-white",
                    "text-[14px] font-semibold transition-all active:scale-98",
                    "shadow-xl shadow-black/10",
                    "disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-[#0D0D15]"
                  )}
                >
                  Create workspace
                </button>
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
};
