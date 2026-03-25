import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export interface Connector {
    id: string;
    name: string;
    type: 'google_drive' | 'github' | 'notion' | 'custom';
    description: string;
    icon: string;
    isConnected: boolean;
    config?: Record<string, string>;
    lastSyncedAt?: string;
}

interface ConnectorState {
    connectors: Connector[];
    isLoading: boolean;
    error: string | null;
}

const initialState: ConnectorState = {
    connectors: [
        {
            id: 'google_drive',
            name: 'Google Drive',
            type: 'google_drive',
            description: 'Access and manage files in your Google Drive.',
            icon: 'HardDrive',
            isConnected: true,
            lastSyncedAt: new Date().toISOString()
        },
        {
            id: 'github',
            name: 'GitHub',
            type: 'github',
            description: 'Sync repositories, issues, and pull requests.',
            icon: 'Github',
            isConnected: true,
            lastSyncedAt: new Date().toISOString()
        }
    ],
    isLoading: false,
    error: null,
};

const connectorSlice = createSlice({
    name: 'connector',
    initialState,
    reducers: {
        setConnectors: (state, action: PayloadAction<Connector[]>) => {
            state.connectors = action.payload;
        },
        addConnector: (state, action: PayloadAction<Connector>) => {
            state.connectors.push(action.payload);
        },
        updateConnector: (state, action: PayloadAction<Connector>) => {
            const index = state.connectors.findIndex(c => c.id === action.payload.id);
            if (index !== -1) {
                state.connectors[index] = action.payload;
            }
        },
        deleteConnector: (state, action: PayloadAction<string>) => {
            state.connectors = state.connectors.filter(c => c.id !== action.payload);
        },
        setConnectorStatus: (state, action: PayloadAction<{ id: string; isConnected: boolean }>) => {
            const connector = state.connectors.find(c => c.id === action.payload.id);
            if (connector) {
                connector.isConnected = action.payload.isConnected;
                if (action.payload.isConnected) {
                    connector.lastSyncedAt = new Date().toISOString();
                }
            }
        },
        setLoading: (state, action: PayloadAction<boolean>) => {
            state.isLoading = action.payload;
        },
        setError: (state, action: PayloadAction<string | null>) => {
            state.error = action.payload;
        },
        clearConnectors: (state) => {
            state.connectors = [];
            state.isLoading = false;
            state.error = null;
        },
    },
});

export const {
    setConnectors,
    addConnector,
    updateConnector,
    deleteConnector,
    setConnectorStatus,
    setLoading,
    setError,
    clearConnectors,
} = connectorSlice.actions;

export default connectorSlice.reducer;
