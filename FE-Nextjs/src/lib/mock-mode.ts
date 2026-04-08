/**
 * Mock Mode Hook & Data
 *
 * When the URL contains `?mock=true`, all API calls return mock data
 * instead of hitting real backend endpoints.
 *
 * Usage:
 *   const isMock = useMockMode();
 *   if (isMock) { return mockData; }
 */

'use client';

import { useSearchParams } from 'next/navigation';
import type { Agent, CreateAgentRequest, DashboardResponse } from '@/types/api';
import { calculateDashboardStats, normalizeCreatedAgent } from '@/lib/agent-contract';
import { MOCK_AGENTS } from '@/lib/mock-data/agents';

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

export function useMockMode(): boolean {
  const searchParams = useSearchParams();
  return searchParams.get('mock') === 'true';
}

// ---------------------------------------------------------------------------
// Mock API methods (simulate delays, return mock data)
// ---------------------------------------------------------------------------

const delay = (ms: number) => new Promise(res => setTimeout(res, ms));
const MOCK_AGENT_QUEUE_DURATION_MS = 20_000;

type MockPendingAgent = {
  agent: Agent;
  readyAt: number;
};

const mockAgentStore: Agent[] = MOCK_AGENTS.map((agent) => ({
  ...agent,
  typeConfig: agent.typeConfig ? { ...agent.typeConfig } : undefined,
  workflowConfig: agent.workflowConfig ? { ...agent.workflowConfig } : undefined,
}));

const mockPendingAgents: MockPendingAgent[] = [];

function withUpdatedMockQueueEta(agent: Agent, readyAt: number): Agent {
  const remainingSeconds = Math.max(0, Math.ceil((readyAt - Date.now()) / 1000));

  return {
    ...agent,
    typeConfig: {
      ...agent.typeConfig,
      estimatedCompletionAt: new Date(readyAt).toISOString(),
      estimatedQueueSeconds: remainingSeconds,
      estimatedDurationSeconds:
        agent.typeConfig?.estimatedDurationSeconds ?? Math.ceil(MOCK_AGENT_QUEUE_DURATION_MS / 1000),
    },
  };
}

function syncMockAgentQueue(): void {
  const now = Date.now();

  for (let index = mockPendingAgents.length - 1; index >= 0; index -= 1) {
    const pendingAgent = mockPendingAgents[index];
    if (pendingAgent.readyAt > now) {
      continue;
    }

    mockPendingAgents.splice(index, 1);
    mockAgentStore.unshift({
      ...pendingAgent.agent,
      status: 'running',
      isActive: true,
      updatedAt: new Date(now).toISOString(),
      lastActive: 'Just now',
      lastActiveTimestamp: now,
      typeConfig: {
        ...pendingAgent.agent.typeConfig,
        estimatedQueueSeconds: 0,
      },
    });
  }
}

export const mockApi = {
  getAgents: async (): Promise<DashboardResponse> => {
    await delay(400);
    syncMockAgentQueue();
    const agents = [...mockAgentStore];
    return {
      stats: calculateDashboardStats(agents),
      agents,
    };
  },

  getAgentById: async (id: string): Promise<Agent | null> => {
    await delay(300);
    syncMockAgentQueue();
    const pendingAgent = mockPendingAgents.find((entry) => entry.agent.id === id);
    return mockAgentStore.find((agent) => agent.id === id) || (pendingAgent ? withUpdatedMockQueueEta(pendingAgent.agent, pendingAgent.readyAt) : null);
  },

  createAgent: async (data: CreateAgentRequest): Promise<Agent> => {
    await delay(800);
    const createdAt = new Date();
    const estimatedCompletionAt = new Date(createdAt.getTime() + MOCK_AGENT_QUEUE_DURATION_MS).toISOString();
    const createdAgent = normalizeCreatedAgent(
      {
        id: Math.random().toString(36).substr(2, 9),
        name: data.workflowConfig.identity?.name,
        description: data.workflowConfig.identity?.description,
        workflowConfig: data.workflowConfig,
        model: 'GPT-4o',
        status: 'queued',
        workspaceId: data.workspaceId,
        createdAt: createdAt.toISOString(),
        updatedAt: createdAt.toISOString(),
        typeConfig: {
          estimatedCompletionAt,
          estimatedQueueSeconds: Math.ceil(MOCK_AGENT_QUEUE_DURATION_MS / 1000),
          estimatedDurationSeconds: Math.ceil(MOCK_AGENT_QUEUE_DURATION_MS / 1000),
        },
      },
      data,
    );

    mockPendingAgents.push({
      agent: createdAgent,
      readyAt: createdAt.getTime() + MOCK_AGENT_QUEUE_DURATION_MS,
    });

    return createdAgent;
  },

  updateAgent: async (id: string, data: Partial<Agent>): Promise<boolean> => {
    await delay(400);
    syncMockAgentQueue();
    const existingAgent = mockAgentStore.find((agent) => agent.id === id);
    if (existingAgent) {
      Object.assign(existingAgent, data, {
        updatedAt: new Date().toISOString(),
      });
    }
    console.log(`[MockApi] Updated agent ${id}`);
    return true;
  },

  deleteAgent: async (id: string): Promise<boolean> => {
    await delay(500);
    syncMockAgentQueue();
    const agentIndex = mockAgentStore.findIndex((agent) => agent.id === id);
    if (agentIndex >= 0) {
      mockAgentStore.splice(agentIndex, 1);
    }
    const pendingIndex = mockPendingAgents.findIndex((entry) => entry.agent.id === id);
    if (pendingIndex >= 0) {
      mockPendingAgents.splice(pendingIndex, 1);
    }
    console.log(`[MockApi] Deleted agent ${id}`);
    return true;
  },
};
