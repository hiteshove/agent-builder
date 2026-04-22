'use client';

import React, { useState, useEffect, useCallback, Suspense, useMemo } from 'react';
import { Dashboard } from '@/components/dashboard/Dashboard';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '@/store';
import { setCurrentWorkspace, addWorkspace, updateWorkspace, removeWorkspace } from '@/store/slices/workspaceSlice';
import type { Workspace } from '@/store/slices/workspaceSlice';
import { setAgents, setStats, addAgent, updateAgent, removeAgent, setLoading, setError, addToCreationQueue, removeFromCreationQueue, updateCreationQueueItem } from '@/store/slices/agentSlice';
import { ManageWorkspacesDialog } from '@/components/workspace/ManageWorkspacesDialog';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import type { Agent, AgentCreationQueueItem } from '@/types/api';
import { usePermissions } from '@/hooks/usePermissions';
import { api } from '@/lib/api-client';
import { useMockMode, mockApi } from '@/lib/mock-mode';
import { getCreationQueueRemainingMs, normalizeDashboardResponse, normalizeUpdatedAgent } from '@/lib/agent-contract';
import { KnowledgeBasePickerModal } from '@/components/workflow/KnowledgeBasePickerModal';
import type { KnowledgeBaseFile, Company } from '@/types/api';

const getErrorMessage = (error: unknown) => error instanceof Error ? error.message : 'Request failed';

const friendlyErrorMessage = (error: unknown, fallback: string): string => {
  const raw = error instanceof Error ? error.message : '';
  if (raw.includes('network') || raw.includes('ECONNREFUSED')) return 'Network error — please check your connection and try again.';
  if (raw.includes('401') || raw.includes('403')) return 'Session expired — please log in again.';
  if (raw.includes('404')) return 'Resource not found — it may have been deleted.';
  if (raw.includes('500')) return 'Server encountered an issue — please try again later.';
  return raw || fallback;
};
const MIN_QUEUE_REFRESH_DELAY_MS = 5_000;
const QUEUE_REFRESH_BUFFER_MS = 1_500;
const QUEUE_REFRESH_BACKOFF_STEP_MS = 10_000;

function getAgentCreatedAtMs(agent: Agent): number {
    const createdAtMs = agent.createdAt ? new Date(agent.createdAt).getTime() : NaN;
    return Number.isNaN(createdAtMs) ? Date.now() : createdAtMs;
}

function getNextQueueRefreshDelayMs(queueItems: AgentCreationQueueItem[]): number {
    const activeQueueItems = queueItems.filter((item) => item.status === 'creating' || item.status === 'queued');

    if (activeQueueItems.length === 0) {
        return MIN_QUEUE_REFRESH_DELAY_MS;
    }

    if (activeQueueItems.some((item) => item.status === 'creating' || !item.agentId)) {
        return MIN_QUEUE_REFRESH_DELAY_MS;
    }

    const remainingTimes = activeQueueItems
        .map((item) => getCreationQueueRemainingMs(item))
        .filter((remainingMs) => remainingMs > 0)
        .sort((left, right) => left - right);

    if (remainingTimes.length === 0) {
        return MIN_QUEUE_REFRESH_DELAY_MS;
    }

    const checkpointIndex = remainingTimes.length > 4 ? Math.floor(remainingTimes.length / 2) : 0;
    return Math.max(MIN_QUEUE_REFRESH_DELAY_MS, remainingTimes[checkpointIndex] + QUEUE_REFRESH_BUFFER_MS);
}

