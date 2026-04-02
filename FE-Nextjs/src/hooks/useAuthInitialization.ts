import { useEffect, useRef, useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { setUser, setWorkspaces, clearAuth, setLoading, setToken } from '@/store/authSlice';
import { setCompanyRole, clearProfile } from '@/store/slices/userProfileSlice';
import { clearWorkspaces } from '@/store/slices/workspaceSlice';
import { clearAgents } from '@/store/slices/agentSlice';
import { clearConnectors } from '@/store/slices/connectorSlice';
import { clearWorkflows } from '@/store/slices/workflowSlice';
import { api, getAuthToken } from '@/lib/api-client';
import { isTokenValid } from '@/lib/token-utils';

/**
 * Clears all Redux state and localStorage for a clean auth state
 */
const clearAllAuthState = (dispatch: ReturnType<typeof useAppDispatch>) => {
  // Clear all Redux slices
  dispatch(clearAuth());
  dispatch(clearProfile());
  dispatch(clearWorkspaces());
  dispatch(clearAgents());
  dispatch(clearConnectors());
  dispatch(clearWorkflows());

  // Clear localStorage
  if (typeof window !== 'undefined') {
    localStorage.removeItem('userProfile');
    localStorage.removeItem('aiSettings');
    localStorage.removeItem('themePreferences');
  }
};

export const useAuthInitialization = () => {
  const dispatch = useAppDispatch();
  const { isLoading, token: storedToken, user, workspaces } = useAppSelector((state) => state.auth);
  const [isInitialized, setIsInitialized] = useState(false);
  const activeTokenRef = useRef<string | null>(null);
  const authAttemptsRef = useRef(0);

  useEffect(() => {
    const initializeAuth = async () => {
      // Ensure we're on the client side to avoid SSR hydration mismatches
      if (typeof window === 'undefined') {
        setIsInitialized(true);
        return;
      }

      try {
        const cookieToken = getAuthToken();
        const token = storedToken ?? cookieToken ?? null;
        const hasTokenChanged = activeTokenRef.current !== token;

        if (!token) {
          if (activeTokenRef.current) {
            activeTokenRef.current = null;
          }
          if (storedToken) {
            dispatch(setToken(null));
          }
          // Clear all state when no token exists
          clearAllAuthState(dispatch);
          setIsInitialized(true);
          return;
        }

        // Enhanced token validation with better error handling
        let isValid = false;
        try {
          isValid = isTokenValid(token);
        } catch (error) {
          console.warn('Token validation failed:', error);
          isValid = false;
        }

        if (!isValid) {
          console.warn('Token is expired or invalid, clearing auth');
          activeTokenRef.current = null;
          // Clear all state when token is invalid
          clearAllAuthState(dispatch);
          setIsInitialized(true);
          return;
        }

        if (!storedToken && cookieToken) {
          dispatch(setToken(cookieToken));
        }

        // Skip refetch if we already have user and workspaces and token unchanged
        if (!hasTokenChanged && user && workspaces.length > 0) {
          setIsInitialized(true);
          return;
        }

        if (authAttemptsRef.current >= 2) {
          console.warn('Max auth intialization attempts reached, stopping.');
          setIsInitialized(true);
          return;
        }

        activeTokenRef.current = token;
        authAttemptsRef.current += 1;

        try {
          dispatch(setLoading(true));

          const userResponse = await api.getAboutMe();
          if (!userResponse.data || userResponse.error) {
            console.warn(`Failed to fetch user profile (Attempt ${authAttemptsRef.current}/2):`, userResponse.error);
            // If API call fails due to invalid token, clear all auth state
            if (userResponse.status === 401) {
              clearAllAuthState(dispatch);
            }
            setIsInitialized(true);
            return;
          }

          dispatch(setUser(userResponse.data));
          dispatch(setCompanyRole(userResponse.data.companyRole ?? null));

          const workspacesResponse = await api.getWorkspaces();
          if (workspacesResponse.data) {
            dispatch(setWorkspaces(workspacesResponse.data));
          } else {
            console.warn('Failed to fetch workspaces:', workspacesResponse.error);
          }

        } catch (error) {
          console.error(`Auth initialization failed (Attempt ${authAttemptsRef.current}/2):`, error);
          clearAllAuthState(dispatch);
        } finally {
          dispatch(setLoading(false));
          setIsInitialized(true);
        }
      } catch (error) {
        console.error('Auth initialization error:', error);
        clearAllAuthState(dispatch);
        setIsInitialized(true);
      }
    };

    if (!isLoading) {
      void initializeAuth();
    }
  }, [dispatch, isLoading, storedToken, user, workspaces.length]);

  return { isInitialized };
};