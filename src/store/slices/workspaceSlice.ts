import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export interface Workspace {
    id: string;
    name: string;
    icon: 'folder' | 'briefcase' | 'code' | 'users';
    color: string;
    agentCount: number;
}

interface WorkspaceState {
    workspaces: Workspace[];
    currentWorkspace: Workspace | null;
    loading: boolean;
}

const initialState: WorkspaceState = {
    workspaces: [
        { id: 'personal', name: 'Personal', icon: 'folder', color: '#10b981', agentCount: 13 },
        { id: 'work', name: 'Work', icon: 'folder', color: '#8b5cf6', agentCount: 0 },
    ],
    currentWorkspace: { id: 'personal', name: 'Personal', icon: 'folder', color: '#10b981', agentCount: 0 },
    loading: false,
};

const workspaceSlice = createSlice({
    name: 'workspace',
    initialState,
    reducers: {
        setWorkspaces(state, action: PayloadAction<Workspace[]>) {
            state.workspaces = action.payload;
            if (!state.currentWorkspace && action.payload.length > 0) {
                state.currentWorkspace = action.payload[0];
            }
        },
        setCurrentWorkspace(state, action: PayloadAction<Workspace>) {
            state.currentWorkspace = action.payload;
        },
        addWorkspace(state, action: PayloadAction<Workspace>) {
            state.workspaces.push(action.payload);
        },
        updateWorkspace(state, action: PayloadAction<{ id: string; data: Partial<Workspace> }>) {
            const index = state.workspaces.findIndex(w => w.id === action.payload.id);
            if (index !== -1) {
                state.workspaces[index] = { ...state.workspaces[index], ...action.payload.data };
                // Also update currentWorkspace if it's the one being edited
                if (state.currentWorkspace?.id === action.payload.id) {
                    state.currentWorkspace = { ...state.currentWorkspace, ...action.payload.data };
                }
            }
        },
        removeWorkspace(state, action: PayloadAction<string>) {
            state.workspaces = state.workspaces.filter(w => w.id !== action.payload);
            // If the deleted workspace was current, switch to the first available
            if (state.currentWorkspace?.id === action.payload && state.workspaces.length > 0) {
                state.currentWorkspace = state.workspaces[0];
            }
        },
        setLoading(state, action: PayloadAction<boolean>) {
            state.loading = action.payload;
        },
    },
});

export const { setWorkspaces, setCurrentWorkspace, addWorkspace, updateWorkspace, removeWorkspace, setLoading } = workspaceSlice.actions;
export default workspaceSlice.reducer;
