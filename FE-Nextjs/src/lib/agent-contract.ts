import type {
  Agent,
  AgentCreationQueueItem,
  AgentStatus,
  AgentType,
  AgentMetaData,
  CreateAgentRequest,
  DashboardResponse,
  DashboardStats,
  WorkflowConfig,
} from '@/types/api';

const AGENT_TYPE_BY_OUTPUT_FORMAT: Record<string, AgentType> = {
  'voice assistant': 'voice',
  'chat widget': 'chat',
  'embedded iframe': 'iframe',
  'api endpoint': 'api',
  'admin dashboard': 'dashboard',
};

const KNOWN_AGENT_TYPES = new Set<AgentType>(['voice', 'chat', 'iframe', 'api', 'dashboard']);
const KNOWN_AGENT_STATUSES = new Set<AgentStatus>(['idle', 'running', 'paused', 'draft', 'queued', 'stopped', 'error']);
const DEFAULT_QUEUE_DURATION_MS = 4 * 60_000;

function normalizeAgentType(rawType?: string | null, outputFormat?: string | null): AgentType {
  const normalizedType = rawType?.toLowerCase();
  if (normalizedType && KNOWN_AGENT_TYPES.has(normalizedType as AgentType)) {
    return normalizedType as AgentType;
  }

  const normalizedOutputFormat = outputFormat?.toLowerCase();
  if (normalizedOutputFormat && AGENT_TYPE_BY_OUTPUT_FORMAT[normalizedOutputFormat]) {
    return AGENT_TYPE_BY_OUTPUT_FORMAT[normalizedOutputFormat];
  }

  return 'iframe';
}

function normalizeAgentStatus(rawStatus: unknown, isActive?: boolean): AgentStatus {
  if (typeof rawStatus === 'string') {
    const normalizedStatus = rawStatus.toLowerCase();
    if (normalizedStatus === 'failed') {
      return 'error';
    }
    if (KNOWN_AGENT_STATUSES.has(normalizedStatus as AgentStatus)) {
      return normalizedStatus as AgentStatus;
    }
  }

  return isActive ? 'running' : 'stopped';
}

function getRelativeTimeLabel(dateValue?: string): string {
  if (!dateValue) {
    return 'Unknown';
  }

  const timestamp = new Date(dateValue).getTime();
  if (Number.isNaN(timestamp)) {
    return 'Unknown';
  }

  const differenceMs = Date.now() - timestamp;
  const minutes = Math.floor(differenceMs / 60_000);
  const hours = Math.floor(differenceMs / 3_600_000);
  const days = Math.floor(differenceMs / 86_400_000);

  if (minutes < 1) {
    return 'Just now';
  }

  if (minutes < 60) {
    return `${minutes} min${minutes === 1 ? '' : 's'} ago`;
  }

  if (hours < 24) {
    return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  }

  return `${days} day${days === 1 ? '' : 's'} ago`;
}

function buildAgentAvatar(name: string): string {
  return `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(name)}`;
}

function normalizeExecutionCount(rawValue: unknown): number {
  return typeof rawValue === 'number' && Number.isFinite(rawValue) ? rawValue : 0;
}

function normalizeFiniteNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

function getFutureTimeDifferenceMs(targetDate?: string): number | undefined {
  if (!targetDate) {
    return undefined;
  }

  const timestamp = new Date(targetDate).getTime();
  if (Number.isNaN(timestamp)) {
    return undefined;
  }

  return Math.max(0, timestamp - Date.now());
}

function formatQueueEtaFromMs(remainingMs: number): string {
  if (remainingMs <= 60_000) {
    return 'Less than 1 min';
  }

  const roundedMinutes = Math.ceil(remainingMs / 60_000);
  return `${roundedMinutes} min${roundedMinutes === 1 ? '' : 's'}`;
}

