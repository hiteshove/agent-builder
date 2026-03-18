import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface UserProfileState {
  displayName: string | null;
  avatarUrl: string | null;
  email: string | null;
  plan: string | null;
  companyRole?: 'owner' | 'admin' | 'member' | null;
  isInitialized: boolean;
}

const initialState: UserProfileState = {
  displayName: null,
  avatarUrl: null,
  email: null,
  plan: null,
  companyRole: null,
  isInitialized: false,
};

// Helper to load from localStorage
const loadFromStorage = (): Partial<UserProfileState> => {
  if (typeof window === 'undefined') return {};
  try {
    const stored = localStorage.getItem('userProfile');
    return stored ? JSON.parse(stored) : {};
  } catch {
    return {};
  }
};

// Helper to save to localStorage (only save editable fields)
const saveToStorage = (state: UserProfileState) => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem('userProfile', JSON.stringify({
      displayName: state.displayName,
      avatarUrl: state.avatarUrl,
    }));
  } catch {
    // Ignore storage errors
  }
};

export const userProfileSlice = createSlice({
  name: 'userProfile',
  initialState,
  reducers: {
    // Initialize from session + localStorage overrides (call once on app load)
    initializeFromSession: (state, action: PayloadAction<{
      name?: string | null;
      email?: string | null;
      image?: string | null;
      plan?: string | null;
      companyRole?: 'owner' | 'admin' | 'member' | null;
    } | null>) => {
      if (state.isInitialized) return; // Only initialize once
      
      const sessionUser = action.payload;
      const storedOverrides = loadFromStorage();
      
      // Use localStorage overrides if available, otherwise use session data
      state.displayName = storedOverrides.displayName ?? sessionUser?.name ?? null;
      state.avatarUrl = storedOverrides.avatarUrl !== undefined ? storedOverrides.avatarUrl : (sessionUser?.image ?? null);
      state.email = sessionUser?.email ?? null;
      state.plan = sessionUser?.plan ?? 'Free Plan';
      state.companyRole = sessionUser?.companyRole ?? null;
      state.isInitialized = true;
    },
    
    // Update profile (editable fields only)
    updateProfile: (state, action: PayloadAction<{ displayName?: string; avatarUrl?: string | null }>) => {
      if (action.payload.displayName !== undefined) {
        state.displayName = action.payload.displayName;
      }
      if (action.payload.avatarUrl !== undefined) {
        state.avatarUrl = action.payload.avatarUrl;
      }
      saveToStorage(state);
    },
    
    // Update company role
    setCompanyRole: (state, action: PayloadAction<'owner' | 'admin' | 'member' | null>) => {
      state.companyRole = action.payload;
    },
    
    // Clear profile on logout
    clearProfile: (state) => {
      state.displayName = null;
      state.avatarUrl = null;
      state.email = null;
      state.plan = null;
      state.companyRole = null;
      state.isInitialized = false;
      if (typeof window !== 'undefined') {
        localStorage.removeItem('userProfile');
      }
    },
  },
});

export const { initializeFromSession, updateProfile, setCompanyRole, clearProfile } = userProfileSlice.actions;
export default userProfileSlice.reducer;
