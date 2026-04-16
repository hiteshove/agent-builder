/**
 * Axios Instance Configuration
 * Configured axios instance with interceptors
 */

import axios, { AxiosError } from "axios";
import { isTokenValid } from "./token-utils";
import { getAuthToken, setAuthToken } from "./cookie-utils";
import { clearAllCache } from "./api-cache";
import { store } from "@/store";
import { clearAuth, setToken } from "@/store/authSlice";
import { clearProfile } from "@/store/slices/userProfileSlice";
import { clearWorkspaces } from "@/store/slices/workspaceSlice";
import { clearAgents } from "@/store/slices/agentSlice";
import { clearConnectors } from "@/store/slices/connectorSlice";
import { clearWorkflows } from "@/store/slices/workflowSlice";

// API Configuration
const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "/api";

// Create axios instance
export const axiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

let isHandlingUnauthorized = false;

const handleUnauthorized = (): void => {
  if (isHandlingUnauthorized) {
    return;
  }

  isHandlingUnauthorized = true;

  try {
    // Clear all Redux state
    store.dispatch(clearAuth());
    store.dispatch(clearProfile());
    store.dispatch(clearWorkspaces());
    store.dispatch(clearAgents());
    store.dispatch(clearConnectors());
    store.dispatch(clearWorkflows());

    // Clear localStorage
    if (typeof window !== "undefined") {
      localStorage.removeItem("userProfile");
      localStorage.removeItem("aiSettings");
      localStorage.removeItem("themePreferences");
    }

    // Clear auth cookie and API cache
    setAuthToken(null);
    clearAllCache();

    // Only redirect if not already on auth pages to prevent redirect loops during login attempts
    if (typeof window !== "undefined" &&
      !window.location.pathname.startsWith("/login") &&
      !window.location.pathname.startsWith("/register") &&
      window.location.pathname !== "/") {
      window.location.replace("/login");
    }
  } catch (error) {
    console.error("Failed to clear auth state after unauthorized response", error);
  }

  setTimeout(() => {
    isHandlingUnauthorized = false;
  }, 1000);
};

// Request interceptor to add auth token
axiosInstance.interceptors.request.use(
  (config) => {
    // Ensure multipart uploads are not forced to JSON content type.
    if (typeof FormData !== "undefined" && config.data instanceof FormData) {
      if (config.headers) {
        delete (config.headers as any)["Content-Type"];
        delete (config.headers as any)["content-type"];
      }
    }

    const state = store.getState();
    let token = state.auth.token;

    if (!token) {
      token = getAuthToken();

      if (token) {
        store.dispatch(setToken(token));
      }
    }

    if (token) {
      if (isTokenValid(token)) {
        config.headers.Authorization = `Bearer ${token}`;
      } else {
        console.warn("Invalid or expired token detected, removing from cookies");
        setAuthToken(null);
        store.dispatch(clearAuth());
      }
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
axiosInstance.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    // Auto logout on 401 Unauthorized by clearing auth state and redirecting
    if (error.response?.status === 401) {
      handleUnauthorized();
    }
    return Promise.reject(error);
  }
);

export default axiosInstance;
