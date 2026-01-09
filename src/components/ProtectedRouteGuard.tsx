'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';

interface ProtectedRouteGuardProps {
  children: React.ReactNode;
  redirectTo?: string;
  requireAuth?: boolean;
}

/**
 * Route guard for protected pages (workspace, dashboard, etc.)
 * Redirects unauthenticated users to login page
 */
export function ProtectedRouteGuard({ 
  children, 
  redirectTo = '/auth',
  requireAuth = true
}: ProtectedRouteGuardProps) {
  const router = useRouter();
  const { isAuthenticated, isLoading, isSessionReady } = useAuth();
  
  useEffect(() => {
    // Only check authentication if required
    if (!requireAuth) {
      return;
    }

    // Don't redirect during loading or on server side
    if (isLoading || typeof window === 'undefined') {
      return;
    }

    // If not authenticated, redirect to login with current path as redirect parameter
    if (!isAuthenticated) {
      const currentPath = window.location.pathname;
      const searchParams = new URLSearchParams();
      
      // Add the current path as a redirect parameter if it's not already an auth page
      if (currentPath && !currentPath.startsWith('/auth')) {
        searchParams.set('redirect', currentPath);
      }
      
      const redirectUrl = searchParams.toString() 
        ? `${redirectTo}?${searchParams.toString()}`
        : redirectTo;
        
      router.replace(redirectUrl);
    }
  }, [isAuthenticated, isLoading, router, redirectTo, requireAuth]);

  // Show loading during authentication check
  if (requireAuth && (isLoading || (isAuthenticated && !isSessionReady))) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  // Don't render protected content if user is not authenticated
  if (requireAuth && !isAuthenticated) {
    return null; // Will redirect via useEffect
  }

  return <>{children}</>;
}