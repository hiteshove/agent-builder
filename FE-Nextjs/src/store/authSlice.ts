import { createSlice, PayloadAction } from '@reduxjs/toolkit';

// User type from API client
interface User {
  id: string;
  email: string;
  name: string;
  provider?: string;
  createdAt?: string;
  updatedAt?: string;
}

// Workspace type from API client
interface Workspace {
  id: string;
  name: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
  ownerId: string;
}

interface AuthState {
  token: string | null;
  user: User | null;
  workspaces: Workspace[];
  currentWorkspace: Workspace | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

// Note: We no longer persist user data or workspaces in session storage
// Only authentication token is managed by api-client for session persistence

// Initial state - no session storage, always start fresh
const initialState: AuthState = {
  token: null,
  user: null,
  workspaces: [],
  currentWorkspace: null,
  isAuthenticated: false,
  isLoading: false,
  error: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setUser: (state, action: PayloadAction<User>) => {
      state.user = action.payload;
      state.isAuthenticated = true;
      state.error = null;
      // No longer persisting to session storage
    },

    setToken: (state, action: PayloadAction<string | null>) => {
      state.token = action.payload;
    },
    
    setWorkspaces: (state, action: PayloadAction<Workspace[]>) => {
      state.workspaces = action.payload;
      console.log(action.payload);
      // No longer persisting to session storage

      // Ensure current workspace stays in sync with available list
      const currentWorkspaceId = state.currentWorkspace?.id;
      const hasCurrentWorkspace = currentWorkspaceId
        ? action.payload.some((workspace) => workspace.id === currentWorkspaceId)
        : false;

      if (action.payload.length === 0) {
        state.currentWorkspace = null;
      } else if (!hasCurrentWorkspace) {
        state.currentWorkspace = action.payload[0];
      }
    },
    
    setCurrentWorkspace: (state, action: PayloadAction<Workspace>) => {
      state.currentWorkspace = action.payload;
      // No longer persisting to session storage
    },
    
    clearAuth: (state) => {
      state.token = null;
      state.user = null;
      state.workspaces = [];
      state.currentWorkspace = null;
      state.isAuthenticated = false;
      state.error = null;
      // No session storage to clear - only token is managed by api-client
    },
    
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },
    
    setError: (state, action: PayloadAction<string>) => {
      state.error = action.payload;
      state.isLoading = false;
    },
    
    clearError: (state) => {
      state.error = null;
    },

    // Remove hydrate function as we no longer use session storage for user data
  },
});

export const { 
  setUser, 
  setToken,
  setWorkspaces, 
  setCurrentWorkspace, 
  clearAuth, 
  setLoading, 
  setError, 
  clearError
} = authSlice.actions;

export default authSlice.reducer;