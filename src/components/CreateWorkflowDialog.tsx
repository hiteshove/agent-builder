import React, { useState } from 'react';
import { X, GitBranch, Sparkles, Workflow, Zap } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '@/lib/utils';

interface CreateWorkflowDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (workflowData: { name: string; description: string; color: string; template?: string }) => void;
  editData?: { id: string; name: string; description: string; color: string } | null;
}

const workflowColors = [
  { name: 'Emerald', value: '#10b981' },
  { name: 'Blue', value: '#3b82f6' },
  { name: 'Purple', value: '#8b5cf6' },
  { name: 'Pink', value: '#ec4899' },
  { name: 'Orange', value: '#f59e0b' },
  { name: 'Red', value: '#ef4444' },
  { name: 'Teal', value: '#14b8a6' },
  { name: 'Indigo', value: '#6366f1' },
];

const workflowTemplates = [
  {
    id: 'blank',
    name: 'Blank workflow',
    description: 'Start from scratch with an empty canvas',
    icon: GitBranch,
    color: '#6366f1',
  },
  {
    id: 'customer-onboarding',
    name: 'Customer onboarding',
    description: 'Welcome sequence for new customers',
    icon: Sparkles,
    color: '#10b981',
  },
  {
    id: 'lead-qualification',
    name: 'Lead qualification',
    description: 'Automated lead scoring and routing',
    icon: Zap,
    color: '#3b82f6',
  },
  {
    id: 'content-review',
    name: 'Content review',
    description: 'Multi-stage approval process',
    icon: Workflow,
    color: '#f59e0b',
  },
];

