import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { setWorkspaces, setCurrentWorkspace, addWorkspace } from '@/store/slices/workspaceSlice';
import { api } from '@/lib/api-client';
import { CreateWorkspaceDialog } from '@/components/workspace/CreateWorkspaceDialog';
import { Button } from '@/components/ui/button';
import type { Workspace } from '@/store/slices/workspaceSlice';
import styles from './WorkspaceSettings.module.scss';

type ActionState = {
  id: string;
  type: 'switch' | 'delete';
} | null;

export default function WorkspaceSettings() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { workspaces, currentWorkspace } = useAppSelector((state) => state.workspace);

  const [loading, setLoading] = useState(false);
  const [actionState, setActionState] = useState<ActionState>(null);
  const [error, setError] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editWorkspace, setEditWorkspace] = useState<Workspace | null>(null);

  const fetchWorkspaces = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await api.getWorkspaces();

      if (response.data) {
        // Map API workspace to Slice workspace if needed, assuming match for now
        // Note: API might return different structure than Slice expects (color/icon vs description/ownerId)
        // For migration speed, we cast or simple map. 
        // The Slice uses { icon, color, agentCount }. API uses { description, ownerId }.
        // We need to adapt.
        const mappedWorkspaces = response.data.map((w: any) => ({
          id: w.id,
          name: w.name,
          icon: w.icon || 'folder',
          color: w.color || '#10b981',
          agentCount: w.agentCount || 0
        }));
        dispatch(setWorkspaces(mappedWorkspaces));
      } else {
        setError(response.error || 'Failed to load workspaces');
      }
    } catch (err) {
      console.error('Failed to fetch workspaces:', err);
      setError('Failed to fetch workspaces. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [dispatch]);

  const handleOpenCreate = () => {
    setShowCreateModal(true);
    setError(null);
  };

  const handleSwitchWorkspace = (workspace: Workspace) => {
    setActionState({ id: workspace.id, type: 'switch' });

    try {
      dispatch(setCurrentWorkspace(workspace));
      router.push('/dashboard');
    } finally {
      setActionState(null);
    }
  };

  const handleEditWorkspace = (workspace: Workspace) => {
    setEditWorkspace(workspace);
  };

  const handleDeleteWorkspace = async (workspace: Workspace) => {
    if (!confirm(`Delete ${workspace.name}?`)) return;

    setActionState({ id: workspace.id, type: 'delete' });
    try {
      await api.deleteWorkspace(workspace.id);
      fetchWorkspaces();
    } catch (e) {
      console.error(e);
    } finally {
      setActionState(null);
    }
  };

  const handleWorkspaceCreated = (data: { name: string; icon: string; color: string }) => {
    // Create local optimistically
    const newWs: Workspace = {
      id: Math.random().toString(36).substr(2, 9),
      ...data,
      icon: data.icon as any,
      agentCount: 0
    };
    dispatch(addWorkspace(newWs));
    dispatch(setCurrentWorkspace(newWs));

    api.createWorkspace(data as any).catch(console.error);
    setShowCreateModal(false);
  };

  useEffect(() => {
    // Only fetch if empty to avoid overriding
    if (workspaces.length <= 1) fetchWorkspaces();
  }, [fetchWorkspaces, workspaces.length]);

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.headerInfo}>
          <h2 className={styles.title}>Workspace</h2>
          <p className={styles.subtitle}>Organize and customize your workspace.</p>
        </div>
        <div className={styles.actions}>
          <Button variant="outline" size="sm" onClick={fetchWorkspaces} disabled={loading}>
            {loading ? 'Refreshing...' : 'Refresh'}
          </Button>
          <Button variant="default" onClick={handleOpenCreate}>
            New Workspace
          </Button>
        </div>
      </div>

      {error && <div className={styles.errorBanner}>{error}</div>}


      <div className={styles.workspaceList}>
        {loading && workspaces.length === 0 ? (
          <div className={styles.loading}>Loading workspaces...</div>
        ) : workspaces.length === 0 ? (
          <div className={styles.empty}>
            <p>No workspaces found.</p>
            <Button variant="default" size="sm" onClick={handleOpenCreate}>
              Create your first workspace
            </Button>
          </div>
        ) : (
          workspaces.map((workspace) => {
            const isCurrent = currentWorkspace?.id === workspace.id;
            const isDeleting = actionState?.id === workspace.id && actionState.type === 'delete';
            const isSwitching = actionState?.id === workspace.id && actionState.type === 'switch';

            return (
              <div key={workspace.id} className={styles.workspaceCard}>
                <div className={styles.workspaceIcon}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M3 9L12 2L21 9V20C21 20.5304 20.7893 21.0391 20.4142 21.4142C20.0391 21.7893 19.5304 22 19 22H5C4.46957 22 3.96086 21.7893 3.58579 21.4142C3.21071 21.0391 3 20.5304 3 20V9Z"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path d="M9 22V12H15V22" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>

                <div className={styles.workspaceInfo}>
                  <div className={styles.workspaceHeader}>
                    <h3 className={styles.workspaceName}>{workspace.name}</h3>
                    {isCurrent && <span className={styles.activeBadge}>Active</span>}
                  </div>
                  {/* {workspace.description && (
                     <p className={styles.workspaceDescription}>{workspace.description}</p>
                    )} */}
                </div>

                <div className={styles.workspaceActions}>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleSwitchWorkspace(workspace)}
                    disabled={isSwitching || isDeleting || isCurrent}
                  >
                    {isCurrent ? 'Current' : isSwitching ? 'Switching...' : 'Switch'}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleEditWorkspace(workspace)}
                    disabled={isDeleting}
                  >
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className={styles.dangerButton}
                    onClick={() => handleDeleteWorkspace(workspace)}
                    disabled={isDeleting}
                  >
                    {isDeleting ? 'Removing...' : 'Remove'}
                  </Button>
                </div>
              </div>
            );
          })
        )}
      </div>

      <CreateWorkspaceDialog
        isOpen={showCreateModal}
        onCreate={handleWorkspaceCreated}
        onClose={() => setShowCreateModal(false)}
      />

      {/* Edit not implemented in Dialog yet, using Create for now as placeholder or remove */}
      {/* 
      <CreateWorkspaceDialog
        isOpen={Boolean(editWorkspace)}
        mode="edit"
        workspace={editWorkspace ?? undefined}
        onWorkspaceUpdated={handleWorkspaceUpdated}
        onClose={() => setEditWorkspace(null)}
      /> 
      */}
    </div>
  );
}
