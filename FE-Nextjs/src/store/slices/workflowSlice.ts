import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { Node, Edge } from '@xyflow/react';

export interface WorkflowData {
    id: string;
    name: string;
    description: string;
    nodes: Node[];
    edges: Edge[];
    status: 'active' | 'inactive' | 'draft';
    color: string;
    template?: string;
    lastRun?: string;
    createdAt: string;
    updatedAt: string;
}

export interface WorkflowSettings {
    autoSave: boolean;
    autoSaveInterval: number; // in seconds
    showMinimap: boolean;
    showGrid: boolean;
    snapToGrid: boolean;
    gridSize: number;
    defaultEdgeType: 'smoothstep' | 'bezier' | 'straight';
    animateEdges: boolean;
}

interface WorkflowState {
    workflows: WorkflowData[];
    currentWorkflow: WorkflowData | null;
    settings: WorkflowSettings;
    loading: boolean;
    saving: boolean;
    error: string | null;
}

const defaultSettings: WorkflowSettings = {
    autoSave: true,
    autoSaveInterval: 30,
    showMinimap: true,
    showGrid: true,
    snapToGrid: true,
    gridSize: 20,
    defaultEdgeType: 'smoothstep',
    animateEdges: false,
};

const initialState: WorkflowState = {
    workflows: [
        {
            id: '1',
            name: 'Customer Onboarding Flow',
            description: 'Automated workflow for new customer registration and welcome sequence',
            nodes: [],
            edges: [],
            status: 'active',
            color: '#10b981',
            createdAt: '2024-01-05',
            updatedAt: '2024-01-05',
            lastRun: '2 hours ago',
        },
        {
            id: '2',
            name: 'Lead Qualification Pipeline',
            description: 'Multi-stage lead scoring and routing to sales teams',
            nodes: [],
            edges: [],
            status: 'active',
            color: '#3b82f6',
            createdAt: '2024-01-04',
            updatedAt: '2024-01-04',
            lastRun: '5 mins ago',
        },
        {
            id: '3',
            name: 'Content Approval Process',
            description: 'Review and approval workflow for blog posts and marketing materials',
            nodes: [],
            edges: [],
            status: 'active',
            color: '#f59e0b',
            createdAt: '2024-01-03',
            updatedAt: '2024-01-03',
            lastRun: 'Yesterday',
        },
        {
            id: '4',
            name: 'Data Processing Pipeline',
            description: 'ETL workflow for daily data synchronization and transformation',
            nodes: [],
            edges: [],
            status: 'draft',
            color: '#8b5cf6',
            createdAt: '2024-01-02',
            updatedAt: '2024-01-02',
        },
    ],
    currentWorkflow: null,
    settings: defaultSettings,
    loading: false,
    saving: false,
    error: null,
};

const workflowSlice = createSlice({
    name: 'workflow',
    initialState,
    reducers: {
        // Workflow CRUD
        setWorkflows(state, action: PayloadAction<WorkflowData[]>) {
            state.workflows = action.payload;
        },

        addWorkflow(state, action: PayloadAction<WorkflowData>) {
            state.workflows.unshift(action.payload);
        },

        updateWorkflow(state, action: PayloadAction<WorkflowData>) {
            const index = state.workflows.findIndex(w => w.id === action.payload.id);
            if (index !== -1) {
                state.workflows[index] = {
                    ...action.payload,
                    updatedAt: new Date().toISOString()
                };
            }
            if (state.currentWorkflow?.id === action.payload.id) {
                state.currentWorkflow = {
                    ...action.payload,
                    updatedAt: new Date().toISOString()
                };
            }
        },

        removeWorkflow(state, action: PayloadAction<string>) {
            state.workflows = state.workflows.filter(w => w.id !== action.payload);
            if (state.currentWorkflow?.id === action.payload) {
                state.currentWorkflow = null;
            }
        },

        duplicateWorkflow(state, action: PayloadAction<string>) {
            const workflow = state.workflows.find(w => w.id === action.payload);
            if (workflow) {
                const duplicated: WorkflowData = {
                    ...workflow,
                    id: `${workflow.id}-copy-${Date.now()}`,
                    name: `${workflow.name} (Copy)`,
                    status: 'draft',
                    lastRun: undefined,
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString(),
                };
                state.workflows.unshift(duplicated);
            }
        },

        // Current workflow
        setCurrentWorkflow(state, action: PayloadAction<WorkflowData | null>) {
            state.currentWorkflow = action.payload;
        },

        updateCurrentWorkflowNodes(state, action: PayloadAction<Node[]>) {
            if (state.currentWorkflow) {
                state.currentWorkflow.nodes = action.payload;
            }
        },

        updateCurrentWorkflowEdges(state, action: PayloadAction<Edge[]>) {
            if (state.currentWorkflow) {
                state.currentWorkflow.edges = action.payload;
            }
        },

        updateCurrentWorkflowName(state, action: PayloadAction<string>) {
            if (state.currentWorkflow) {
                state.currentWorkflow.name = action.payload;
            }
        },

        // Save current workflow to list
        saveCurrentWorkflow(state) {
            if (state.currentWorkflow) {
                const index = state.workflows.findIndex(w => w.id === state.currentWorkflow!.id);
                const updatedWorkflow = {
                    ...state.currentWorkflow,
                    updatedAt: new Date().toISOString(),
                };
                if (index !== -1) {
                    state.workflows[index] = updatedWorkflow;
                } else {
                    state.workflows.unshift(updatedWorkflow);
                }
                state.currentWorkflow = updatedWorkflow;
            }
        },

        // Settings
        updateSettings(state, action: PayloadAction<Partial<WorkflowSettings>>) {
            state.settings = { ...state.settings, ...action.payload };
        },

        resetSettings(state) {
            state.settings = defaultSettings;
        },

        // Loading states
        setLoading(state, action: PayloadAction<boolean>) {
            state.loading = action.payload;
        },

        setSaving(state, action: PayloadAction<boolean>) {
            state.saving = action.payload;
        },

        setError(state, action: PayloadAction<string | null>) {
            state.error = action.payload;
        },

        // Clear all workflows (used on logout)
        clearWorkflows(state) {
            state.workflows = [];
            state.currentWorkflow = null;
            state.loading = false;
            state.saving = false;
            state.error = null;
        },
    },
});

export const {
    setWorkflows,
    addWorkflow,
    updateWorkflow,
    removeWorkflow,
    duplicateWorkflow,
    setCurrentWorkflow,
    updateCurrentWorkflowNodes,
    updateCurrentWorkflowEdges,
    updateCurrentWorkflowName,
    saveCurrentWorkflow,
    updateSettings,
    resetSettings,
    setLoading,
    setSaving,
    setError,
    clearWorkflows,
} = workflowSlice.actions;

export default workflowSlice.reducer;
