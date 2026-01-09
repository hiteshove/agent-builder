/**
 * API Request Cache and Deduplication
 * Prevents duplicate API calls and caches responses
 */

import type { ApiResponse, CachedRequest, HttpMethod } from "@/types/api";

// Cache configuration
const CACHE_TTL = 5000; // 5 seconds cache TTL
const ENABLE_CACHE_LOGGING = true;

// Cache storage
const requestCache = new Map<string, CachedRequest>();
const pendingRequests = new Map<string, Promise<ApiResponse<unknown>>>();

/**
 * Generate a unique cache key based on request parameters
 */
export const generateCacheKey = (
  endpoint: string,
  method: HttpMethod,
  data?: unknown,
  params?: Record<string, unknown>
): string => {
  return JSON.stringify({ endpoint, method, data, params });
};

/**
 * Check if a cached response exists and is still valid
 */
export const getCachedResponse = <T>(
  cacheKey: string
): Promise<ApiResponse<T>> | null => {
  const cached = requestCache.get(cacheKey);
  
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    if (ENABLE_CACHE_LOGGING) {
      console.log(`[API Cache] Using cached response`);
    }
    return cached.promise as Promise<ApiResponse<T>>;
  }
  
  // Remove expired cache entry
  if (cached) {
    requestCache.delete(cacheKey);
  }
  
  return null;
};

/**
 * Check if there's a pending request for the same parameters
 */
export const getPendingRequest = <T>(
  cacheKey: string
): Promise<ApiResponse<T>> | null => {
  const pending = pendingRequests.get(cacheKey);
  
  if (pending) {
    if (ENABLE_CACHE_LOGGING) {
      console.log(`[API Dedup] Reusing pending request`);
    }
    return pending as Promise<ApiResponse<T>>;
  }
  
  return null;
};

/**
 * Store a pending request
 */
export const setPendingRequest = (
  cacheKey: string,
  promise: Promise<ApiResponse<unknown>>
): void => {
  pendingRequests.set(cacheKey, promise);
};

/**
 * Remove a pending request
 */
export const removePendingRequest = (cacheKey: string): void => {
  pendingRequests.delete(cacheKey);
};

/**
 * Cache a successful response
 */
export const cacheResponse = (
  cacheKey: string,
  response: ApiResponse<unknown>
): void => {
  // Only cache successful responses
  if (!response.error) {
    requestCache.set(cacheKey, {
      promise: Promise.resolve(response),
      timestamp: Date.now(),
    });
  }
};

/**
 * Determine if a request should be cached based on HTTP method
 */
export const shouldCacheRequest = (
  method: HttpMethod,
  skipCache?: boolean
): boolean => {
  if (skipCache) return false;
  
  // Cache GET and POST requests by default
  // POST is cached for things like OAuth verification
  return method === "GET" || method === "POST";
};

/**
 * Clear all cached responses
 */
export const clearCache = (): void => {
  requestCache.clear();
  if (ENABLE_CACHE_LOGGING) {
    console.log("[API Cache] Cache cleared");
  }
};

/**
 * Clear all pending requests
 */
export const clearPendingRequests = (): void => {
  pendingRequests.clear();
  if (ENABLE_CACHE_LOGGING) {
    console.log("[API Cache] Pending requests cleared");
  }
};

/**
 * Clear all cache and pending requests
 */
export const clearAllCache = (): void => {
  clearCache();
  clearPendingRequests();
};

/**
 * Get cache statistics
 */
export const getCacheStats = () => {
  return {
    cachedResponses: requestCache.size,
    pendingRequests: pendingRequests.size,
    cacheTTL: CACHE_TTL,
  };
};