function getRemainingQueueTimeMs(timing: {
  createdAt?: number;
  estimatedCompletionAt?: string;
  estimatedDurationSeconds?: number;
  estimatedQueueSeconds?: number;
}): number {
  const remainingFromCompletionAt = getFutureTimeDifferenceMs(timing.estimatedCompletionAt);
  if (typeof remainingFromCompletionAt === 'number') {
    return remainingFromCompletionAt;
  }

  if (typeof timing.createdAt === 'number') {
    const configuredDurationMs =
      typeof timing.estimatedDurationSeconds === 'number'
        ? timing.estimatedDurationSeconds * 1000
        : DEFAULT_QUEUE_DURATION_MS;
    return Math.max(0, timing.createdAt + configuredDurationMs - Date.now());
  }

  if (typeof timing.estimatedQueueSeconds === 'number' && timing.estimatedQueueSeconds >= 0) {
    return timing.estimatedQueueSeconds * 1000;
  }

  return DEFAULT_QUEUE_DURATION_MS;
}

function normalizeTypeConfig(rawAgent: Record<string, unknown>, workflowConfig?: WorkflowConfig): AgentMetaData | undefined {
  const typeConfig = (rawAgent.typeConfig as AgentMetaData | undefined) ?? {};
  const recentExecutions = (typeConfig.recentExecutions ??
    (rawAgent.recentExecutions as AgentMetaData['recentExecutions'])) || undefined;
  const iframeUrl =
    typeConfig.iframeUrl ||
    (typeof rawAgent.iframeUrl === 'string' ? rawAgent.iframeUrl : undefined);
  const sourcesType =
    typeConfig.sourcesType ||
    (typeof rawAgent.sourcesType === 'string' ? rawAgent.sourcesType : undefined);
  const sourcesDetail =
    typeConfig.sourcesDetail ||
    (typeof rawAgent.sourcesDetail === 'string' ? rawAgent.sourcesDetail : undefined);
  const estimatedCompletionAt =
    typeConfig.estimatedCompletionAt ||
    (typeof rawAgent.estimatedCompletionAt === 'string' ? rawAgent.estimatedCompletionAt : undefined);
  const estimatedDurationSeconds =
    normalizeFiniteNumber(typeConfig.estimatedDurationSeconds) ??
    normalizeFiniteNumber(rawAgent.estimatedDurationSeconds);
  const estimatedQueueSeconds =
    normalizeFiniteNumber(typeConfig.estimatedQueueSeconds) ??
    normalizeFiniteNumber(rawAgent.estimatedQueueSeconds);

  const normalizedConfig: AgentMetaData = {
    websiteUrl:
      typeConfig.websiteUrl ||
      iframeUrl ||
      (sourcesType === 'website' ? sourcesDetail : undefined) ||
      (typeof rawAgent.websiteUrl === 'string' ? rawAgent.websiteUrl : undefined) ||
      workflowConfig?.knowledgeBase?.sourceUrl,
    iframeUrl,
    sourcesType,
    sourcesDetail,
    estimatedCompletionAt,
    estimatedDurationSeconds,
    estimatedQueueSeconds,
    title:
      typeConfig.title ||
      (typeof rawAgent.title === 'string' ? rawAgent.title : undefined),
    description:
      typeConfig.description ||
      (typeof rawAgent.description === 'string' ? rawAgent.description : undefined),
    tags:
      typeConfig.tags ||
      (Array.isArray(rawAgent.tags) ? rawAgent.tags.filter((tag): tag is string => typeof tag === 'string') : undefined),
    recentExecutions,
    voiceId: typeConfig.voiceId,
    phoneNumber: typeConfig.phoneNumber,
    endpointUrl:
      typeConfig.endpointUrl ||
      (typeof rawAgent.endpointUrl === 'string' ? rawAgent.endpointUrl : undefined),
    shareId:
      typeConfig.shareId ||
      (typeof rawAgent.shareId === 'string' ? rawAgent.shareId : undefined),
  };

  if (
    !normalizedConfig.websiteUrl &&
    !normalizedConfig.iframeUrl &&
    !normalizedConfig.sourcesType &&
    !normalizedConfig.sourcesDetail &&
    !normalizedConfig.estimatedCompletionAt &&
    !normalizedConfig.estimatedDurationSeconds &&
    !normalizedConfig.estimatedQueueSeconds &&
    !normalizedConfig.title &&
    !normalizedConfig.description &&
    !normalizedConfig.tags?.length &&
    !normalizedConfig.recentExecutions &&
    !normalizedConfig.voiceId &&
    !normalizedConfig.phoneNumber &&
    !normalizedConfig.endpointUrl &&
    !normalizedConfig.shareId
  ) {
    return undefined;
  }

  return normalizedConfig;
}

