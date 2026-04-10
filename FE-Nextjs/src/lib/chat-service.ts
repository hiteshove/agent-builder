/**
 * Chat Service — Centralized, reusable module for all AI chat operations.
 * 
 * All calls go through Next.js internal API routes (/api/chat/*)
 * so the AI service URL is NEVER exposed to the browser.
 */

import type {
  ChatHistoryItem,
  CreateChatSessionResponse,
  GetChatSessionResponse,
  ChatMessageResponse,
  ChatSuggestion,
} from '@/types/api';

const CHAT_API_BASE = '/api/chat';

export class ChatApiError extends Error {
  status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = 'ChatApiError';
    this.status = status;
  }
}

// ---------------------------------------------------------------------------
// Session Management (sessionStorage)
// ---------------------------------------------------------------------------

function getStoredSession(agentId: string): CreateChatSessionResponse | null {
  if (typeof window === 'undefined') return null;
  const stored = sessionStorage.getItem(`chat_session_data_${agentId}`);
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch {
      return null;
    }
  }
  return null;
}

function storeSession(agentId: string, data: CreateChatSessionResponse): void {
  if (typeof window === 'undefined') return;
  sessionStorage.setItem(`chat_session_data_${agentId}`, JSON.stringify(data));
}

export function clearSession(agentId: string): void {
  if (typeof window === 'undefined') return;
  sessionStorage.removeItem(`chat_session_data_${agentId}`);
}

// ---------------------------------------------------------------------------
// API Helpers
// ---------------------------------------------------------------------------

async function postJson<T>(url: string, body: Record<string, unknown>): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: 'Request failed' }));
    throw new ChatApiError(err.message || `Chat API error (${res.status})`, res.status);
  }

  return res.json();
}

function normalizeSuggestions(suggestions?: ChatSuggestion[]): ChatSuggestion[] | undefined {
  if (!suggestions) {
    return undefined;
  }

  return suggestions.map((suggestion, index) => ({
    ...suggestion,
    id: suggestion.id || `${suggestion.category || 'general'}-${suggestion.text}-${index}`,
  }));
}

function normalizeHistory(history?: ChatHistoryItem[]): ChatHistoryItem[] {
  if (!history) {
    return [];
  }

  return history.map((item) => ({
    ...item,
    suggestions: normalizeSuggestions(item.suggestions),
  }));
}

function normalizeSessionResponse(response: CreateChatSessionResponse): CreateChatSessionResponse {
  return {
    ...response,
    suggestions: normalizeSuggestions(response.suggestions),
  };
}

function normalizeHistoryResponse(response: GetChatSessionResponse): GetChatSessionResponse {
  return {
    ...normalizeSessionResponse(response),
    history: normalizeHistory(response.history),
  };
}

function normalizeMessageResponse(response: ChatMessageResponse): ChatMessageResponse {
  return {
    ...response,
    suggestions: normalizeSuggestions(response.suggestions),
  };
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Create or resume a chat session for an agent.
 * Returns existing session data from sessionStorage if available,
 * otherwise creates a new one via the internal API route.
 */
export async function getOrCreateSession(agentId: string): Promise<CreateChatSessionResponse> {
  // Check cache first
  const existing = getStoredSession(agentId);
  if (existing) return existing;

  // Create new session via internal route
  const data = normalizeSessionResponse(await postJson<CreateChatSessionResponse>(
    `${CHAT_API_BASE}/session`,
    { agentId },
  ));

  storeSession(agentId, data);
  return data;
}

/**
 * Send a message and get the AI response including suggestions.
 */
export async function sendMessage(
  sessionId: string,
  message: string,
): Promise<ChatMessageResponse> {
  return normalizeMessageResponse(await postJson<ChatMessageResponse>(`${CHAT_API_BASE}/message`, {
    sessionId,
    message,
  }));
}

/**
 * Fetch an existing chat session including history.
 */
export async function getSessionHistory(
  sessionId: string,
): Promise<GetChatSessionResponse> {
  const res = await fetch(`${CHAT_API_BASE}/session/${sessionId}`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: 'Request failed' }));
    throw new ChatApiError(
      err.message || `Failed to fetch session metadata (${res.status})`,
      res.status,
    );
  }
  return normalizeHistoryResponse(await res.json());
}

// Convenience re-export
export const chatService = {
  getOrCreateSession,
  sendMessage,
  getSessionHistory,
  clearSession,
};