function formatRefreshCountdownLabel(remainingMs: number): string {
    const totalSeconds = Math.max(0, Math.ceil(remainingMs / 1000));

    if (totalSeconds < 60) {
        return `${totalSeconds}s`;
    }

    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}m ${seconds.toString().padStart(2, '0')}s`;
}

function DashboardContent() {
    const isMock = useMockMode();
    const { workspaces, currentWorkspace } = useSelector((state: RootState) => state.workspace);
    const { agents, stats, loading, error, creationQueue } = useSelector((state: RootState) => state.agent);
    const dispatch = useDispatch();
    const router = useRouter();
    const [isManageWorkspacesOpen, setIsManageWorkspacesOpen] = useState(false);
    const [companies, setCompanies] = useState<Company[]>([]);
    const [nextQueueRefreshAtMs, setNextQueueRefreshAtMs] = useState<number | null>(null);
    const [queueRefreshBackoffStep, setQueueRefreshBackoffStep] = useState(0);
    const [currentTimeMs, setCurrentTimeMs] = useState(Date.now());
    const [isRetryKbPickerOpen, setIsRetryKbPickerOpen] = useState(false);
    const [retryTargetAgent, setRetryTargetAgent] = useState<Agent | null>(null);
    const [kbFilesForRetry, setKbFilesForRetry] = useState<KnowledgeBaseFile[]>([]);
    const { canCreateWorkspace, canEditWorkspace, canDeleteWorkspace } = usePermissions();
    const completedQueueItemsRef = React.useRef<Set<string>>(new Set());
    const failedQueueItemsRef = React.useRef<Set<string>>(new Set());
    const isFetchingAgentsRef = React.useRef(false);

    const successfulAgentCountByWorkspaceId = useMemo(() => {
        const counts = new Map<string, number>();
        agents.forEach((agent) => {
            if (!agent.workspaceId) return;
            if (agent.status === 'error' || agent.status === 'queued') return;
            counts.set(agent.workspaceId, (counts.get(agent.workspaceId) || 0) + 1);
        });
        return counts;
    }, [agents]);

    const workspacesWithSuccessfulCounts = useMemo(
        () =>
            workspaces.map((workspace) => ({
                ...workspace,
                agentCount: successfulAgentCountByWorkspaceId.get(workspace.id) || 0,
            })),
        [workspaces, successfulAgentCountByWorkspaceId],
    );

    const currentWorkspaceWithSuccessfulCount = useMemo(() => {
        if (!currentWorkspace) return undefined;
        return (
            workspacesWithSuccessfulCounts.find((workspace) => workspace.id === currentWorkspace.id) ||
            currentWorkspace
        );
    }, [currentWorkspace, workspacesWithSuccessfulCounts]);

    // Fetch agents — mock or real API
    const fetchAgents = useCallback(async () => {
        if (!isMock && !currentWorkspace?.id) return;
        if (isFetchingAgentsRef.current) return;

        isFetchingAgentsRef.current = true;
        dispatch(setLoading(true));
        dispatch(setError(null));

        try {
            if (isMock) {
                const mockDashboard = await mockApi.getAgents();
                dispatch(setStats(mockDashboard.stats));
                dispatch(setAgents(mockDashboard.agents));
            } else {
                const response = await api.getAgents(currentWorkspace!.id);
                if (response.data) {
                    const dashboardData = normalizeDashboardResponse(response.data);
                    // Ensure all agents have the current workspace ID set
                    // This is necessary for workspaceId-based counting in MainLayoutShell
                    const agentsWithWorkspaceId = dashboardData.agents.map(agent => ({
                        ...agent,
                        workspaceId: agent.workspaceId || currentWorkspace!.id,
                    }));
                    dispatch(setStats(dashboardData.stats));
                    dispatch(setAgents(agentsWithWorkspaceId));
                }
            }
        } catch (error: unknown) {
            console.error('Failed to fetch agents:', error);
            dispatch(setError(friendlyErrorMessage(error, 'Failed to fetch agents')));
            toast.error('Failed to load agents');
        } finally {
            isFetchingAgentsRef.current = false;
            dispatch(setLoading(false));
        }
    }, [currentWorkspace, dispatch, isMock]);

    // Load agents when workspace changes
    useEffect(() => {
        fetchAgents();
    }, [fetchAgents]);

    // Fetch companies for workspace creation
    useEffect(() => {
        const fetchCompanies = async () => {
            try {
                const response = await api.getMyCompanies();
                if (response.data) {
                    setCompanies(response.data);
                }
            } catch (error) {
                console.error('Failed to fetch companies:', error);
            }
        };
        fetchCompanies();
    }, []);

    useEffect(() => {
        const queuedAgents = agents.filter((agent) => agent.status === 'queued');

        queuedAgents.forEach((agent) => {
            const existingQueueItem = creationQueue.find((item) => item.agentId === agent.id);
            const queuePayload = {
                agentId: agent.id,
                status: 'queued' as const,
                createdAt: getAgentCreatedAtMs(agent),
                estimatedCompletionAt: agent.typeConfig?.estimatedCompletionAt,
                estimatedQueueSeconds: agent.typeConfig?.estimatedQueueSeconds,
                estimatedDurationSeconds: agent.typeConfig?.estimatedDurationSeconds,
            };

            if (existingQueueItem) {
                const hasQueueMetadataChanged =
                    existingQueueItem.status !== queuePayload.status ||
                    existingQueueItem.createdAt !== queuePayload.createdAt ||
                    existingQueueItem.estimatedCompletionAt !== queuePayload.estimatedCompletionAt ||
                    existingQueueItem.estimatedQueueSeconds !== queuePayload.estimatedQueueSeconds ||
                    existingQueueItem.estimatedDurationSeconds !== queuePayload.estimatedDurationSeconds;

                if (!hasQueueMetadataChanged) {
                    return;
                }

                dispatch(updateCreationQueueItem({
                    id: existingQueueItem.id,
                    ...queuePayload,
                }));
                return;
            }

            dispatch(addToCreationQueue({
                id: `remote-${agent.id}`,
                name: agent.name,
                ...queuePayload,
            }));
        });
    }, [agents, creationQueue, dispatch]);

    useEffect(() => {
        const pendingQueueItems = creationQueue.filter((item) => item.status === 'creating' || item.status === 'queued');

        pendingQueueItems.forEach((queueItem) => {
            const matchedAgent = queueItem.agentId
                ? agents.find((agent) => agent.id === queueItem.agentId)
                : undefined;

            if (!matchedAgent) {
                return;
            }

            if (matchedAgent.status === 'queued') {
                const matchedCreatedAt = getAgentCreatedAtMs(matchedAgent);
                const hasQueueMetadataChanged =
                    queueItem.status !== 'queued' ||
                    queueItem.createdAt !== matchedCreatedAt ||
                    queueItem.estimatedCompletionAt !== matchedAgent.typeConfig?.estimatedCompletionAt ||
                    queueItem.estimatedQueueSeconds !== matchedAgent.typeConfig?.estimatedQueueSeconds ||
                    queueItem.estimatedDurationSeconds !== matchedAgent.typeConfig?.estimatedDurationSeconds;

                if (!hasQueueMetadataChanged) {
                    return;
                }

                dispatch(updateCreationQueueItem({
                    id: queueItem.id,
                    status: 'queued',
                    agentId: matchedAgent.id,
                    createdAt: matchedCreatedAt,
                    estimatedCompletionAt: matchedAgent.typeConfig?.estimatedCompletionAt,
                    estimatedQueueSeconds: matchedAgent.typeConfig?.estimatedQueueSeconds,
                    estimatedDurationSeconds: matchedAgent.typeConfig?.estimatedDurationSeconds,
                }));
                return;
            }

            if (matchedAgent.status === 'error') {
                if (!failedQueueItemsRef.current.has(queueItem.id)) {
                    failedQueueItemsRef.current.add(queueItem.id);
                    dispatch(updateCreationQueueItem({ id: queueItem.id, status: 'failed', agentId: matchedAgent.id }));
                    toast.error(
                        `${matchedAgent.name} creation failed. Possible causes: file download issue, embedding failure, or backend/AI service error.`,
                        { id: `agent-failed-${queueItem.id}` },
                    );
                    setTimeout(() => {
                        dispatch(removeFromCreationQueue(queueItem.id));
                        failedQueueItemsRef.current.delete(queueItem.id);
                    }, 5000);
                }
                return;
            }

            const isCreationComplete = matchedAgent.status === 'running' && matchedAgent.isActive === true;
            if (!isCreationComplete) {
                return;
            }

            if (completedQueueItemsRef.current.has(queueItem.id)) {
                return;
            }

            completedQueueItemsRef.current.add(queueItem.id);
            dispatch(updateCreationQueueItem({ id: queueItem.id, status: 'completed' }));
            setTimeout(() => {
                dispatch(removeFromCreationQueue(queueItem.id));
                completedQueueItemsRef.current.delete(queueItem.id);
            }, 3000);
        });
    }, [agents, creationQueue, dispatch]);

    useEffect(() => {
        const pendingQueueItems = creationQueue.filter((item) => item.status === 'creating' || item.status === 'queued');

        if (pendingQueueItems.length === 0) {
            setNextQueueRefreshAtMs(null);
            setQueueRefreshBackoffStep(0);
            return;
        }

        const baseDelayMs = getNextQueueRefreshDelayMs(pendingQueueItems);
        const nextDelayMs = baseDelayMs + queueRefreshBackoffStep * QUEUE_REFRESH_BACKOFF_STEP_MS;
        const nextRefreshAtMs = Date.now() + nextDelayMs;
        setNextQueueRefreshAtMs(nextRefreshAtMs);

        const timeoutId = window.setTimeout(() => {
            void fetchAgents().finally(() => {
                setQueueRefreshBackoffStep((previousStep) => previousStep + 1);
            });
        }, nextDelayMs);

        return () => window.clearTimeout(timeoutId);
    }, [creationQueue, fetchAgents, queueRefreshBackoffStep]);

    useEffect(() => {
        if (!nextQueueRefreshAtMs) {
            return;
        }

        const intervalId = window.setInterval(() => {
            setCurrentTimeMs(Date.now());
        }, 1000);

        return () => window.clearInterval(intervalId);
    }, [nextQueueRefreshAtMs]);

    const nextRefreshRemainingMs = nextQueueRefreshAtMs
        ? Math.max(0, nextQueueRefreshAtMs - currentTimeMs)
        : null;
    const nextRefreshLabel = typeof nextRefreshRemainingMs === 'number' && nextRefreshRemainingMs > 0
        ? formatRefreshCountdownLabel(nextRefreshRemainingMs)
        : null;

    const handleCreateWorkspace = async (workspaceData: { name: string; icon: string; color: string }): Promise<boolean> => {
        if (!canCreateWorkspace) {
            toast.error("You do not have permission to create workspaces.");
            return false;
        }

        if (companies.length === 0) {
            toast.error("No company found. Please contact support.");
            return false;
        }

        try {
            const company = companies[0]; // Use the first company
            const response = await api.createWorkspace({
                name: workspaceData.name,
                companyId: company.id,
            });

            if (response.error) {
                toast.error("Failed to create workspace");
                return false;
            }

            const newWorkspace: Workspace = {
                id: response.data?.id || Math.random().toString(36).substr(2, 9),
                name: workspaceData.name,
                icon: workspaceData.icon as 'folder' | 'briefcase' | 'code' | 'users',
                color: workspaceData.color,
                agentCount: 0,
            };

            dispatch(addWorkspace(newWorkspace));
            dispatch(setCurrentWorkspace(newWorkspace));
            toast.success("Workspace created successfully!");
            return true;
        } catch (error) {
            console.error('Failed to create workspace:', error);
            toast.error("An unexpected error occurred while creating workspace");
            return false;
        }
    };

    const handleEditWorkspace = async (workspaceId: string, data: { name: string; color: string }): Promise<boolean> => {
        if (!canEditWorkspace) {
            toast.error("You do not have permission to edit workspaces.");
            return false;
        }

        try {
            const response = await api.updateWorkspace(workspaceId, data);

            if (response.error) {
                toast.error("Failed to update workspace");
                return false;
            }

            dispatch(updateWorkspace({ id: workspaceId, data }));
            toast.success("Workspace updated successfully!");
            return true;
        } catch (error) {
            console.error('Failed to update workspace:', error);
            toast.error("An unexpected error occurred while updating workspace");
            return false;
        }
    };

    const handleDeleteWorkspace = async (workspaceId: string) => {
        if (!canDeleteWorkspace) {
            toast.error("You do not have permission to delete workspaces.");
            return;
        }

        try {
            const response = await api.deleteWorkspace(workspaceId);

            if (response.error) {
                toast.error("Failed to delete workspace");
                return;
            }

            dispatch(removeWorkspace(workspaceId));
            toast.success("Workspace deleted successfully!");
        } catch (error) {
            console.error('Failed to delete workspace:', error);
            toast.error("An unexpected error occurred while deleting workspace");
        }
    };

    const handleAgentCreated = (agentData: Partial<Agent>) => {
        if (agentData.id) {
            fetchAgents();
            return;
        }

        // Fallback: add locally (mock mode or ChatInterface builder flow)
        const newAgent: Agent = {
            id: Math.random().toString(36).substr(2, 9),
            name: agentData.name || 'New Agent',
            description: agentData.description || 'A new AI agent',
            model: agentData.model || 'GPT-4o',
            status: 'idle',
            tasksCompleted: 0,
            avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${agentData.name}`,
            role: agentData.role || 'General',
            lastActive: 'Never',
            type: agentData.type || 'chat',
            workspaceId: currentWorkspace?.id, // Set workspace ID for proper counting
        };
        dispatch(addAgent(newAgent));
        toast.success("Agent created successfully!");
    };

    const handleStartStopAgent = async (agent: Agent) => {
        const newStatus: Agent['status'] = agent.status === 'running' ? 'idle' : 'running';
        const newIsActive = newStatus === 'running';

        if (isMock) {
            dispatch(updateAgent({ ...agent, status: newStatus, isActive: newIsActive, lastActive: 'Just now', lastActiveTimestamp: Date.now() }));
            toast.success(newStatus === 'running' ? `${agent.name} started` : `${agent.name} stopped`);
            return;
        }

        try {
            const response = await api.updateAgent(agent.id, { isActive: newIsActive });
            const updatedAgent = response.data
                ? normalizeUpdatedAgent(response.data, {
                    ...agent,
                    status: newStatus,
                    isActive: newIsActive,
                    lastActive: 'Just now',
                    lastActiveTimestamp: Date.now(),
                })
                : { ...agent, status: newStatus, isActive: newIsActive, lastActive: 'Just now', lastActiveTimestamp: Date.now() };
            dispatch(updateAgent(updatedAgent));
            toast.success(newStatus === 'running' ? `${agent.name} started` : `${agent.name} stopped`);
        } catch {
            toast.error(friendlyErrorMessage(undefined, 'Couldn\'t update agent status — please try again.'));
        }
    };

    const handleEditAgent = async (agent: Agent, data: { name: string; description: string }) => {
        if (isMock) {
            dispatch(updateAgent({ ...agent, name: data.name, description: data.description }));
            toast.success("Agent updated successfully!");
            return;
        }
        try {
            const response = await api.updateAgent(agent.id, { name: data.name, description: data.description });
            const updatedAgent = response.data
                ? normalizeUpdatedAgent(response.data, { ...agent, name: data.name, description: data.description })
                : { ...agent, name: data.name, description: data.description };
            dispatch(updateAgent(updatedAgent));
            toast.success("Agent updated successfully!");
        } catch {
            toast.error(friendlyErrorMessage(undefined, 'Something went wrong while saving — please try again.'));
        }
    };

    const handleDeleteAgent = async (agent: Agent) => {
        if (isMock) {
            dispatch(removeAgent(agent.id));
            toast.success(`${agent.name} deleted`);
            return;
        }
        try {
            await api.deleteAgent(agent.id);
            dispatch(removeAgent(agent.id));
            toast.success(`${agent.name} deleted`);
        } catch {
            toast.error(friendlyErrorMessage(undefined, `Couldn\'t delete ${agent.name} — please try again.`));
        }
    };

    const handleRetryAgentCreation = async (agent: Agent, mode: 'existing' | 'new' = 'existing') => {
        if (agent.status !== 'error') {
            toast.info('Retry is only available for failed agents.');
            return;
        }

        if (isMock) {
            toast.info('Retry flow is disabled in mock mode.');
            return;
        }

        const retryWithExisting = mode === 'existing'
            ? true
            : mode === 'new'
                ? false
                : window.confirm(
                    'Retry with existing files?\n\nClick "OK" to reuse existing files.\nClick "Cancel" to choose new files.',
                );

        if (!retryWithExisting) {
            if (!currentWorkspace?.id) {
                toast.error('Workspace not found.');
                return;
            }
            try {
                const filesResponse = await api.getKnowledgeBaseFiles(currentWorkspace.id);
                const files = (filesResponse.data ?? []).filter((item) => item.type !== 'folder');
                if (!files.length) {
                    toast.error('No knowledge base files available. Upload files first.');
                    return;
                }
                setRetryTargetAgent(agent);
                setKbFilesForRetry(files);
                setIsRetryKbPickerOpen(true);
            } catch (error) {
                toast.error(friendlyErrorMessage(error, 'Couldn\'t load knowledge base files — please try again.'));
            }
            return;
        }

        await triggerRetryAgentCreation(agent, undefined);
    };

    const triggerRetryAgentCreation = async (agent: Agent, selectedFileIds?: string[]) => {
        if (agent.status !== 'error') {
            toast.info('Retry is only available for failed agents.');
            return;
        }

        const existingQueueItem = creationQueue.find((item) => item.agentId === agent.id);
        if (existingQueueItem) {
            dispatch(updateCreationQueueItem({
                id: existingQueueItem.id,
                status: 'queued',
                createdAt: Date.now(),
            }));
        } else {
            dispatch(addToCreationQueue({
                id: `retry-${agent.id}-${Date.now()}`,
                name: agent.name,
                status: 'queued',
                agentId: agent.id,
                createdAt: Date.now(),
            }));
        }

        try {
            const response = await api.retryAgentCreation(agent.id, {
                fileIds: selectedFileIds,
            });
            const retryData = response.data;
            const queueItem = creationQueue.find((item) => item.agentId === agent.id);
            if (queueItem && retryData?.typeConfig) {
                dispatch(updateCreationQueueItem({
                    id: queueItem.id,
                    status: 'queued',
                    estimatedCompletionAt: retryData.typeConfig.estimatedCompletionAt,
                    estimatedQueueSeconds: retryData.typeConfig.estimatedQueueSeconds,
                    estimatedDurationSeconds: retryData.typeConfig.estimatedDurationSeconds,
                }));
            }
            toast.success(`${agent.name} retry started.`);
            await fetchAgents();
        } catch (error) {
            const message = friendlyErrorMessage(error, 'Agent retry failed — please check your files and try again.');
            toast.error(message);
            const queueItem = creationQueue.find((item) => item.agentId === agent.id);
            if (queueItem) {
                dispatch(updateCreationQueueItem({
                    id: queueItem.id,
                    status: 'failed',
                }));
            }
        }
    };

    const handleRetryKbSelect = async (files: KnowledgeBaseFile[]) => {
        setIsRetryKbPickerOpen(false);
        const targetAgent = retryTargetAgent;
        setRetryTargetAgent(null);
        if (!targetAgent) {
            return;
        }
        if (!files.length) {
            toast.info('Retry cancelled.');
            return;
        }
        const fileIds = files.map((file) => file.id);
        await triggerRetryAgentCreation(targetAgent, fileIds);
    };

    return (
        <>
            <ManageWorkspacesDialog
                isOpen={isManageWorkspacesOpen}
                onClose={() => setIsManageWorkspacesOpen(false)}
                workspaces={workspacesWithSuccessfulCounts}
                currentWorkspace={currentWorkspaceWithSuccessfulCount || workspacesWithSuccessfulCounts[0]}
                onCreateWorkspace={handleCreateWorkspace}
                onEditWorkspace={handleEditWorkspace}
                onDeleteWorkspace={handleDeleteWorkspace}
                canCreateWorkspace={canCreateWorkspace}
                canEditWorkspace={canEditWorkspace}
                canDeleteWorkspace={canDeleteWorkspace}
            />

            <Dashboard
                agents={agents}
                stats={stats}
                loading={loading}
                error={error}
                creationQueue={creationQueue}
                nextRefreshLabel={nextRefreshLabel}
                onSelectAgent={(agent) => {
                    if (agent.status === 'error') {
                        toast.error('This agent failed ingestion. Retry creation before opening chat.');
                        return;
                    }
                    router.push(`/agent/${agent.id}${isMock ? '?mock=true' : ''}`);
                }}
                onCreateAgent={handleAgentCreated}
                onStartStopAgent={handleStartStopAgent}
                onRetryAgentCreation={handleRetryAgentCreation}
                onEditAndRetry={(agent) => handleRetryAgentCreation(agent, 'new')}
                onEditAgent={handleEditAgent}
                onDeleteAgent={handleDeleteAgent}
                workspaces={workspacesWithSuccessfulCounts}
                currentWorkspace={currentWorkspaceWithSuccessfulCount || workspacesWithSuccessfulCounts[0]}
                onSelectWorkspace={(w) => dispatch(setCurrentWorkspace(w))}
                onOpenManageWorkspaces={() => setIsManageWorkspacesOpen(true)}
                onRefreshAgents={fetchAgents}
            />
            <KnowledgeBasePickerModal
                isOpen={isRetryKbPickerOpen}
                onClose={() => {
                    setIsRetryKbPickerOpen(false);
                    setRetryTargetAgent(null);
                }}
                onSelect={handleRetryKbSelect}
                files={kbFilesForRetry}
                initialSelected={[]}
            />
        </>
    );
}

// Wrap in Suspense because useSearchParams() requires it
export default function DashboardPage() {
    return (
        <Suspense fallback={null}>
            <DashboardContent />
        </Suspense>
    );
}
