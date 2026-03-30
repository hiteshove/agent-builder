/**
 * API Types
 * All type definitions for API requests and responses using latest TypeScript syntax
 */

// ============================================================================
// Common API Types
// ============================================================================

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export type ApiResponse<T = unknown> = {
  data?: T;
  error?: string;
  status: number;
};

export type ApiRequestConfig = {
  params?: Record<string, unknown>;
  skipCache?: boolean;
  headers?: Record<string, string>;
};

// ============================================================================
// Authentication Types
// ============================================================================

export type LoginRequest = {
  email: string;
  password: string;
};

export type RegisterRequest = {
  email: string;
  name: string;
  password: string;
};

export type SignupRequest = {
  workEmail: string;
  password: string;
  fullName: string;
  companyName: string;
  agreeToTerms: boolean;
};

export type SignupResponse = {
  access_token: string;
  user: {
    id: string;
    email: string;
    name: string;
    provider: string;
    globalRole?: string;
  };
  company: {
    id: string;
    name: string;
    status: string;
    createdAt: string;
  };
};

export type AuthResponse = {
  access_token: string;
  user?: User;
};

export type OAuthResponse = {
  access_token: string;
  refresh_token: string;
  user: {
    id: string;
    email: string;
    name: string;
    provider: string;
  };
  azure_tokens?: {
    access_token: string;
    refresh_token: string;
  };
};

export type OAuthVerifyRequest = {
  code: string;
};

// ============================================================================
// User Types
// ============================================================================

export type User = {
  id: string;
  email: string;
  name: string;
  provider?: string;
  companyId?: string | null;
  companyRole?: 'owner' | 'admin' | 'member' | null;
  workspaceId?: string | null;
  workspaceRole?: 'owner' | 'admin' | 'member' | 'viewer' | null;
  permissions?: Permission[];
  createdAt?: string;
  updatedAt?: string;
};

// ============================================================================
// Company Types
// ============================================================================

export type Company = {
  id: string;
  name: string;
  status: string;
  role: 'owner' | 'admin' | 'member';
  joinedAt: string;
  createdAt: string;
  updatedAt: string;
  _count?: {
    workspaces: number;
    members: number;
  };
};

// ============================================================================
// Workspace Types
// ============================================================================

export type Workspace = {
  id: string;
  name: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
  ownerId: string;
};

export type CreateWorkspaceRequest = {
  name: string;
  description?: string;
  companyId: string;
};

// ============================================================================
// Cache Types
// ============================================================================

export type CachedRequest = {
  promise: Promise<ApiResponse<unknown>>;
  timestamp: number;
};

export type CacheConfig = {
  ttl: number; // Time to live in milliseconds
  enableLogging?: boolean;
};

// ============================================================================
// Knowledge Base Types
// ============================================================================

export type KnowledgeBaseFile = {
  id: string;
  filename: string;
  name: string; // Unified name
  fileSize: number;
  size?: number; // Compat
  mimeType: string;
  type: string; // 'folder' | 'pdf' | etc.
  parentId: string | null;
  uploadedAt: string;
  uploadedBy: string;
  childCount?: number;
};

export type KnowledgeBaseUploadSummary = {
  success: number;
  failed: number;
  total: number;
  uploadedFiles: KnowledgeBaseFile[];
  errors: string[];
  message: string;
};

export type KnowledgeBaseUploadResponse = KnowledgeBaseFile | KnowledgeBaseUploadSummary;

export type KnowledgeBaseDeleteResponse = {
  message: string;
};

export type KnowledgeBaseBulkDeleteResponse = {
  deletedCount: number;
  message: string;
};

// ============================================================================
// Agent Types
// ============================================================================

export type AgentTemplate = {
  id?: string;
  name?: string;
  title?: string;
  description?: string | null;
  icon?: string;
  iconBackgroundColor?: string;
  prompt?: string;
};

export type Agent = {
  id: string;
  name: string;
  description: string;
  role?: string;
  type?: 'voice' | 'chat' | 'iframe' | 'api' | 'dashboard';
  avatar?: string;
  status?: 'idle' | 'running' | 'paused' | 'draft';
  model?: string;
  tasksCompleted?: number;
  lastActive?: string;
  lastActiveTimestamp?: number; // For sorting
  stepsCompleted?: number;
  workspaceId?: string;
  websiteUrl?: string;
  outputChannel?: 'email' | 'sms' | 'call' | 'chat';
  dashboardData?: {
    email?: {
      stats: { sent: number; pending: number; failed: number };
      daily: { name: string; sent: number; pending: number; failed: number }[];
      status: { name: string; value: number; color: string }[];
    };
    sms?: {
      stats: { sent: number; pending: number; failed: number };
      daily: { name: string; sent: number; pending: number; failed: number }[];
      status: { name: string; value: number; color: string }[];
    };
    call?: {
      stats: { sent: number; pending: number; failed: number };
      daily: { name: string; sent: number; pending: number; failed: number }[];
      status: { name: string; value: number; color: string }[];
      callDetails?: {
        totalDuration: number;      // Total duration in seconds
        avgDuration: number;        // Average duration in seconds
        longestCall: number;        // Longest call duration in seconds
        shortestCall: number;       // Shortest call duration in seconds
        inboundCalls: number;       // Number of inbound calls
        outboundCalls: number;      // Number of outbound calls
      };
    };
    chat?: {
      stats: { sent: number; pending: number; failed: number };
      daily: { name: string; sent: number; pending: number; failed: number }[];
      status: { name: string; value: number; color: string }[];
    };
  };
  pricing?: {
    totalCost: number;        // Total cost in dollars
    costPerUnit: number;      // Cost per call/email/sms
    monthlySpend: number;     // Current month spending
    budget?: number;          // Optional budget limit
    currency?: string;        // Currency code (default: USD)
  };
};

// ============================================================================
// Company Member Types
// ============================================================================

export type CompanyMemberRole = 'owner' | 'admin' | 'member';
export type InviteStatus = 'PENDING' | 'USED' | 'REVOKED' | 'EXPIRED';

export type Permission = 
  | 'AGENT_CREATE'
  | 'AGENT_VIEW'
  | 'AGENT_EDIT'
  | 'AGENT_DELETE'
  | 'WORKSPACE_CREATE'
  | 'WORKSPACE_VIEW'
  | 'WORKSPACE_EDIT'
  | 'WORKSPACE_DELETE'
  | 'KB_CREATE'
  | 'KB_VIEW'
  | 'KB_EDIT'
  | 'KB_DELETE';

export type PermissionEffect = 'ALLOW' | 'DENY';

export type PermissionOverride = {
  permission: Permission;
  effect: PermissionEffect;
};

export type CompanyMember = {
  id: string;
  role: CompanyMemberRole;
  joinedAt: string | null;
  inviteStatus?: InviteStatus | null;
  user: {
    id: string;
    email: string;
    name: string;
  };
};

export type InviteMemberRequest = {
  email: string;
  role?: 'admin' | 'member';
  overrides?: PermissionOverride[];
};

export type InviteMemberResponse = {
  message: string;
  companyId: string;
  userId: string;
  membership: {
    id: string;
    userId: string;
    companyId: string;
    role: CompanyMemberRole;
    joinedAt: string;
  };
};
