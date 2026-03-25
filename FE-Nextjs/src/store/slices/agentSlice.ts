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
            name: 'Delivery CRM',
            description: 'Manages delivery operations and logistics.',
            model: 'LLaMA 3',
            status: 'running',
            tasksCompleted: 1240,
            avatar: 'https://api.dicebear.com/7.x/bottts/svg?seed=delivery-crm',
            role: 'Operations',
            type: 'dashboard',
            lastActive: '2 mins ago',
            outputChannel: 'email',
            lastActiveTimestamp: Date.now() - 2 * 60 * 1000,
            dashboardData: {
                email: {
                    stats: { sent: 1245, pending: 45, failed: 12 },
                    daily: [
                        { name: 'Mon', sent: 150, pending: 0, failed: 2 },
                        { name: 'Tue', sent: 230, pending: 0, failed: 5 },
                        { name: 'Wed', sent: 180, pending: 0, failed: 1 },
                        { name: 'Thu', sent: 290, pending: 0, failed: 3 },
                        { name: 'Fri', sent: 200, pending: 0, failed: 0 },
                        { name: 'Sat', sent: 110, pending: 0, failed: 1 },
                        { name: 'Sun', sent: 85, pending: 0, failed: 0 },
                    ],
                    status: [
                        { name: 'Delivered', value: 1245, color: 'var(--color-success)' },
                        { name: 'Pending', value: 45, color: 'var(--color-warning)' },
                        { name: 'Failed', value: 12, color: 'var(--color-error)' },
                    ],
                },
                sms: {
                    stats: { sent: 850, pending: 20, failed: 58 },
                    daily: [
                        { name: 'Mon', sent: 120, pending: 0, failed: 8 },
                        { name: 'Tue', sent: 140, pending: 0, failed: 12 },
                        { name: 'Wed', sent: 110, pending: 0, failed: 5 },
                        { name: 'Thu', sent: 180, pending: 0, failed: 15 },
                        { name: 'Fri', sent: 160, pending: 0, failed: 10 },
                        { name: 'Sat', sent: 90, pending: 0, failed: 5 },
                        { name: 'Sun', sent: 50, pending: 0, failed: 3 },
                    ],
                    status: [
                        { name: 'Delivered', value: 850, color: 'var(--color-success)' },
                        { name: 'Pending', value: 20, color: 'var(--color-warning)' },
                        { name: 'Failed', value: 58, color: 'var(--color-error)' },
                    ],
                },
                call: {
                    stats: { sent: 420, pending: 15, failed: 85 },
                    daily: [
                        { name: 'Mon', sent: 60, pending: 0, failed: 12 },
                        { name: 'Tue', sent: 80, pending: 0, failed: 15 },
                        { name: 'Wed', sent: 70, pending: 0, failed: 10 },
                        { name: 'Thu', sent: 90, pending: 0, failed: 20 },
                        { name: 'Fri', sent: 75, pending: 0, failed: 18 },
                        { name: 'Sat', sent: 30, pending: 0, failed: 5 },
                        { name: 'Sun', sent: 15, pending: 0, failed: 5 },
                    ],
                    status: [
                        { name: 'Completed', value: 420, color: 'var(--color-success)' },
                        { name: 'Ongoing', value: 15, color: 'var(--color-warning)' },
                        { name: 'Dropped', value: 85, color: 'var(--color-error)' },
                    ],
                },
            }
        },
        {
            id: '2',
            name: 'Customer Support',
            description: 'Handles incoming support tickets.',
            model: 'GPT-4o',
            status: 'running',
            tasksCompleted: 1240,
            avatar: 'https://api.dicebear.com/7.x/bottts/svg?seed=customer-support',
            role: 'Support',
            type: 'chat',
            lastActive: '2 mins ago',
            lastActiveTimestamp: Date.now() - 2 * 60 * 1000
        },
        {
            id: '3',
            name: 'Sales Voice Bot',
            description: 'Outbound sales calls and qualification.',
            model: 'Claude 3.5',
            status: 'idle',
            tasksCompleted: 850,
            avatar: 'https://api.dicebear.com/7.x/bottts/svg?seed=sales-voice-bot',
            role: 'Sales',
            type: 'voice',
            lastActive: '1 hour ago',
            lastActiveTimestamp: Date.now() - 60 * 60 * 1000
        },
        {
            id: '4',
            name: 'Legacy Dashboard',
            description: 'Embedded legacy admin panel.',
            model: 'GPT-4o',
            status: 'running',
            tasksCompleted: 2300,
            avatar: 'https://api.dicebear.com/7.x/bottts/svg?seed=legacy-dashboard',
            role: 'Admin',
            type: 'iframe',
            websiteUrl: 'https://www.buyautoparts.com',
            lastActive: 'Just now',
            lastActiveTimestamp: Date.now()
        },
        {
            id: '5',
            name: 'Payment Service',
            description: 'REST API for payment processing.',
            model: 'GPT-3.5',
            status: 'paused',
            tasksCompleted: 4500,
            avatar: 'https://api.dicebear.com/7.x/bottts/svg?seed=payment-service',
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
        clearAgents(state) {
            state.agents = [];
            state.currentAgent = null;
            state.loading = false;
            state.error = null;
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
    setError,
    clearAgents
} = agentSlice.actions;

export default agentSlice.reducer;
