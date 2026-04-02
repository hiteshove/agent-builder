import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import type { Agent, AgentCreationQueueItem, AgentCreationQueueStatus, DashboardStats } from '@/types/api';

interface AgentState {
    agents: Agent[];
    stats: DashboardStats | null;
    currentAgent: Agent | null;
    loading: boolean;
    error: string | null;
    creationQueue: AgentCreationQueueItem[];
}

const initialState: AgentState = {
    agents: [],
    stats: null,
    currentAgent: null,
    loading: true,
    error: null,
    creationQueue: [],
};

const agentSlice = createSlice({
    name: 'agent',
    initialState,
    reducers: {
        setAgents(state, action: PayloadAction<Agent[]>) {
            state.agents = action.payload;
        },
        setStats(state, action: PayloadAction<DashboardStats | null>) {
            state.stats = action.payload;
        },
        addAgent(state, action: PayloadAction<Agent>) {
            state.agents.push(action.payload);
        },
        updateAgent(state, action: PayloadAction<Agent>) {
            const index = state.agents.findIndex(a => a.id === action.payload.id);
            if (index !== -1) {
                state.agents[index] = action.payload;
            }
        },
        removeAgent(state, action: PayloadAction<string>) {
            state.agents = state.agents.filter(a => a.id !== action.payload);
        },
        setCurrentAgent(state, action: PayloadAction<Agent | null>) {
            state.currentAgent = action.payload;
        },
        setLoading(state, action: PayloadAction<boolean>) {
            state.loading = action.payload;
        },
        setError(state, action: PayloadAction<string | null>) {
            state.error = action.payload;
        },
        clearAgents(state) {
            state.agents = [];
            state.stats = null;
            state.currentAgent = null;
            state.loading = false;
            state.error = null;
            state.creationQueue = [];
        },
        addToCreationQueue(
            state,
            action: PayloadAction<{
                id: string;
                name: string;
                status?: AgentCreationQueueStatus;
                createdAt?: number;
                agentId?: string;
                estimatedCompletionAt?: string;
                estimatedQueueSeconds?: number;
                estimatedDurationSeconds?: number;
            }>
        ) {
            state.creationQueue.push({
                id: action.payload.id,
                name: action.payload.name,
                status: action.payload.status ?? 'creating',
                createdAt: action.payload.createdAt ?? Date.now(),
                agentId: action.payload.agentId,
                estimatedCompletionAt: action.payload.estimatedCompletionAt,
                estimatedQueueSeconds: action.payload.estimatedQueueSeconds,
                estimatedDurationSeconds: action.payload.estimatedDurationSeconds,
            });
        },
        updateCreationQueueItem(
            state,
            action: PayloadAction<{
                id: string;
                status?: AgentCreationQueueStatus;
                agentId?: string;
                createdAt?: number;
                estimatedCompletionAt?: string;
                estimatedQueueSeconds?: number;
                estimatedDurationSeconds?: number;
            }>
        ) {
            const item = state.creationQueue.find(q => q.id === action.payload.id);
            if (item) {
                if (action.payload.status) {
                    item.status = action.payload.status;
                }
                if (action.payload.agentId) {
                    item.agentId = action.payload.agentId;
                }
                if (typeof action.payload.createdAt === 'number') {
                    item.createdAt = action.payload.createdAt;
                }
                if (action.payload.estimatedCompletionAt) {
                    item.estimatedCompletionAt = action.payload.estimatedCompletionAt;
                }
                if (typeof action.payload.estimatedQueueSeconds === 'number') {
                    item.estimatedQueueSeconds = action.payload.estimatedQueueSeconds;
                }
                if (typeof action.payload.estimatedDurationSeconds === 'number') {
                    item.estimatedDurationSeconds = action.payload.estimatedDurationSeconds;
                }
            }
        },
        removeFromCreationQueue(state, action: PayloadAction<string>) {
            state.creationQueue = state.creationQueue.filter(q => q.id !== action.payload);
        },
        clearCreationQueue(state) {
            state.creationQueue = state.creationQueue.filter(q => q.status === 'creating' || q.status === 'queued');
        },
    },
});

export const {
    setAgents,
    setStats,
    addAgent,
    updateAgent,
    removeAgent,
    setCurrentAgent,
    setLoading,
    setError,
    clearAgents,
    addToCreationQueue,
    updateCreationQueueItem,
    removeFromCreationQueue,
    clearCreationQueue,
} = agentSlice.actions;

export default agentSlice.reducer;
