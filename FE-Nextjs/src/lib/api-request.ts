/**
 * API Request Handler
 * Core functions for making API requests with caching using REST methods
 */

import axios, { AxiosError, AxiosResponse } from "axios";
import { axiosInstance } from "./axios-instance";
import type { ApiResponse, ApiRequestConfig, HttpMethod } from "@/types/api";
import {
  generateCacheKey,
  getCachedResponse,
  getPendingRequest,
  setPendingRequest,
  removePendingRequest,
  cacheResponse,
  shouldCacheRequest,
} from "./api-cache";

/**
 * Internal request handler with deduplication and caching
 */
const makeRequest = async <T = unknown>(
  method: HttpMethod,
  endpoint: string,
  data?: unknown,
  config: ApiRequestConfig = {}
): Promise<ApiResponse<T>> => {
  const parseErrorMessage = (raw: unknown): string => {
    if (Array.isArray(raw)) {
      const messages = raw
        .map((entry) => (typeof entry === "string" ? entry : JSON.stringify(entry)))
        .filter(Boolean);
      return messages.join(" ");
    }
    if (typeof raw === "string") {
      return raw;
    }
    if (raw && typeof raw === "object" && "message" in (raw as Record<string, unknown>)) {
      return parseErrorMessage((raw as Record<string, unknown>).message);
    }
    return "Request failed";
  };

  const { params, headers, skipCache } = config;
  const cacheKey = generateCacheKey(endpoint, method, data, params);

  // Check if we should use caching
  const useCache = shouldCacheRequest(method, skipCache);

  if (useCache) {
    // Check for cached response
    const cachedResponse = getCachedResponse<T>(cacheKey);
    if (cachedResponse) {
      return cachedResponse;
    }

    // Check for pending request (deduplication)
    const pendingRequest = getPendingRequest<T>(cacheKey);
    if (pendingRequest) {
      return pendingRequest;
    }
  }

  // Make the actual request
  const requestPromise = (async (): Promise<ApiResponse<T>> => {
    try {
      const requestHeaders: Record<string, string> = { ...(headers || {}) };

      // Let the browser/axios set multipart boundaries for FormData uploads.
      if (typeof FormData !== "undefined" && data instanceof FormData) {
        delete requestHeaders["Content-Type"];
      }

      const response: AxiosResponse<T> = await axiosInstance.request({
        url: endpoint,
        method,
        data,
        params,
        headers: requestHeaders,
      });

      return {
        data: response.data,
        status: response.status,
      };
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const axiosError = error as AxiosError<{ message?: string; errorCode?: string }>;
        return {
          error: parseErrorMessage(axiosError.response?.data?.message) || axiosError.message || "Request failed",
          errorCode: axiosError.response?.data?.errorCode,
          status: axiosError.response?.status || 0,
        };
      }

      return {
        error: error instanceof Error ? error.message : "Network error",
        status: 0,
      };
    } finally {
      // Clean up pending request
      removePendingRequest(cacheKey);
    }
  })();

  // Store pending request
  if (useCache) {
    setPendingRequest(cacheKey, requestPromise);

    // Cache the result
    requestPromise.then((result) => {
      cacheResponse(cacheKey, result);
    });
  }

  return requestPromise;
};

/**
 * HTTP GET request
 */
export const get = async <T = unknown>(
  endpoint: string,
  config?: ApiRequestConfig
): Promise<ApiResponse<T>> => {
  return makeRequest<T>("GET", endpoint, undefined, config);
};

/**
 * HTTP POST request
 */
export const post = async <T = unknown>(
  endpoint: string,
  data?: unknown,
  config?: ApiRequestConfig
): Promise<ApiResponse<T>> => {
  return makeRequest<T>("POST", endpoint, data, config);
};

/**
 * HTTP PUT request
 */
export const put = async <T = unknown>(
  endpoint: string,
  data?: unknown,
  config?: ApiRequestConfig
): Promise<ApiResponse<T>> => {
  return makeRequest<T>("PUT", endpoint, data, config);
};

/**
 * HTTP PATCH request
 */
export const patch = async <T = unknown>(
  endpoint: string,
  data?: unknown,
  config?: ApiRequestConfig
): Promise<ApiResponse<T>> => {
  return makeRequest<T>("PATCH", endpoint, data, config);
};

/**
 * HTTP DELETE request
 */
export const del = async <T = unknown>(
  endpoint: string,
  config?: ApiRequestConfig,
  data?: unknown
): Promise<ApiResponse<T>> => {
  return makeRequest<T>("DELETE", endpoint, data, config);
};