export const CreateWorkflowDialog: React.FC<CreateWorkflowDialogProps> = ({
  isOpen,
  onClose,
  onCreate,
  editData,
}) => {
  const [step, setStep] = useState<'template' | 'details'>(editData ? 'details' : 'template');
  const [selectedTemplate, setSelectedTemplate] = useState(workflowTemplates[0]);
  const [name, setName] = useState(editData?.name || '');
  const [description, setDescription] = useState(editData?.description || '');
  const [selectedColor, setSelectedColor] = useState(editData?.color || workflowColors[0].value);

  // Reset form when editData changes
  React.useEffect(() => {
    if (editData) {
      setName(editData.name);
      setDescription(editData.description);
      setSelectedColor(editData.color);
      setStep('details');
    } else {
      setName('');
      setDescription('');
      setSelectedColor(workflowColors[0].value);
      setStep('template');
    }
  }, [editData, isOpen]);

  const handleCreate = () => {
    if (!name.trim()) return;

    onCreate({
      name: name.trim(),
      description: description.trim(),
      color: selectedColor,
      template: editData ? undefined : selectedTemplate.id,
    });

    // Reset form
    setStep('template');
    setName('');
    setDescription('');
    setSelectedColor(workflowColors[0].value);
    setSelectedTemplate(workflowTemplates[0]);
    onClose();
  };

  const handleTemplateSelect = (template: typeof workflowTemplates[0]) => {
    setSelectedTemplate(template);
    setSelectedColor(template.color);
    setStep('details');
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
          />

          {/* Dialog */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden">
              {/* Header */}
              <div className="flex items-center justify-between px-6 py-5 border-b border-black/5">
                <div>
                  <h2 className="text-xl font-semibold text-zinc-900">
                    {editData ? 'Edit workflow' : step === 'template' ? 'Choose a template' : 'Workflow details'}
                  </h2>
                  <p className="text-sm text-zinc-500 mt-0.5">
                    {editData
                      ? 'Update your workflow settings'
                      : step === 'template'
                        ? 'Start with a pre-built template or create from scratch'
                        : 'Configure your new workflow'}
                  </p>
                </div>
                <button
                  onClick={onClose}
                  className="w-8 h-8 rounded-lg hover:bg-zinc-100 flex items-center justify-center transition-colors"
                >
                  <X className="w-5 h-5 text-zinc-600" />
                </button>
              </div>

              {/* Content */}
              <div className="p-6">
                <AnimatePresence mode="wait">
                  {step === 'template' ? (
                    <motion.div
                      key="template"
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 20 }}
                      className="grid grid-cols-2 gap-4"
                    >
                      {workflowTemplates.map((template) => {
                        const Icon = template.icon;
                        return (
                          <button
                            key={template.id}
                            onClick={() => handleTemplateSelect(template)}
                            className={cn(
                              "group relative p-6 rounded-2xl border-2 transition-all duration-200 text-left",
                              "hover:border-black/20 hover:shadow-md",
                              selectedTemplate.id === template.id
                                ? "border-black/20 bg-zinc-50"
                                : "border-black/5 bg-white"
                            )}
                          >
                            <div
                              className="w-12 h-12 rounded-xl flex items-center justify-center mb-4"
                              style={{ backgroundColor: `${template.color}20` }}
                            >
                              <Icon className="w-6 h-6" style={{ color: template.color }} />
                            </div>
                            <h3 className="text-base font-semibold text-zinc-900 mb-1">
                              {template.name}
                            </h3>
                            <p className="text-sm text-zinc-500 line-clamp-2">
                              {template.description}
                            </p>
                          </button>
                        );
                      })}
                    </motion.div>
                  ) : (
                    <motion.div
                      key="details"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      className="space-y-6"
                    >
                      {/* Name Input */}
                      <div>
                        <label className="block text-sm font-medium text-zinc-900 mb-2">
                          Workflow name
                        </label>
                        <input
                          type="text"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="e.g., Customer onboarding flow"
                          className="w-full px-4 py-3 rounded-xl border border-black/10 focus:border-black/20 focus:outline-none focus:ring-2 focus:ring-black/5 transition-all text-sm"
                          autoFocus
                        />
                      </div>

                      {/* Description Input */}
                      <div>
                        <label className="block text-sm font-medium text-zinc-900 mb-2">
                          Description
                        </label>
                        <textarea
                          value={description}
                          onChange={(e) => setDescription(e.target.value)}
                          placeholder="What does this workflow do?"
                          rows={3}
                          className="w-full px-4 py-3 rounded-xl border border-black/10 focus:border-black/20 focus:outline-none focus:ring-2 focus:ring-black/5 transition-all text-sm resize-none"
                        />
                      </div>

                      {/* Color Picker */}
                      <div>
                        <label className="block text-sm font-medium text-zinc-900 mb-3">
                          Color
                        </label>
                        <div className="flex items-center gap-3">
                          {workflowColors.map((color) => (
                            <button
                              key={color.value}
                              onClick={() => setSelectedColor(color.value)}
                              className={cn(
                                "w-10 h-10 rounded-full transition-all duration-200",
                                selectedColor === color.value
                                  ? "ring-2 ring-offset-2 ring-black/20 scale-110"
                                  : "hover:scale-105"
                              )}
                              style={{ backgroundColor: color.value }}
                              title={color.name}
                            />
                          ))}
                        </div>
                      </div>

                      {/* Template Preview */}
                      <div className="pt-4 border-t border-black/5">
                        <p className="text-xs text-zinc-500 mb-3">Template</p>
                        <div className="flex items-center gap-3 p-3 rounded-xl bg-zinc-50 border border-black/5">
                          {(() => {
                            const Icon = selectedTemplate.icon;
                            return (
                              <>
                                <div
                                  className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
                                  style={{ backgroundColor: `${selectedTemplate.color}20` }}
                                >
                                  <Icon className="w-5 h-5" style={{ color: selectedTemplate.color }} />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm font-medium text-zinc-900">
                                    {selectedTemplate.name}
                                  </p>
                                  <p className="text-xs text-zinc-500 truncate">
                                    {selectedTemplate.description}
                                  </p>
                                </div>
                                <button
                                  onClick={() => setStep('template')}
                                  className="text-xs text-blue-600 hover:text-blue-700 font-medium shrink-0"
                                >
                                  Change
                                </button>
                              </>
                            );
                          })()}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Footer */}
              <div className="flex items-center justify-between px-6 py-4 border-t border-black/5 bg-zinc-50">
                <div className="flex items-center gap-2">
                  {step === 'details' && (
                    <button
                      onClick={() => setStep('template')}
                      className="px-4 py-2 text-sm font-medium text-zinc-600 hover:text-zinc-900 transition-colors"
                    >
                      Back
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <button
                    onClick={onClose}
                    className="px-5 py-2 text-sm font-medium text-zinc-600 hover:text-zinc-900 transition-colors"
                  >
                    Cancel
                  </button>
                  {step === 'template' ? (
                    <button
                      onClick={() => setStep('details')}
                      className="px-5 py-2 bg-[#0066FF] text-white text-sm font-semibold rounded-full hover:bg-[#0052CC] transition-colors"
                    >
                      Continue
                    </button>
                  ) : (
                    <button
                      onClick={handleCreate}
                      disabled={!name.trim()}
                      className={cn(
                        "px-5 py-2 text-sm font-semibold rounded-full transition-colors",
                        name.trim()
                          ? "bg-[#0066FF] text-white hover:bg-[#0052CC]"
                          : "bg-zinc-200 text-zinc-400 cursor-not-allowed"
                      )}
                    >
                      {editData ? 'Save changes' : 'Create workflow'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
