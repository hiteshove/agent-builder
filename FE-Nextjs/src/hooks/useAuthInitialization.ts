import { useEffect, useRef, useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { setUser, setWorkspaces, clearAuth, setLoading, setToken } from '@/store/authSlice';
import { setCompanyRole } from '@/store/slices/userProfileSlice';
import { api, getAuthToken } from '@/lib/api-client';
import { isTokenValid } from '@/lib/token-utils';

export const useAuthInitialization = () => {
  const dispatch = useAppDispatch();
  const { isLoading, token: storedToken, user, workspaces } = useAppSelector((state) => state.auth);
  const [isInitialized, setIsInitialized] = useState(false);
  const activeTokenRef = useRef<string | null>(null);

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
          dispatch(clearAuth());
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
          dispatch(clearAuth());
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

        activeTokenRef.current = token;

        try {
          dispatch(setLoading(true));

          const userResponse = await api.getAboutMe();
          if (!userResponse.data || userResponse.error) {
            console.warn('Failed to fetch user profile:', userResponse.error);
            // If API call fails due to invalid token, clear auth state
            if (userResponse.status === 401) {
              dispatch(clearAuth());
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
          console.error('Auth initialization failed:', error);
          dispatch(clearAuth());
        } finally {
          dispatch(setLoading(false));
          setIsInitialized(true);
        }
      } catch (error) {
        console.error('Auth initialization error:', error);
        dispatch(clearAuth());
        setIsInitialized(true);
      }
    };

    if (!isLoading) {
      void initializeAuth();
    }
  }, [dispatch, isLoading, storedToken, user, workspaces.length]);

  return { isInitialized };
};