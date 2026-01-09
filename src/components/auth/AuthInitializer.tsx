'use client';

import { useAuthInitialization } from '@/hooks/useAuthInitialization';
import { useAppSelector } from '@/store/hooks';

interface AuthInitializerProps {
  children: React.ReactNode;
}

export function AuthInitializer({ children }: AuthInitializerProps) {
  const { isLoading } = useAppSelector((state) => state.auth);
  const { isInitialized } = useAuthInitialization();

  // Show loading state during authentication initialization
  if (isLoading || !isInitialized) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          <p className="text-gray-600">Initializing...</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}