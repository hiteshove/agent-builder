import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/api-client';
import type { KnowledgeBaseFile } from '@/types/api';

type UseKnowledgeBaseFilesOptions = {
  workspaceId: string | null;
  autoFetch?: boolean;
};

export function useKnowledgeBaseFiles({ workspaceId, autoFetch = true }: UseKnowledgeBaseFilesOptions) {
  const [files, setFiles] = useState<KnowledgeBaseFile[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<'idle' | 'loading' | 'refreshing'>('idle');

  const fetchFiles = useCallback(
    async ({ silent = false }: { silent?: boolean } = {}) => {
      if (!workspaceId) {
        return [] as KnowledgeBaseFile[];
      }

      setStatus(silent ? 'refreshing' : 'loading');

      const response = await api.getKnowledgeBaseChildren(workspaceId, null, 50, 0);

      if (response.error) {
        setError(response.error);
        setFiles([]);
        setStatus('idle');
        return [] as KnowledgeBaseFile[];
      } else {
        setFiles(response.data ?? []);
        setError(null);
      }

      setStatus('idle');
      return response.data ?? [];
    },
    [workspaceId]
  );

  const removeFile = useCallback((fileId: string) => {
    setFiles((previous) => previous.filter((file) => file.id !== fileId));
  }, []);

  const clear = useCallback(() => {
    setFiles([]);
    setError(null);
    setStatus('idle');
  }, []);

  useEffect(() => {
    if (!workspaceId) {
      clear();
      return;
    }

    if (autoFetch) {
      fetchFiles();
    }
  }, [autoFetch, clear, fetchFiles, workspaceId]);

  const derivedState = useMemo(
    () => ({
      isInitialLoading: status === 'loading',
      isRefreshing: status === 'refreshing',
    }),
    [status]
  );

  return {
    files,
    setFiles,
    fetchFiles,
    removeFile,
    clear,
    error,
    ...derivedState,
  };
}
