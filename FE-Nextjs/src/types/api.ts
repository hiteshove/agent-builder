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
  createdAt?: string;
  updatedAt?: string;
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

// ============================================================================
// Agent Types
// ============================================================================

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
