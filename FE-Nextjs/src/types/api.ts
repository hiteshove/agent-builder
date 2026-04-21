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
  errorCode?: string;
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
  profilePictureUrl?: string;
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
  _count?: {
    agents: number;
  };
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
  url?: string; // Preview URL (blob)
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

/** Returned by POST /knowledge-base/upload/:workspaceId when BullMQ is enabled */
export type UploadBatchResponse = {
  batchId: string;
  totalFiles: number;
  message: string;
};

/** Returned by GET /knowledge-base/batch/:batchId?count=N */
export type UploadBatchStatus = {
  batchId: string;
  total: number;
  completed: number;
  failed: number;
  active: number;
  waiting: number;
  progress: number;
  isDone: boolean;
  status: 'processing' | 'completed' | 'completed_with_errors';
  results: KnowledgeBaseFile[];
  errors: string[];
};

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

export type AgentType = 'voice' | 'chat' | 'iframe' | 'api' | 'dashboard';

export type AgentStatus =
  | 'idle'
  | 'running'
  | 'paused'
  | 'draft'
  | 'queued'
  | 'stopped'
  | 'error';

export type AgentCreationQueueStatus = 'creating' | 'queued' | 'completed' | 'failed';

export type AgentCreationQueueItem = {
  id: string;
  name: string;
  status: AgentCreationQueueStatus;
  createdAt: number;
  agentId?: string;
  estimatedCompletionAt?: string;
  estimatedQueueSeconds?: number;
  estimatedDurationSeconds?: number;
};

export type WorkflowConfig = {
  identity?: {
    name?: string;
    description?: string;
    toneOfVoice?: string;
  };
  knowledgeBase?: {
    dataSource?: string;
    sourceUrl?: string;
    syncFrequency?: string;
    files?: string[];
  };
  logic?: {
    decisionTree?: string;
    apiConnectors?: string;
    safetyGuardrails?: string;
  };
  output?: {
    format?: string;
    webhookConfig?: string;
  };
};

export type AgentMetaData = {
  websiteUrl?: string;
  iframeUrl?: string;
  sourcesType?: string;
  sourcesDetail?: string;
  estimatedCompletionAt?: string;
  estimatedDurationSeconds?: number;
  estimatedQueueSeconds?: number;
  title?: string;
  description?: string;
  tags?: string[];
  recentExecutions?: AgentExecution[];
  voiceId?: string;
  phoneNumber?: string;
  endpointUrl?: string;
  shareId?: string;
};

export type Agent = {
  id: string;
  name: string;
  description: string;
  role?: string;
  type?: AgentType;
  avatar?: string;
  status?: AgentStatus;
  model?: string;
  tasksCompleted?: number;
  lastActive?: string;
  lastActiveTimestamp?: number; // For sorting
  stepsCompleted?: number;
  workspaceId?: string;
  outputChannel?: 'email' | 'sms' | 'call' | 'chat';
  prompt?: string; // Backend: processPrompt
  isActive?: boolean;
  executionCount?: number;
  createdAt?: string;
  updatedAt?: string;
  workspace?: { id: string; name: string };
  workflowConfig?: WorkflowConfig;
  typeConfig?: AgentMetaData;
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
// Agent Execution Types
// ============================================================================

export type AgentExecution = {
  id: string;
  inputData?: string;
  outputData?: string;
  status: 'running' | 'completed' | 'failed' | 'cancelled';
  startedAt: string;
  completedAt?: string;
  errorMessage?: string;
};

export type ExecuteAgentRequest = {
  input: string;
};

export type ExecuteAgentResponse = {
  executionId: string;
  status: string;
  input: string;
  output: string;
  startedAt: string;
  completedAt: string;
};

// ============================================================================
// AI Service Chat Types (Separate AI service - endpoints provided by AI team)
// ============================================================================

export type ChatSession = {
  sessionId: string;
  agentId: string;
  createdAt: string;
  status: 'active' | 'closed';
};

export type CreateChatSessionRequest = {
  agentId: string;
};

export type ChatSuggestion = {
  id?: string;
  text: string;
  category?: string;
};

export type ChatSource = {
  title: string;
  url?: string;
};

export type ChatProduct = {
  name: string;
  price: string;
  url: string;
  imageUrl?: string;
  brand?: string;
  partNumber?: string;
  condition?: string;
  warranty?: string;
};

export type ChatHistoryItem = {
  messageId: string;
  sessionId: string;
  role: 'bot' | 'user';
  response: string;
  timestamp: string;
  sources?: ChatSource[];
  suggestions?: ChatSuggestion[];
  products?: ChatProduct[];
  categoryLabel?: string;
  categoryUrl?: string;
};

export type CreateChatSessionResponse = {
  sessionId: string;
  agentId: string;
  createdAt: string;
  status: 'active';
  welcomeMessage: string;
  suggestions?: ChatSuggestion[];
};

export type GetChatSessionResponse = CreateChatSessionResponse & {
  history: ChatHistoryItem[];
};

export type ChatMessageRequest = {
  sessionId: string;
  message: string;
};

export type ChatMessageResponse = {
  messageId: string;
  sessionId: string;
  response: string;
  timestamp: string;
  sources?: ChatSource[];
  suggestions?: ChatSuggestion[];
  products?: ChatProduct[];
  categoryLabel?: string;
  categoryUrl?: string;
  role?: 'bot' | 'user'; // For history mapping
};

// ============================================================================
// Dashboard & Agent specific payload Types
// ============================================================================

export type DashboardStats = {
  totalAgents: number;
  activeTasks: number;
  storageUsedMb: number;
};

export type DashboardResponse = {
  stats: DashboardStats;
  agents: Agent[];
};

export type CreateAgentRequest = {
  workspaceId: string;
  workflowConfig: WorkflowConfig;
};

export type UpdateAgentResponse = {
  success: boolean;
  agent: Agent;
};

export type DeleteAgentResponse = {
  success: boolean;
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
