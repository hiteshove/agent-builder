'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Plus,
  Check,
  Lightbulb,
  SlidersHorizontal,
  Sparkles,
  Database,
  Loader2,
  FolderOpen,
  X,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import type { Agent, KnowledgeBaseFile } from '@/types/api';
import { toast } from 'sonner';
import { api } from '@/lib/api-client';
import { mockApi } from '@/lib/mock-mode';
import { buildCreateAgentRequest, normalizeCreatedAgent, normalizeUpdatedAgent } from '@/lib/agent-contract';
import { FileIcon } from '@/components/knowledge/FileIcon';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '@/store';
import { addToCreationQueue, removeFromCreationQueue, updateCreationQueueItem } from '@/store/slices/agentSlice';

// Import extracted components and constants
import { PremiumFieldInput, PremiumDropdown } from './FormInputs';
import { DataSourceSelector } from './DataSourceSelector';
import { KnowledgeBasePickerModal } from './KnowledgeBasePickerModal';
import {
  toneOfVoiceOptions,
  syncFrequencyOptions,
  decisionTreeOptions,
  workflowSteps,
} from './constants';

interface WorkflowBuilderProps {
  onBack: (data?: Partial<Agent>) => void;
  onComplete: (data: Partial<Agent>) => void;
  draftData?: Agent;
}

