import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface AIState {
    defaultModel: string;
    temperature: number;
    isInitialized: boolean;
}

const initialState: AIState = {
    defaultModel: 'GPT-4o',
    temperature: 0.7,
    isInitialized: false,
};

const loadFromStorage = (): Partial<AIState> => {
    if (typeof window === 'undefined') return {};
    try {
        const stored = localStorage.getItem('aiSettings');
        return stored ? JSON.parse(stored) : {};
    } catch {
        return {};
    }
};

const saveToStorage = (state: AIState) => {
    if (typeof window === 'undefined') return;
    try {
        const { defaultModel, temperature } = state;
        localStorage.setItem('aiSettings', JSON.stringify({ defaultModel, temperature }));
    } catch {
        // Ignore
    }
};

const aiSlice = createSlice({
    name: 'ai',
    initialState,
    reducers: {
        initializeAI: (state) => {
            if (state.isInitialized) return;
            const stored = loadFromStorage();
            if (stored.defaultModel) state.defaultModel = stored.defaultModel;
            if (stored.temperature !== undefined) state.temperature = stored.temperature;
            state.isInitialized = true;
        },
        setDefaultModel(state, action: PayloadAction<string>) {
            state.defaultModel = action.payload;
            saveToStorage(state);
        },
        setTemperature(state, action: PayloadAction<number>) {
            state.temperature = action.payload;
            saveToStorage(state);
        },
        resetAISettings(state) {
            state.defaultModel = 'GPT-4o';
            state.temperature = 0.7;
            saveToStorage(state);
        }
    },
});

export const { initializeAI, setDefaultModel, setTemperature, resetAISettings } = aiSlice.actions;

export default aiSlice.reducer;
