import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import type { Agent } from '@/types/api';

interface AgentState {
    agents: Agent[];
    currentAgent: Agent | null;
    loading: boolean;
    error: string | null;
}

const initialState: AgentState = {
    agents: [
        {
            id: '1',
            name: 'Customer Support',
            description: 'Handles incoming support tickets.',
            model: 'GPT-4o',
            status: 'running',
            tasksCompleted: 1240,
            avatar: 'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=100&h=100&fit=crop',
            role: 'Support',
            type: 'chat',
            lastActive: '2 mins ago',
            lastActiveTimestamp: Date.now() - 2 * 60 * 1000
        },
        {
            id: '2',
            name: 'Sales Voice Bot',
            description: 'Outbound sales calls and qualification.',
            model: 'Claude 3.5',
            status: 'idle',
            tasksCompleted: 850,
            avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=100&h=100&fit=crop',
            role: 'Sales',
            type: 'voice',
            lastActive: '1 hour ago',
            lastActiveTimestamp: Date.now() - 60 * 60 * 1000
        },
        {
            id: '3',
            name: 'Legacy Dashboard',
            description: 'Embedded legacy admin panel.',
            model: 'GPT-4o',
            status: 'running',
            tasksCompleted: 2300,
            avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=100&h=100&fit=crop',
            role: 'Admin',
            type: 'iframe',
            lastActive: 'Just now',
            lastActiveTimestamp: Date.now()
        },
        {
            id: '4',
            name: 'Payment Service',
            description: 'REST API for payment processing.',
            model: 'GPT-3.5',
            status: 'paused',
            tasksCompleted: 4500,
            avatar: 'https://images.unsplash.com/photo-1517849845537-4d257902454a?w=100&h=100&fit=crop',
            role: 'Backend',
            type: 'api',
            lastActive: '1 day ago',
            lastActiveTimestamp: Date.now() - 24 * 60 * 60 * 1000
        }
    ],
    currentAgent: null,
    loading: false,
    error: null,
};

const agentSlice = createSlice({
    name: 'agent',
    initialState,
    reducers: {
        setAgents(state, action: PayloadAction<Agent[]>) {
            state.agents = action.payload;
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
    },
});

export const {
    setAgents,
    addAgent,
    updateAgent,
    removeAgent,
    setCurrentAgent,
    setLoading,
    setError
} = agentSlice.actions;

export default agentSlice.reducer;
