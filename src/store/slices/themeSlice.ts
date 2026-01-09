import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import type { ThemeMode } from '@/config/themes';

interface ThemeState {
  mode: ThemeMode;
  isCompact: boolean;
  isInitialized: boolean;
}

const initialState: ThemeState = {
  mode: 'light',
  isCompact: false,
  isInitialized: false,
};

// Load theme from localStorage
const loadFromStorage = (): Partial<ThemeState> => {
  if (typeof window === 'undefined') return {};
  try {
    const stored = localStorage.getItem('themePreferences');
    return stored ? JSON.parse(stored) : {};
  } catch {
    return {};
  }
};

// Save theme to localStorage
const saveToStorage = (state: ThemeState) => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem('themePreferences', JSON.stringify({
      mode: state.mode,
      isCompact: state.isCompact,
    }));
  } catch {
    // Ignore storage errors
  }
};

export const themeSlice = createSlice({
  name: 'theme',
  initialState,
  reducers: {
    // Initialize theme from localStorage (call once on app load)
    initializeTheme: (state) => {
      if (state.isInitialized) return;
      
      const stored = loadFromStorage();
      state.mode = stored.mode || 'light';
      state.isCompact = stored.isCompact || false;
      state.isInitialized = true;
    },
    
    // Set theme mode
    setTheme: (state, action: PayloadAction<ThemeMode>) => {
      state.mode = action.payload;
      saveToStorage(state);
    },
    
    // Toggle compact mode
    toggleCompactMode: (state) => {
      state.isCompact = !state.isCompact;
      saveToStorage(state);
    },
    
    // Set compact mode explicitly
    setCompactMode: (state, action: PayloadAction<boolean>) => {
      state.isCompact = action.payload;
      saveToStorage(state);
    },
  },
});

export const { initializeTheme, setTheme, toggleCompactMode, setCompactMode } = themeSlice.actions;
export default themeSlice.reducer;