export function buildProcessPromptFromWorkflowConfig(workflowConfig: WorkflowConfig): string {
  const promptSections = [
    workflowConfig.identity?.name ? `Agent name: ${workflowConfig.identity.name}` : null,
    workflowConfig.identity?.description ? `Description: ${workflowConfig.identity.description}` : null,
    workflowConfig.identity?.toneOfVoice ? `Tone of voice: ${workflowConfig.identity.toneOfVoice}` : null,
    workflowConfig.knowledgeBase?.dataSource ? `Knowledge source: ${workflowConfig.knowledgeBase.dataSource}` : null,
    workflowConfig.knowledgeBase?.sourceUrl ? `Source URL: ${workflowConfig.knowledgeBase.sourceUrl}` : null,
    workflowConfig.knowledgeBase?.syncFrequency ? `Sync frequency: ${workflowConfig.knowledgeBase.syncFrequency}` : null,
    workflowConfig.logic?.decisionTree ? `Decision tree: ${workflowConfig.logic.decisionTree}` : null,
    workflowConfig.logic?.apiConnectors ? `API connectors: ${workflowConfig.logic.apiConnectors}` : null,
    workflowConfig.logic?.safetyGuardrails ? `Safety guardrails: ${workflowConfig.logic.safetyGuardrails}` : null,
    workflowConfig.output?.format ? `Output format: ${workflowConfig.output.format}` : null,
    workflowConfig.output?.webhookConfig ? `Webhook config: ${workflowConfig.output.webhookConfig}` : null,
  ].filter(Boolean);

  return promptSections.join('\n');
}

export function buildCreateAgentRequest(workspaceId: string, workflowConfig: WorkflowConfig): CreateAgentRequest {
  return {
    workspaceId,
    workflowConfig,
  };
}

export function normalizeAgent(rawAgent: unknown, options?: { fallbackWorkflowConfig?: WorkflowConfig }): Agent {
  const raw = (rawAgent ?? {}) as Record<string, unknown>;
  const workflowConfig = (raw.workflowConfig as WorkflowConfig | undefined) ?? options?.fallbackWorkflowConfig;
  const name = typeof raw.name === 'string' && raw.name.trim() ? raw.name : workflowConfig?.identity?.name || 'Untitled Agent';
  const description =
    (typeof raw.description === 'string' ? raw.description : '') || workflowConfig?.identity?.description || '';
  const executionCount = normalizeExecutionCount(raw.executionCount);
  const isActive = typeof raw.isActive === 'boolean' ? raw.isActive : undefined;
  const updatedAt = typeof raw.updatedAt === 'string' ? raw.updatedAt : undefined;
  const agentType = normalizeAgentType(
    typeof raw.type === 'string' ? raw.type : undefined,
    workflowConfig?.output?.format,
  );

  return {
    id: typeof raw.id === 'string' ? raw.id : '',
    name,
    description,
    role:
      (typeof raw.role === 'string' ? raw.role : undefined) ||
      workflowConfig?.identity?.toneOfVoice ||
      'Agent',
    type: agentType,
    avatar:
      (typeof raw.avatar === 'string' ? raw.avatar : undefined) ||
      buildAgentAvatar(name),
    status: normalizeAgentStatus(raw.status, isActive),
    model: (typeof raw.model === 'string' ? raw.model : undefined) || 'GPT-4o',
    tasksCompleted: executionCount,
    lastActive: getRelativeTimeLabel(updatedAt),
    lastActiveTimestamp: updatedAt ? new Date(updatedAt).getTime() : undefined,
    stepsCompleted: typeof raw.stepsCompleted === 'number' ? raw.stepsCompleted : undefined,
    workspaceId: typeof raw.workspaceId === 'string' ? raw.workspaceId : undefined,
    outputChannel:
      typeof raw.outputChannel === 'string'
        ? (raw.outputChannel as Agent['outputChannel'])
        : undefined,
    prompt:
      (typeof raw.prompt === 'string' ? raw.prompt : undefined) ||
      (typeof raw.processPrompt === 'string' ? raw.processPrompt : undefined) ||
      (workflowConfig ? buildProcessPromptFromWorkflowConfig(workflowConfig) : undefined),
    isActive,
    executionCount,
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : undefined,
    updatedAt,
    workspace:
      raw.workspace && typeof raw.workspace === 'object'
        ? (raw.workspace as Agent['workspace'])
        : undefined,
    workflowConfig,
    typeConfig: normalizeTypeConfig(raw, workflowConfig),
    dashboardData:
      raw.dashboardData && typeof raw.dashboardData === 'object'
        ? (raw.dashboardData as Agent['dashboardData'])
        : undefined,
    pricing:
      raw.pricing && typeof raw.pricing === 'object'
        ? (raw.pricing as Agent['pricing'])
        : undefined,
  };
}