export const WorkflowBuilder: React.FC<WorkflowBuilderProps> = ({ onComplete, onBack, draftData }) => {
  const dispatch = useDispatch();
  const [activeStep, setActiveStep] = useState(draftData?.stepsCompleted ? Math.min(draftData.stepsCompleted + 1, 4) : 1);
  const [completedSteps, setCompletedSteps] = useState<number[]>(
    draftData?.stepsCompleted ? Array.from({ length: draftData.stepsCompleted }, (_, i) => i + 1) : []
  );
  const [showSidebar, setShowSidebar] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState<Record<string, string>>(() => {
    const wc = draftData?.workflowConfig;
    return {
      'Agent name': wc?.identity?.name || draftData?.name || '',
      'description': wc?.identity?.description || draftData?.description || '',
      'Tone of voice': wc?.identity?.toneOfVoice || '',
      'Data source': wc?.knowledgeBase?.dataSource || draftData?.typeConfig?.sourcesType || '',
      'Source URL': wc?.knowledgeBase?.sourceUrl || draftData?.typeConfig?.sourcesDetail || '',
      'Local files': (wc?.knowledgeBase?.files?.length ? `${wc.knowledgeBase.files.length} file(s)` : ''),
      'Sync frequency': wc?.knowledgeBase?.syncFrequency || '',
      'Decision tree': wc?.logic?.decisionTree || '',
      'Api connectors': wc?.logic?.apiConnectors || '',
      'Safety guardrails': wc?.logic?.safetyGuardrails || '',
      'Output format': wc?.output?.format || '',
      'Webhook config': wc?.output?.webhookConfig || '',
    };
  });

  // Knowledge Base picker state
  const [selectedKBFiles, setSelectedKBFiles] = useState<KnowledgeBaseFile[]>([]);
  const [isKBPickerOpen, setIsKBPickerOpen] = useState(false);
  const [kbFiles, setKBFiles] = useState<KnowledgeBaseFile[]>([]);
  const kbFilesLoadedForWorkspaceRef = useRef<string | null>(null);
  const isLoadingKbFilesRef = useRef(false);

  // Get current workspace from Redux store
  const currentWorkspace = useSelector((state: RootState) => state.workspace.currentWorkspace);

  const loadKnowledgeBaseFiles = async () => {
    if (!currentWorkspace?.id) return;
    if (kbFilesLoadedForWorkspaceRef.current === currentWorkspace.id) return;
    if (isLoadingKbFilesRef.current) return;

    isLoadingKbFilesRef.current = true;
    try {
      const response = await api.getKnowledgeBaseFiles(currentWorkspace.id);
      if (response.data) {
        setKBFiles(response.data);
        kbFilesLoadedForWorkspaceRef.current = currentWorkspace.id;
      }
    } finally {
      isLoadingKbFilesRef.current = false;
    }
  };

  useEffect(() => {
    if (currentWorkspace?.id !== kbFilesLoadedForWorkspaceRef.current) {
      kbFilesLoadedForWorkspaceRef.current = null;
      setKBFiles([]);
    }
  }, [currentWorkspace?.id]);

  useEffect(() => {
    const draftFiles = draftData?.workflowConfig?.knowledgeBase?.files;
    if (isKBPickerOpen || (draftFiles && draftFiles.length > 0)) {
      void loadKnowledgeBaseFiles();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isKBPickerOpen, currentWorkspace?.id, draftData?.workflowConfig?.knowledgeBase?.files]);

  useEffect(() => {
    const draftFiles = draftData?.workflowConfig?.knowledgeBase?.files;
    if (draftFiles && draftFiles.length > 0 && kbFiles.length > 0 && selectedKBFiles.length === 0) {
      const foundFiles = kbFiles.filter(f => draftFiles.includes(f.id));
      if (foundFiles.length > 0) {
        setSelectedKBFiles(foundFiles);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kbFiles, draftData?.workflowConfig?.knowledgeBase?.files]);

  const handleConnectSource = (_sourceId: string) => {
    toast.info(`Connecting to data source...`);
    setTimeout(() => toast.success(`Connected successfully!`), 1500);
  };

  const handleStepComplete = (stepId: number) => {
    if (!completedSteps.includes(stepId)) {
      setCompletedSteps(prev => [...prev, stepId]);
    }
    if (stepId < 4) {
      setActiveStep(stepId + 1);
    }
  };

  const isStepValid = (stepId: number) => {
    const step = workflowSteps.find(s => s.id === stepId);
    if (!step) return false;

    if (stepId === 2) {
      if (!formData['Data source']) return false;
      if (formData['Data source'] === 'local') {
        return selectedKBFiles.length > 0;
      }
      return formData['Sync frequency']?.trim().length > 0;
    }

    // Step 3: Only require Decision tree and Safety guardrails (API connectors is hidden)
    if (stepId === 3) {
      return formData['Decision tree']?.trim().length > 0;
    }

    if (stepId === 4) {
      return formData['Output format']?.trim().length > 0;
    }

    return step.fieldNames.every(field => formData[field]?.trim().length > 0);
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const isAllComplete = completedSteps.length === 4 || workflowSteps.every(s => isStepValid(s.id));

  const isRetryMode = draftData?.status === 'error' && !!draftData?.id;
  const isEditMode = !isRetryMode && !!draftData?.id;

  const handleFinalize = async () => {
    setIsSubmitting(true);

    const agentName = formData['Agent name'];
    const tempId = Math.random().toString(36).substr(2, 9);

    const isMock = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('mock') === 'true';

    // Creation queue is only for new-agent ingestion flow, not metadata edits.
    if (!isEditMode) {
      dispatch(addToCreationQueue({ id: tempId, name: agentName }));
    }

    try {
      const payload = buildCreateAgentRequest(currentWorkspace?.id || '', {
        identity: {
          name: agentName,
          description: formData['description'],
          toneOfVoice: formData['Tone of voice'],
        },
        knowledgeBase: {
          dataSource: formData['Data source'],
          sourceUrl: formData['Source URL'],
          syncFrequency: formData['Sync frequency'],
          files: selectedKBFiles.map(file => file.id),
        },
        logic: {
          decisionTree: formData['Decision tree'],
          apiConnectors: formData['Api connectors'],
          safetyGuardrails: formData['Safety guardrails'],
        },
        output: {
          format: formData['Output format'],
          webhookConfig: formData['Webhook config'],
        },
      });

      let resultingAgent;
      if (isRetryMode && draftData?.id) {
        const selectedRetryFileIds = selectedKBFiles.map((file) => file.id);
        if (isMock) {
          await mockApi.updateAgent(draftData.id, {
            status: 'queued',
            isActive: false,
            workflowConfig: payload.workflowConfig,
            name: payload.workflowConfig?.identity?.name,
            description: payload.workflowConfig?.identity?.description,
          });
          resultingAgent = await mockApi.getAgentById(draftData.id);
        } else {
          resultingAgent = (await api.retryAgentCreation(draftData.id, {
            fileIds: selectedRetryFileIds.length > 0 ? selectedRetryFileIds : undefined,
          })).data;
        }
      } else if (!!draftData?.id) {
        // Edit existing agent mode
        if (isMock) {
          await mockApi.updateAgent(draftData.id, {
            name: payload.workflowConfig?.identity?.name,
            description: payload.workflowConfig?.identity?.description,
            workflowConfig: payload.workflowConfig,
          });
          resultingAgent = await mockApi.getAgentById(draftData.id);
        } else {
          resultingAgent = (await api.updateAgent(draftData.id, {
            name: payload.workflowConfig?.identity?.name,
            description: payload.workflowConfig?.identity?.description,
            workflowConfig: payload.workflowConfig,
          })).data;
        }
      } else {
        // Normal agent creation
        resultingAgent = isMock
          ? await mockApi.createAgent(payload)
          : (await api.createAgent(payload)).data;
      }

      if (resultingAgent) {
        const normalizedAgent = isEditMode
          ? normalizeUpdatedAgent(resultingAgent, draftData)
          : normalizeCreatedAgent(resultingAgent, payload);

        if (isEditMode) {
          toast.success('Agent updated successfully!');
        } else if (normalizedAgent.status === 'queued') {
          dispatch(updateCreationQueueItem({
            id: tempId,
            status: 'queued',
            agentId: normalizedAgent.id,
            estimatedCompletionAt: normalizedAgent.typeConfig?.estimatedCompletionAt,
            estimatedQueueSeconds: normalizedAgent.typeConfig?.estimatedQueueSeconds,
            estimatedDurationSeconds: normalizedAgent.typeConfig?.estimatedDurationSeconds,
          }));
          toast.success(isRetryMode ? 'Agent re-queued for creation.' : 'Agent queued for creation.');
        } else if (normalizedAgent.status === 'error') {
          dispatch(updateCreationQueueItem({ id: tempId, status: 'failed', agentId: normalizedAgent.id }));
          setTimeout(() => dispatch(removeFromCreationQueue(tempId)), 5000);
          toast.error('Agent creation failed — please check your knowledge base files and try again.');
        } else {
          dispatch(updateCreationQueueItem({ id: tempId, status: 'completed', agentId: normalizedAgent.id }));
          setTimeout(() => dispatch(removeFromCreationQueue(tempId)), 3000);
          toast.success('Agent created successfully!');
        }

        onComplete({
          ...normalizedAgent,
          stepsCompleted: 4,
        });
      } else {
        throw new Error('No data returned from API');
      }
    } catch (error: unknown) {
      console.error('Agent creation failed:', error);
      if (!isEditMode) {
        dispatch(updateCreationQueueItem({ id: tempId, status: 'failed' }));
      }
      toast.error(error instanceof Error ? error.message : 'Something went wrong — please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBackWithDraft = () => {
    onBack({
      id: draftData?.id,
      name: formData['Agent name'] || 'Untitled Draft',
      description: formData['description'] || 'Work in progress...',
      stepsCompleted: completedSteps.length
    });
  };

  const renderStepFields = (stepId: number) => {
    switch (stepId) {
      case 1:
        return (
          <div className="space-y-4">
            <FieldWrapper label="Agent name">
              <PremiumFieldInput
                field="Agent name"
                value={formData['Agent name']}
                onChange={(v) => handleInputChange('Agent name', v)}
                placeholder="e.g., Customer Support Bot"
              />
            </FieldWrapper>
            <FieldWrapper label="Description">
              <PremiumFieldInput
                field="description"
                value={formData['description']}
                onChange={(v) => handleInputChange('description', v)}
                placeholder="e.g., Handles customer inquiries"
              />
            </FieldWrapper>
            <FieldWrapper label="Tone of voice">
              <PremiumDropdown
                field="Tone of voice"
                value={formData['Tone of voice']}
                onChange={(v) => handleInputChange('Tone of voice', v)}
                options={toneOfVoiceOptions}
                placeholder="Select tone"
              />
            </FieldWrapper>
          </div>
        );

      case 2:
        return (
          <div className="space-y-4">
            <FieldWrapper label="Data source">
              <DataSourceSelector
                value={formData['Data source']}
                onChange={(v) => handleInputChange('Data source', v)}
                onConnect={handleConnectSource}
              />
            </FieldWrapper>

            <AnimatePresence>
              {formData['Data source'] && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="space-y-4"
                >
                  {formData['Data source'] === 'local' ? (
                    <>
                      <FieldWrapper label="Select files from Knowledge Base">
                        <button
                          type="button"
                          onClick={() => setIsKBPickerOpen(true)}
                          className="w-full h-[48px] px-6 bg-[var(--bg-tertiary)] border border-[var(--border-primary)] rounded-xl flex items-center justify-between hover:bg-[var(--bg-card)] hover:border-[var(--border-secondary)] transition-all"
                        >
                          <div className="flex items-center gap-3">
                            <FolderOpen className="w-5 h-5 text-[var(--text-muted)]" />
                            <span className="text-[var(--text-muted)] text-sm">
                              {selectedKBFiles.length > 0
                                ? `${selectedKBFiles.length} file${selectedKBFiles.length > 1 ? 's' : ''} selected`
                                : 'Browse Knowledge Base files...'}
                            </span>
                          </div>
                          <span className="text-[var(--accent-primary)] text-sm font-medium">Browse</span>
                        </button>
                      </FieldWrapper>

                      {/* Selected files chips */}
                      {selectedKBFiles.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {selectedKBFiles.map(file => (
                            <div
                              key={file.id}
                              className="flex items-center gap-2 px-3 py-1.5 bg-[var(--bg-tertiary)] border border-[var(--border-primary)] rounded-full text-sm"
                            >
                              <FileIcon type={file.type === 'folder' ? 'folder' : file.type} size="sm" />
                              <span className="text-[var(--text-primary)] truncate max-w-[120px]">
                                {file.name || 'Untitled'}
                              </span>
                              <button
                                type="button"
                                onClick={() => setSelectedKBFiles(prev => prev.filter(f => f.id !== file.id))}
                                className="p-0.5 hover:bg-[var(--bg-card)] rounded-full transition-colors"
                              >
                                <X className="w-3 h-3 text-[var(--text-muted)]" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      <FieldWrapper label="Source URL / Path">
                        <PremiumFieldInput
                          field="Source URL"
                          value={formData['Source URL']}
                          onChange={(v) => handleInputChange('Source URL', v)}
                          placeholder="e.g., /documents/support-docs"
                        />
                      </FieldWrapper>
                      <FieldWrapper label="Sync frequency">
                        <PremiumDropdown
                          field="Sync frequency"
                          value={formData['Sync frequency']}
                          onChange={(v) => handleInputChange('Sync frequency', v)}
                          options={syncFrequencyOptions}
                          placeholder="How often to sync"
                        />
                      </FieldWrapper>
                    </>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );

      case 3:
        return (
          <div className="space-y-4">
            <FieldWrapper label="Decision tree">
              <PremiumDropdown
                field="Decision tree"
                value={formData['Decision tree']}
                onChange={(v) => handleInputChange('Decision tree', v)}
                options={decisionTreeOptions}
                placeholder="Select routing logic"
              />
            </FieldWrapper>
            {/* API connectors - Hidden for now per requirements */}
            {/* <FieldWrapper label="API connectors">
              <PremiumFieldInput
                field="Api connectors"
                value={formData['Api connectors']}
                onChange={(v) => handleInputChange('Api connectors', v)}
                placeholder="e.g., Stripe API, Slack Webhook"
              />
            </FieldWrapper> */}
            <FieldWrapper label="Safety guardrails">
              <PremiumFieldInput
                field="Safety guardrails"
                value={formData['Safety guardrails']}
                onChange={(v) => handleInputChange('Safety guardrails', v)}
                placeholder="e.g., No personal data sharing"
              />
            </FieldWrapper>
          </div>
        );

      case 4:
        return (
          <div className="space-y-4">
            <FieldWrapper label="Output format">
              {/* Only showing iframe option for now — other options commented out */}
              <PremiumDropdown
                field="Output format"
                value={formData['Output format']}
                onChange={(v) => handleInputChange('Output format', v)}
                options={['Embedded Iframe']}
                placeholder="Select output type"
              />
              {/* Full options (commented out, kept for future use):
              <PremiumDropdown
                field="Output format"
                value={formData['Output format']}
                onChange={(v) => handleInputChange('Output format', v)}
                options={Object.values(outputFormatOptions)}
                placeholder="Select output type"
              />
              */}
            </FieldWrapper>
            <FieldWrapper label="Webhook config (optional)">
              <PremiumFieldInput
                field="Webhook config"
                value={formData['Webhook config']}
                onChange={(v) => handleInputChange('Webhook config', v)}
                placeholder="https://your-webhook-url.com"
              />
            </FieldWrapper>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="flex flex-1 h-full bg-[var(--bg-primary)] overflow-hidden">
      {/* Main Content */}
      <div className="flex-1 flex flex-col relative overflow-hidden">
        {/* Header */}
        <header className="p-8 pb-4 flex items-center justify-between z-20 shrink-0 border-b border-[var(--border-primary)]">
          <div className="flex items-center gap-5">
            <button onClick={handleBackWithDraft} className="p-2 -ml-2 hover:bg-[var(--bg-tertiary)] rounded-xl transition-all text-[var(--text-muted)] hover:text-[var(--text-primary)] active:scale-95">
              <ArrowLeft className="w-4 h-4 stroke-[1.5px]" />
            </button>
            <div className="flex flex-col">
              <span className="text-[16px] font-bold text-[var(--text-primary)] leading-tight">{!!draftData?.id ? 'Edit Agent' : 'Agent creator'}</span>
              <span className="text-[10px] text-[var(--text-muted)] font-bold uppercase tracking-[0.1em] mt-0.5">STEP {activeStep} OF 4</span>
            </div>
          </div>

          <AnimatePresence>
            {!showSidebar && (
              <motion.button
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                onClick={() => setShowSidebar(true)}
                className="w-10 h-10 flex items-center justify-center rounded-[14px] bg-[var(--bg-tertiary)] border border-[var(--border-primary)] active:scale-95 transition-all group"
              >
                <SlidersHorizontal className="w-4 h-4 text-[var(--text-muted)] group-hover:text-[var(--text-primary)] transition-colors" />
              </motion.button>
            )}
          </AnimatePresence>
        </header>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-8 py-12 flex flex-col items-center custom-scrollbar">
          <div className="max-w-[600px] w-full flex flex-col relative">
            <div className="absolute left-5 top-10 bottom-0 w-px bg-[var(--border-primary)] -z-0" />

            {workflowSteps.map((step, index) => {
              const isActive = activeStep === step.id;
              const isCompleted = completedSteps.includes(step.id);
              const isValid = isStepValid(step.id);

              return (
                <div key={step.id} className="w-full flex flex-col relative mb-4">
                  {isActive ? (
                    <ActiveStep
                      step={step}
                      isValid={isValid}
                      onContinue={() => handleStepComplete(step.id)}
                    >
                      {renderStepFields(step.id)}
                    </ActiveStep>
                  ) : (
                    <InactiveStep
                      step={step}
                      isCompleted={isCompleted}
                      formData={formData}
                      onClick={() => setActiveStep(step.id)}
                    />
                  )}

                  {index < workflowSteps.length - 1 && !isActive && (
                    <div className="w-full flex justify-start pl-[18px] py-2">
                      <div className="w-4 h-4 rounded-full bg-[var(--bg-card)] border border-[var(--border-primary)] flex items-center justify-center">
                        <Plus className="w-2.5 h-2.5 text-[var(--text-muted)]" />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            {/* Submit Button */}
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-8 w-full mb-12 pl-14">
              <Button
                onClick={handleFinalize}
                disabled={!isAllComplete || isSubmitting}
                className={cn(
                  "w-full h-14 rounded-[16px] text-[14px] font-bold transition-all duration-500",
                  isAllComplete && !isSubmitting
                    ? "bg-[var(--accent-primary)] text-[var(--text-inverse)] shadow-lg hover:-translate-y-0.5 active:scale-[0.98]"
                    : "bg-[var(--bg-tertiary)] text-[var(--text-muted)] cursor-not-allowed"
                )}
              >
                {isSubmitting ? (
                  <><Loader2 className="w-4 h-4 animate-spin mr-2" /> {!!draftData?.id ? 'Updating Agent...' : 'Creating Agent...'}</>
                ) : (
                  !!draftData?.id ? 'Update Agent' : 'Create Agent'
                )}
              </Button>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Sidebar */}
      <AnimatePresence>
        {showSidebar && (
          <Sidebar
            step={workflowSteps[activeStep - 1]}
            onClose={() => setShowSidebar(false)}
          />
        )}
      </AnimatePresence>

      {/* Knowledge Base Picker Modal */}
      <KnowledgeBasePickerModal
        isOpen={isKBPickerOpen}
        onClose={() => setIsKBPickerOpen(false)}
        onSelect={(files) => setSelectedKBFiles(files)}
        files={kbFiles}
        initialSelected={selectedKBFiles}
      />
    </div>
  );
};

// Helper Components
const FieldWrapper = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div>
    <label className="block text-xs font-medium text-[var(--text-muted)] mb-2">{label}</label>
    {children}
  </div>
);

const ActiveStep = ({ step, isValid, onContinue, children }: {
  step: typeof workflowSteps[0];
  isValid: boolean;
  onContinue: () => void;
  children: React.ReactNode;
}) => (
  <div className="w-full">
    <div className="w-10 h-10 bg-[var(--accent-primary)] text-[var(--text-inverse)] rounded-[10px] flex items-center justify-center text-sm font-bold mb-4 shadow-md">
      {step.id}
    </div>
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full p-6 rounded-[24px] border border-[var(--border-primary)] bg-[var(--bg-card)] shadow-[0_20px_40px_-15px_var(--shadow-color)] mb-3"
    >
      <h4 className="text-[17px] font-bold text-[var(--text-primary)] mb-1">{step.title}</h4>
      <p className="text-[13px] text-[var(--text-muted)] mb-6 font-medium">{step.description}</p>
      {children}
      <AnimatePresence>
        {isValid && step.id < 4 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto', marginTop: 24 }}
            exit={{ opacity: 0, height: 0 }}
          >
            <Button
              onClick={onContinue}
              className="w-full h-12 bg-[var(--accent-primary)] text-[var(--text-inverse)] rounded-xl text-[13px] font-bold flex items-center justify-center gap-2 hover:opacity-90 active:scale-[0.98]"
            >
              Continue to Step {step.id + 1}
              <ArrowRight className="w-4 h-4" />
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
    <div className="flex items-center gap-2 px-1 mb-6">
      <Lightbulb className="w-3.5 h-3.5 text-[var(--accent-secondary)]" />
      <p className="text-[11px] font-medium text-[var(--accent-secondary)]/80">{step.guidance}</p>
    </div>
  </div>
);

const InactiveStep = ({ step, isCompleted, formData, onClick }: {
  step: typeof workflowSteps[0];
  isCompleted: boolean;
  formData: Record<string, string>;
  onClick: () => void;
}) => (
  <div className="w-full flex items-center gap-4 cursor-pointer group py-2 hover:opacity-80 transition-opacity" onClick={onClick}>
    <div className={cn(
      "w-10 h-10 rounded-[10px] flex items-center justify-center text-sm font-bold shrink-0",
      isCompleted ? "bg-[var(--color-success)]/10 text-[var(--color-success)]" : "bg-[var(--bg-tertiary)] text-[var(--text-muted)]"
    )}>
      {isCompleted ? <Check className="w-4 h-4" /> : step.id}
    </div>
    <div className="flex flex-col flex-1 min-w-0">
      <h4 className={cn("text-[14px] font-bold", isCompleted ? "text-[var(--text-primary)]" : "text-[var(--text-muted)]")}>{step.title}</h4>
      {isCompleted && (
        <p className="text-[11px] text-[var(--text-muted)] font-medium truncate mt-0.5">
          {step.fieldNames.slice(0, 2).map(f => formData[f]).filter(Boolean).join(' • ')}
        </p>
      )}
    </div>
  </div>
);

const Sidebar = ({ step, onClose }: { step: typeof workflowSteps[0]; onClose: () => void }) => (
  <motion.aside
    initial={{ x: "100%" }}
    animate={{ x: 0 }}
    exit={{ x: "100%" }}
    transition={{ type: "spring", stiffness: 300, damping: 35 }}
    className="w-[380px] bg-[var(--bg-card)] border-l border-[var(--border-primary)] flex flex-col z-30 shadow-none"
  >
    <div className="p-8 flex flex-col h-full">
      {/* Sidebar Header */}
      <div className="flex items-center justify-between mb-10 pt-2">
        <div className="flex flex-col">
          <h3 className="text-[18px] font-bold text-[var(--text-primary)] tracking-tight">Step guidance</h3>
          <p className="text-[13px] text-[var(--text-muted)] font-medium">Advanced context & help</p>
        </div>
        <button
          onClick={onClose}
          className="p-2 hover:bg-[var(--bg-tertiary)] rounded-lg transition-all text-[var(--text-muted)] hover:text-[var(--text-primary)]"
        >
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto space-y-10 pr-1 custom-scrollbar">
        {/* Core Insights */}
        <section>
          <div className="flex items-center gap-2.5 mb-5 text-[var(--text-primary)]">
            <Sparkles className="w-4 h-4" />
            <h4 className="text-[11px] font-extrabold uppercase tracking-[0.2em]">Core insights</h4>
          </div>
          <div className="p-8 bg-[var(--bg-tertiary)] rounded-[24px] border border-[var(--border-primary)]">
            <p className="text-[14px] text-[var(--text-muted)] leading-relaxed font-medium">
              {step.guidance}
            </p>
          </div>
        </section>

        {/* Technical Params */}
        <section>
          <div className="flex items-center gap-2.5 mb-5 text-[var(--text-muted)]">
            <Database className="w-4 h-4" />
            <h4 className="text-[11px] font-extrabold uppercase tracking-[0.2em]">Technical params</h4>
          </div>
          <div className="space-y-2.5">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-center justify-between p-5 bg-[var(--bg-card)] rounded-[16px] border border-[var(--border-primary)] hover:border-[var(--border-secondary)] transition-all cursor-pointer">
                <div className="flex flex-col">
                  <span className="text-[13px] font-bold text-[var(--text-primary)] tracking-tight">Parameter 0{i}</span>
                  <span className="text-[11px] text-[var(--text-muted)] font-semibold mt-0.5">Auto-configured</span>
                </div>
                <div className="w-9 h-5 bg-[var(--bg-tertiary)] rounded-full p-1 relative">
                  <div className="w-3 h-3 bg-[var(--bg-card)] rounded-full shadow-sm" />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Help Card */}
        <section className="pt-2">
          <div className="p-8 bg-[var(--accent-primary)] rounded-[32px] text-[var(--text-inverse)] flex flex-col items-start">
            <h4 className="text-[16px] font-bold mb-3 tracking-tight">Need live help?</h4>
            <p className="text-[13px] text-[var(--text-inverse)]/60 mb-8 leading-relaxed font-medium">Our premium support team can assist with complex agent logic.</p>
            <button className="w-full py-4 bg-[var(--text-inverse)] text-[var(--accent-primary)] rounded-[16px] text-[13px] font-bold hover:opacity-90 transition-all active:scale-[0.98]">
              Talk to Specialist
            </button>
          </div>
        </section>
      </div>
    </div>
  </motion.aside>
);
