'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';

interface AuthRouteGuardProps {
  children: React.ReactNode;
  redirectTo?: string;
}

/**
 * Route guard for authentication pages
 * Redirects authenticated users away from auth pages (login, signup, etc.)
 */
export function AuthRouteGuard({ 
  children, 
  redirectTo = '/workspace' 
}: AuthRouteGuardProps) {
  const router = useRouter();
  const { isAuthenticated, isLoading } = useAuth();
  const hasRedirectedRef = useRef(false);
  
  useEffect(() => {
    // Prevent multiple redirects
    if (hasRedirectedRef.current) {
      return;
    }

    // Don't redirect during loading state
    if (isLoading) {
      return;
    }

    if (isAuthenticated) {
      // console.log('User is already authenticated, redirecting from auth page');
      hasRedirectedRef.current = true;
      router.replace(redirectTo);
      return;
    }
  }, [isAuthenticated, isLoading, router, redirectTo]);

  // Show loading during the authentication check
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center space-y-4">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <p className="text-gray-600 text-sm">Checking authentication...</p>
        </div>
      </div>
    );
  }

  // Check current authentication state
  if (isAuthenticated && !hasRedirectedRef.current) {
    return null;
  }

  return <>{children}</>;
}