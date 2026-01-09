import { useCallback } from 'react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { setWorkspaces, setCurrentWorkspace, setLoading, setError } from '@/store/authSlice';
import { api } from '@/lib/api-client';
import type { Workspace } from '@/types/api';
import { findWorkspaceByUrl, workspaceNameToUrl } from '@/lib/workspace-utils';

export const useWorkspace = () => {
  const dispatch = useAppDispatch();
  const { workspaces, currentWorkspace, isLoading } = useAppSelector((state) => state.auth);

  const loadWorkspaces = useCallback(async (): Promise<Workspace[]> => {
    try {
      dispatch(setLoading(true));
      const response = await api.getWorkspaces();
      
      if (response.error) {
        dispatch(setError('Failed to fetch workspaces'));
        return [];
      }
      
      if (response.data) {
        dispatch(setWorkspaces(response.data));
        return response.data;
      }
      
      return [];
    } catch (error) {
      console.error('Error loading workspaces:', error);
      dispatch(setError('Failed to load workspaces'));
      return [];
    } finally {
      dispatch(setLoading(false));
    }
  }, [dispatch]);

  const selectWorkspace = useCallback(
    async (workspaceId: string): Promise<Workspace | null> => {
      try {
        // First check if workspace is already in our state
        let targetWorkspace = workspaces.find(ws => ws.id === workspaceId);
        
        if (!targetWorkspace) {
          // If not in state, fetch from API
          const response = await api.getWorkspaceById(workspaceId);
          if (response.error || !response.data) {
            dispatch(setError('Failed to fetch workspace details'));
            return null;
          }
          targetWorkspace = response.data;
        }
        
        dispatch(setCurrentWorkspace(targetWorkspace));
        return targetWorkspace;
      } catch (error) {
        console.error('Error selecting workspace:', error);
        dispatch(setError('Failed to select workspace'));
        return null;
      }
    },
    [dispatch, workspaces]
  );

  const selectWorkspaceByName = useCallback(
    async (urlName: string): Promise<Workspace | null> => {
      try {
        // Check if we have workspaces loaded
        let availableWorkspaces = workspaces;
        
        if (availableWorkspaces.length === 0) {
          availableWorkspaces = await loadWorkspaces();
        }
        
        const targetWorkspace = findWorkspaceByUrl(availableWorkspaces, urlName);
        
        if (!targetWorkspace) {
          return null;
        }
        
        dispatch(setCurrentWorkspace(targetWorkspace));
        return targetWorkspace;
      } catch (error) {
        console.error('Error selecting workspace by name:', error);
        dispatch(setError('Failed to select workspace'));
        return null;
      }
    },
    [dispatch, workspaces, loadWorkspaces]
  );

  const getWorkspaceUrl = useCallback(
    (workspace: Workspace, path?: string): string => {
      const urlName = workspaceNameToUrl(workspace.name);
      const basePath = `/workspace/${urlName}`;
      return path ? `${basePath}/${path}` : basePath;
    },
    []
  );

  return {
    workspaces,
    currentWorkspace,
    isLoading,
    loadWorkspaces,
    selectWorkspace,
    selectWorkspaceByName,
    getWorkspaceUrl,
  };
};