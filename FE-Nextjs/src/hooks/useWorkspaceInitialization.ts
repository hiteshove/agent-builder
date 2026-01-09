'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAppSelector, useAppDispatch } from '@/store/hooks';
import { setWorkspaces, setCurrentWorkspace, clearAuth } from '@/store/authSlice';
import { api } from '@/lib/api-client';
import type { Workspace } from '@/types/api';

export function useWorkspaceInitialization() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { isAuthenticated, workspaces, currentWorkspace, user } = useAppSelector((state) => state.auth);
  
  const [isLoading, setIsLoading] = useState(false);
  const [needsWorkspaceCreation, setNeedsWorkspaceCreation] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchWorkspaces = useCallback(async () => {
    if (!isAuthenticated || !user) return;

    setIsLoading(true);
    setError(null);

    try {
      const response = await api.getWorkspaces();
      
      if (response.status === 200 && response.data) {
        const userWorkspaces = response.data;
        dispatch(setWorkspaces(userWorkspaces));
        
        if (userWorkspaces.length === 0) {
          // No workspaces found, user needs to create one
          setNeedsWorkspaceCreation(true);
        } else {
          // Set the first workspace as current if none is set
          if (!currentWorkspace) {
            dispatch(setCurrentWorkspace(userWorkspaces[0]));
          }
          setNeedsWorkspaceCreation(false);
        }
      } else if (response.status === 401) {
        // Handle unauthorized - clear auth and redirect
        dispatch(clearAuth());
        router.push('/auth');
      } else {
        setError(response.error || 'Failed to fetch workspaces');
      }
    } catch (error: unknown) {
      console.error('Fetch workspaces error:', error);
      
      if (error && typeof error === 'object' && 'response' in error) {
        const axiosError = error as { response?: { status?: number } };
        if (axiosError.response?.status === 401) {
          // Handle 401 error
          dispatch(clearAuth());
          router.push('/auth');
        } else {
          setError('Failed to fetch workspaces');
        }
      } else {
        setError('Failed to fetch workspaces');
      }
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated, user, currentWorkspace, dispatch, router]);

  const createFirstWorkspace = () => {
    setNeedsWorkspaceCreation(true);
  };

  const onWorkspaceCreated = (_workspace: Workspace) => {
    setNeedsWorkspaceCreation(false);
    // The modal handles updating the store and navigation
  };

  // Initialize workspaces when user is authenticated
  useEffect(() => {
    if (isAuthenticated && user && workspaces.length === 0) {
      fetchWorkspaces();
    }
  }, [isAuthenticated, user, workspaces.length, fetchWorkspaces]);

  return {
    isLoading,
    needsWorkspaceCreation,
    error,
    workspaces,
    currentWorkspace,
    fetchWorkspaces,
    createFirstWorkspace,
    onWorkspaceCreated,
    setNeedsWorkspaceCreation,
  };
}