/**
 * API Client
 * Main API service with all endpoint methods using REST-style methods
 */

import { get, post, patch, del } from "./api-request";
import { getAuthToken, setAuthToken } from "./cookie-utils";
import {
  clearCache as clearApiCache,
  clearPendingRequests as clearPendingApiRequests,
  clearAllCache,
} from "./api-cache";
import type {
  ApiResponse,
  LoginRequest,
  RegisterRequest,
  SignupRequest,
  SignupResponse,
  AuthResponse,
  OAuthResponse,
  User,
  Workspace,
  CreateWorkspaceRequest,
  Company,
  CompanyMember,
  InviteMemberResponse,
  KnowledgeBaseFile,
  KnowledgeBaseDeleteResponse,
  KnowledgeBaseBulkDeleteResponse,
  UploadBatchResponse,
  UploadBatchStatus,
  Agent,
  AgentTemplate,
  CreateAgentRequest,
  DashboardResponse,
  DeleteAgentResponse,
  ExecuteAgentResponse,
  UpdateAgentResponse,
} from "@/types/api";

// ============================================================================
// API Client
// ============================================================================

export const api = {
  // ==========================================================================
  // Authentication Endpoints
  // ==========================================================================

  /**
   * Login with email and password
   */
  login: async (
    credentials: LoginRequest
  ): Promise<ApiResponse<AuthResponse>> => {
    const response = await post<AuthResponse>("/auth/login", credentials);

    if (response.data?.access_token) {
      setAuthToken(response.data.access_token);
    }

    return response;
  },

  /**
   * Register a new user
   */
  register: async (
    userData: RegisterRequest
  ): Promise<ApiResponse<AuthResponse>> => {
    const response = await post<AuthResponse>("/auth/register", {
      ...userData,
      provider: "LOCAL"
    });

    if (response.data?.access_token) {
      setAuthToken(response.data.access_token);
    }

    return response;
  },

  /**
   * Signup with company creation
   * Creates user + company + owner membership in one transaction
   */
  signup: async (
    signupData: SignupRequest
  ): Promise<ApiResponse<SignupResponse>> => {
    const response = await post<SignupResponse>("/auth/signup", signupData);

    if (response.data?.access_token) {
      setAuthToken(response.data.access_token);
    }

    return response;
  },

  /**
   * Verify OAuth authorization code
   */
  verifyOAuthCode: async (
    code: string
  ): Promise<ApiResponse<OAuthResponse>> => {
    const response = await post<OAuthResponse>("/auth/oauth/verify", { code });

    if (response.data?.access_token) {
      setAuthToken(response.data.access_token);
    }

    return response;
  },

  /**
   * Get current authenticated user
   */
  getAboutMe: async (): Promise<ApiResponse<User>> => {
    return get<User>("/auth/me");
  },

  /**
   * Update current authenticated user profile
   */
  updateMe: async (profileData: { name?: string; profilePictureUrl?: string }): Promise<ApiResponse<User>> => {
    return patch<User>("/users/me", profileData);
  },

  /**
   * Logout current user
   */
  logout: (): void => {
    setAuthToken(null);
    clearAllCache();
  },

  /**
   * Set password from invite link token
   * Used when a user accepts an invite and sets their initial password
   */
  setPasswordFromInvite: async (
    data: { token: string; password: string }
  ): Promise<ApiResponse<AuthResponse>> => {
    const response = await post<AuthResponse>("/auth/invite/set-password", data);

    if (response.data?.access_token) {
      setAuthToken(response.data.access_token);
    }

    return response;
  },

  // ==========================================================================
  // Workspace Endpoints
  // ==========================================================================

  /**
   * Get all workspaces for current user
   */
  getWorkspaces: async (): Promise<ApiResponse<Workspace[]>> => {
    return get<Workspace[]>("/workspaces");
  },

  /**
   * Get a specific workspace by ID
   */
  getWorkspaceById: async (
    workspaceId: string
  ): Promise<ApiResponse<Workspace>> => {
    return get<Workspace>(`/workspaces/${workspaceId}`);
  },

  /**
   * Create a new workspace
   */
  createWorkspace: async (
    workspaceData: CreateWorkspaceRequest
  ): Promise<ApiResponse<Workspace>> => {
    return post<Workspace>("/workspaces", workspaceData);
  },

  /**
   * Update a workspace
   */
  updateWorkspace: async (
    workspaceId: string,
    workspaceData: Partial<CreateWorkspaceRequest>
  ): Promise<ApiResponse<Workspace>> => {
    return patch<Workspace>(`/workspaces/${workspaceId}`, workspaceData);
  },

  /**
   * Delete a workspace
   */
  deleteWorkspace: async (
    workspaceId: string
  ): Promise<ApiResponse<void>> => {
    return del<void>(`/workspaces/${workspaceId}`);
  },

  // ==========================================================================
  // Company Endpoints
  // ==========================================================================

  /**
   * Get current user's companies
   */
  getMyCompanies: async (): Promise<ApiResponse<Company[]>> => {
    return get<Company[]>("/companies/me");
  },

  /**
   * Invite a member to the current user's company
   */
  inviteMember: async (
    email: string,
    role?: 'admin' | 'member',
    overrides?: { permission: string; effect: 'ALLOW' | 'DENY' }[]
  ): Promise<ApiResponse<InviteMemberResponse>> => {
    const body: { email: string; role?: 'admin' | 'member'; overrides?: typeof overrides } = { email };
    if (role) body.role = role;
    if (overrides && overrides.length > 0) body.overrides = overrides;
    return post<InviteMemberResponse>("/companies/members/invite", body);
  },

  /**
   * Get members of a company
   */
  getCompanyMembers: async (
  ): Promise<ApiResponse<CompanyMember[]>> => {
    return get<CompanyMember[]>(`/companies/members`);
  },

  /**
   * Resend an invite to a pending member
   */
  resendInvite: async (userId: string): Promise<ApiResponse<{ message: string }>> => {
    return post<{ message: string }>('/companies/invites/resend', { userId });
  },

  /**
   * Revoke an invite or member access
   */
  revokeInvite: async (userId: string): Promise<ApiResponse<{ message: string }>> => {
    return post<{ message: string }>('/companies/invites/revoke', { userId });
  },

  // ==========================================================================
  // Knowledge Base Endpoints
  // ==========================================================================

  /**
   * Get children of a folder in knowledge base (paginated)
   * @param workspaceId - The workspace ID
   * @param parentId - The parent folder ID (null for root level)
   * @param limit - Number of items per page (default: 50)
   * @param offset - Offset for pagination (default: 0)
   */
  getKnowledgeBaseChildren: async (
    workspaceId: string,
    parentId?: string | null,
    limit: number = 50,
    offset: number = 0
  ): Promise<ApiResponse<KnowledgeBaseFile[]>> => {
    const params = new URLSearchParams();
    if (parentId) params.append('parentId', parentId);
    params.append('limit', String(limit));
    params.append('offset', String(offset));
    const queryString = params.toString();
    return get<KnowledgeBaseFile[]>(
      `/knowledge-base/children/${workspaceId}${queryString ? `?${queryString}` : ''}`,
      { skipCache: true }
    );
  },

  /**
   * Get the full knowledge base tree for a workspace.
   * Used by selection flows that need all files/folders, not a paginated slice.
   */
  getKnowledgeBaseFiles: async (
    workspaceId: string,
  ): Promise<ApiResponse<KnowledgeBaseFile[]>> => {
    return get<KnowledgeBaseFile[]>(`/knowledge-base/files/${workspaceId}`, {
      skipCache: true,
    });
  },

  /**
   * Upload one or more knowledge base files for a workspace.
   * Files are queued via BullMQ on the backend and processed one at a time.
   * Returns a batchId to poll status via getUploadBatchStatus().
   */
  uploadKnowledgeBaseFiles: async (
    workspaceId: string,
    files: File[],
    parentId?: string
  ): Promise<ApiResponse<UploadBatchResponse>> => {
    const formData = new FormData();
    files.forEach((file) => formData.append("files", file));
    if (parentId) {
      formData.append("parentId", parentId);
    }

    return post<UploadBatchResponse>(
      `/knowledge-base/upload/${workspaceId}`,
      formData,
      {
        skipCache: true,
      }
    );
  },

  /**
   * Poll the status of a file upload batch.
   * @param batchId - Returned by uploadKnowledgeBaseFiles
   * @param totalFiles - Number of files in the batch (also returned by upload)
   */
  getUploadBatchStatus: async (
    batchId: string,
    totalFiles: number
  ): Promise<ApiResponse<UploadBatchStatus>> => {
    return get<UploadBatchStatus>(
      `/knowledge-base/batch/${batchId}?count=${totalFiles}`,
      { skipCache: true }
    );
  },

  /**
   * Create a new folder
   */
  createFolder: async (
    workspaceId: string,
    name: string,
    parentId?: string
  ): Promise<ApiResponse<KnowledgeBaseFile>> => {
    return post<KnowledgeBaseFile>(`/knowledge-base/folder/${workspaceId}`, {
      name,
      parentId,
    });
  },

  /**
   * Rename or Move a knowledge base file/folder
   */
  renameKnowledgeBaseFile: async (
    fileId: string,
    newName: string
  ): Promise<ApiResponse<KnowledgeBaseFile>> => {
    return patch<KnowledgeBaseFile>(`/knowledge-base/item/${fileId}`, {
      name: newName,
    });
  },

  /**
   * Delete a knowledge base file by ID
   */
  deleteKnowledgeBaseFile: async (
    fileId: string
  ): Promise<ApiResponse<KnowledgeBaseDeleteResponse>> => {
    return del<KnowledgeBaseDeleteResponse>(`/knowledge-base/file/${fileId}`, {
      skipCache: true,
    });
  },

  /**
   * Bulk delete knowledge base items
   */
  deleteKnowledgeBaseItems: async (
    itemIds: string[]
  ): Promise<ApiResponse<KnowledgeBaseBulkDeleteResponse>> => {
    return del<KnowledgeBaseBulkDeleteResponse>(
      "/knowledge-base/items",
      {
        skipCache: true,
        headers: {
          "Content-Type": "application/json",
        },
      },
      {
        itemIds,
      }
    );
  },

  /**
   * Move knowledge base items to a new parent folder
   */
  moveKnowledgeBaseItems: async (
    itemIds: string[],
    targetParentId: string | null
  ): Promise<ApiResponse<KnowledgeBaseFile[]>> => {
    return patch<KnowledgeBaseFile[]>('/knowledge-base/items/move', {
      itemIds,
      targetParentId,
    });
  },

  /**
   * Download a knowledge base file by ID
   * Returns a blob URL for the downloaded file
   */
  downloadKnowledgeBaseFile: async (
    fileId: string
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      const token = getAuthToken();
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL || '/api'}/knowledge-base/download/${fileId}`,
        {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token || ''}`,
          },
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Download failed' }));
        return { success: false, error: errorData.message || 'Download failed' };
      }

      // Get the filename from the Content-Disposition header
      const contentDisposition = response.headers.get('Content-Disposition');
      let filename = 'download';
      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
        if (filenameMatch && filenameMatch[1]) {
          filename = filenameMatch[1].replace(/['"]/g, '');
        }
      }

      // Create blob and download
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      return { success: true };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Download failed' };
    }
  },

  /**
   * Get a knowledge base file as a blob URL for previewing
   * Reuses the download path with ?preview=true
   */
  getKnowledgeBaseFileBlob: async (
    fileId: string
  ): Promise<string | null> => {
    try {
      const token = getAuthToken();
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL || '/api'}/knowledge-base/download/${fileId}?preview=true`,
        {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token || ''}`,
          },
        }
      );

      if (!response.ok) return null;

      const blob = await response.blob();
      return window.URL.createObjectURL(blob);
    } catch (error) {
      console.error('Failed to fetch file blob:', error);
      return null;
    }
  },

  // ==========================================================================
  // Agent Endpoints
  // ==========================================================================

  /**
   * Get all agent templates for chat quick-start chips
   */
  getAgentTemplates: async (): Promise<ApiResponse<AgentTemplate[]>> => {
    return get<AgentTemplate[]>('/agent-templates');
  },

  /**
   * Get dashboard stats and agents for a workspace
   */
  getAgents: async (workspaceId?: string): Promise<ApiResponse<DashboardResponse>> => {
    const url = workspaceId ? `/agents?workspaceId=${workspaceId}` : '/agents';
    return get<DashboardResponse>(url);
  },

  /**
   * Get a specific agent by ID
   */
  getAgentById: async (agentId: string): Promise<ApiResponse<Agent>> => {
    return get<Agent>(`/agents/${agentId}`);
  },

  /**
   * Create a new agent
   */
  createAgent: async (agentData: CreateAgentRequest): Promise<ApiResponse<Agent>> => {
    return post<Agent>("/agents", agentData);
  },

  /**
   * Retry failed agent creation/ingestion
   */
  retryAgentCreation: async (
    agentId: string,
    options?: { fileIds?: string[] }
  ): Promise<ApiResponse<Agent>> => {
    return post<Agent>(`/agents/${agentId}/retry-creation`, {
      fileIds: options?.fileIds,
    });
  },

  /**
   * Update an agent
   */
  updateAgent: async (
    agentId: string,
    agentData: Partial<Agent>,
  ): Promise<ApiResponse<Agent | UpdateAgentResponse>> => {
    return patch<Agent | UpdateAgentResponse>(`/agents/${agentId}`, agentData);
  },

  /**
   * Delete an agent
   */
  deleteAgent: async (agentId: string): Promise<ApiResponse<void | DeleteAgentResponse>> => {
    return del<void | DeleteAgentResponse>(`/agents/${agentId}`);
  },

  /**
   * Execute an agent (send input, get AI response)
   */
  executeAgent: async (agentId: string, input: string): Promise<ApiResponse<ExecuteAgentResponse>> => {
    return post<ExecuteAgentResponse>(`/agents/${agentId}/execute`, { input });
  },

  /**
   * Get execution history for an agent
   */
  getAgentExecutions: async (agentId: string, status?: string): Promise<ApiResponse<ExecuteAgentResponse[]>> => {
    const params = status ? `?status=${status}` : '';
    return get<ExecuteAgentResponse[]>(`/agents/${agentId}/executions${params}`);
  },

  /**
   * Send email from agent
   */
  sendEmail: async (
    email: string,
    message: string,
    agentName?: string,
    subject?: string
  ): Promise<ApiResponse<{ success: boolean }>> => {
    return fetch("/api/send-email", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${getAuthToken() || ""}`,
      },
      body: JSON.stringify({ email, message, agentName, subject }),
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          return Promise.reject(data);
        }
        return { data, status: res.status } as ApiResponse<{ success: boolean }>;
      })
      .catch((error) => {
        return Promise.reject(error);
      });
  },

  // ==========================================================================
  // Cache Management Utilities
  // ==========================================================================

  /**
   * Clear all cached responses
   */
  clearCache: (): void => {
    clearApiCache();
  },

  /**
   * Clear all pending requests
   */
  clearPendingRequests: (): void => {
    clearPendingApiRequests();
  },
};

// Export for backward compatibility
export { setAuthToken, getAuthToken } from "./cookie-utils";
export { axiosInstance as default } from "./axios-instance";
export type { ApiResponse } from "@/types/api";
