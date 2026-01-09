import { useMemo } from 'react';
import { useAppSelector } from '@/store/hooks';
import { getAuthToken } from '@/lib/api-client';
import { isTokenValid } from '@/lib/token-utils';

/**
 * Hook to check if user is authenticated
 * Combines Redux state and cookie token validation
 */
export const useAuth = () => {
  const { isAuthenticated: isAuthenticatedState, user, isLoading, token: storedToken } = useAppSelector((state) => state.auth);

  const resolvedToken = useMemo(() => {
    // In production builds, there might be SSR/hydration mismatches
    // Only check cookies on the client side
    if (typeof window === 'undefined') return storedToken;
    return storedToken ?? getAuthToken() ?? null;
  }, [storedToken]);

  const hasValidToken = useMemo(() => {
    if (!resolvedToken) return false;
    
    try {
      return isTokenValid(resolvedToken);
    } catch (error) {
      console.warn('Token validation error:', error);
      return false;
    }
  }, [resolvedToken]);
  
  // User is considered authenticated if:
  // 1. Redux state shows authenticated with user data, OR
  // 2. There's a valid token in cookies (before Redux hydration)
  const isLoggedIn = Boolean((isAuthenticatedState && user) || hasValidToken);
  const isSessionReady = Boolean(isAuthenticatedState && user);
  
  return {
    isAuthenticated: isLoggedIn,
    isSessionReady,
    user,
    isLoading,
    hasValidToken,
    token: hasValidToken ? resolvedToken : null
  };
};

/**
 * Hook specifically for checking if user should be redirected from auth pages
 */
export const useAuthRedirect = () => {
  const { isAuthenticated, isLoading } = useAuth();
  
  return {
    shouldRedirect: isAuthenticated && !isLoading,
    isLoading
  };
};