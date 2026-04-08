/**
 * API Module Index
 * Central export point for all API-related functionality
 */

// Main API client
export { api } from "../api-client";

// Cookie utilities
export {
  setCookie,
  getCookie,
  deleteCookie,
  setAuthToken,
  getAuthToken,
  clearAuthCookies,
  TOKEN_COOKIE_NAME,
  COOKIE_MAX_AGE,
} from "../cookie-utils";

// Cache utilities
export {
  clearCache,
  clearPendingRequests,
  clearAllCache,
  getCacheStats,
} from "../api-cache";

// Axios instance (for advanced usage)
export { axiosInstance } from "../axios-instance";

// API request methods (for custom endpoints)
export { get, post, put, patch, del } from "../api-request";

// Re-export types
export type {
  ApiResponse,
  HttpMethod,
  ApiRequestConfig,
  LoginRequest,
  RegisterRequest,
  AuthResponse,
  OAuthResponse,
  User,
  Workspace,
  CreateWorkspaceRequest,
  CachedRequest,
  CacheConfig,
  KnowledgeBaseFile,
  KnowledgeBaseUploadSummary,
  KnowledgeBaseUploadResponse,
  KnowledgeBaseDeleteResponse,
  UploadBatchResponse,
  UploadBatchStatus,
} from "@/types/api";