export function calculateDashboardStats(agents: Agent[]): DashboardStats {
  return {
    totalAgents: agents.length,
    activeTasks: agents.reduce((total, agent) => total + (agent.executionCount ?? agent.tasksCompleted ?? 0), 0),
    storageUsedMb: 0,
  };
}

export function getQueuedAgentEtaLabel(agent: Pick<Agent, 'status' | 'createdAt' | 'typeConfig'>): string | null {
  if (agent.status !== 'queued') {
    return null;
  }

  const createdTimestamp = agent.createdAt ? new Date(agent.createdAt).getTime() : undefined;
  return formatQueueEtaFromMs(getRemainingQueueTimeMs({
    createdAt: typeof createdTimestamp === 'number' && !Number.isNaN(createdTimestamp) ? createdTimestamp : undefined,
    estimatedCompletionAt: agent.typeConfig?.estimatedCompletionAt,
    estimatedDurationSeconds: agent.typeConfig?.estimatedDurationSeconds,
    estimatedQueueSeconds: agent.typeConfig?.estimatedQueueSeconds,
  }));
}

export function getCreationQueueEtaLabel(queueItem: Pick<AgentCreationQueueItem, 'createdAt' | 'estimatedCompletionAt' | 'estimatedQueueSeconds' | 'estimatedDurationSeconds'>): string {
  return formatQueueEtaFromMs(getRemainingQueueTimeMs(queueItem));
}

export function getCreationQueueRemainingMs(queueItem: Pick<AgentCreationQueueItem, 'createdAt' | 'estimatedCompletionAt' | 'estimatedQueueSeconds' | 'estimatedDurationSeconds'>): number {
  return getRemainingQueueTimeMs(queueItem);
}

export function normalizeDashboardResponse(rawResponse: unknown): DashboardResponse {
  const raw = (rawResponse ?? {}) as Record<string, unknown>;
  const rawAgents = Array.isArray(raw.agents)
    ? raw.agents
    : Array.isArray(rawResponse)
      ? (rawResponse as unknown[])
      : [];

  const agents = rawAgents.map((agent) => normalizeAgent(agent));
  const fallbackStats = calculateDashboardStats(agents);
  const rawStats =
    raw.stats && typeof raw.stats === 'object'
      ? (raw.stats as Partial<DashboardStats>)
      : {};

  return {
    stats: {
      totalAgents:
        typeof rawStats.totalAgents === 'number'
          ? rawStats.totalAgents
          : fallbackStats.totalAgents,
      activeTasks:
        typeof rawStats.activeTasks === 'number'
          ? rawStats.activeTasks
          : fallbackStats.activeTasks,
      storageUsedMb:
        typeof rawStats.storageUsedMb === 'number'
          ? rawStats.storageUsedMb
          : fallbackStats.storageUsedMb,
    },
    agents,
  };
}

export function normalizeCreatedAgent(
  rawResponse: unknown,
  requestPayload: CreateAgentRequest,
): Agent {
  return normalizeAgent(rawResponse, { fallbackWorkflowConfig: requestPayload.workflowConfig });
}

export function normalizeUpdatedAgent(rawResponse: unknown, fallbackAgent?: Agent): Agent {
  const raw = (rawResponse ?? {}) as Record<string, unknown>;
  const rawAgent =
    raw.agent && typeof raw.agent === 'object'
      ? { ...fallbackAgent, ...(raw.agent as Record<string, unknown>) }
      : { ...fallbackAgent, ...raw };

  return normalizeAgent(rawAgent, {
    fallbackWorkflowConfig: fallbackAgent?.workflowConfig,
  });
}
