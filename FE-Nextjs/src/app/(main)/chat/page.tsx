'use client';

import { MinimalistHome, type AgentTemplateChip } from '@/components/chat/MinimalistHome';
import { ChatInterface } from '@/components/chat/ChatInterface';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState, useMemo, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { RootState } from '@/store';
import { api } from '@/lib/api-client';
import type { Agent, AgentTemplate } from '@/types/api';

const TEMPLATE_CACHE_KEY = 'chat-template-chips-v1';
const TEMPLATE_CACHE_TTL_MS = 60_000;

type TemplateCachePayload = {
    timestamp: number;
    data: AgentTemplateChip[];
};

const toTemplateList = (payload: unknown): AgentTemplate[] => {
    if (Array.isArray(payload)) {
        return payload as AgentTemplate[];
    }

    if (payload && typeof payload === 'object') {
        const wrapper = payload as {
            data?: unknown;
            templates?: unknown;
            items?: unknown;
        };

        if (Array.isArray(wrapper.data)) {
            return wrapper.data as AgentTemplate[];
        }

        if (Array.isArray(wrapper.templates)) {
            return wrapper.templates as AgentTemplate[];
        }

        if (Array.isArray(wrapper.items)) {
            return wrapper.items as AgentTemplate[];
        }
    }

    return [];
};

const normalizeTemplateChips = (templates: AgentTemplate[]): AgentTemplateChip[] => {
    return templates.reduce<AgentTemplateChip[]>((chips, template, index) => {
        const title = (template.name || template.title || '').trim();

        if (!title) {
            return chips;
        }

        const slug = title
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '');

        const id = (template.id || '').trim() || `template-${slug || index + 1}`;
        const prompt = (template.prompt || '').trim();

        chips.push({
            id,
            title,
            icon: (template.icon || '').trim() || undefined,
            iconBackgroundColor: (template.iconBackgroundColor || '').trim() || undefined,
            prompt: prompt || undefined,
        });

        return chips;
    }, []);
};

export default function ChatPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const agentId = searchParams.get('agentId');
    const userProfile = useSelector((state: RootState) => state.userProfile);
    
    // Get default AI settings from Redux
    const aiSettings = useSelector((state: RootState) => state.ai);

    // Default Intelegencia Chat Assistant (dynamically uses the default model)
    const defaultAssistant: Agent = useMemo(() => ({
        id: 'agent-builder',
        name: 'Agent Builder',
        description: 'Your AI-powered assistant for any task. Ask me anything!',
        model: aiSettings.defaultModel || 'GPT-4o', // Use default model from settings
        status: 'running',
        tasksCompleted: 0,
        avatar: 'https://api.dicebear.com/7.x/bottts/svg?seed=agent-builder',
        role: 'General Assistant',
        lastActive: 'Now'
    }), [aiSettings.defaultModel]);

    // Local state to hold the initial message (not in URL)
    const [pendingMessage, setPendingMessage] = useState<string | undefined>(undefined);
    const [templateChips, setTemplateChips] = useState<AgentTemplateChip[]>([]);

    // Get agents from Redux
    const agents = useSelector((state: RootState) => state.agent.agents);

    useEffect(() => {
        let isMounted = true;

        const readCachedTemplates = (): AgentTemplateChip[] | null => {
            if (typeof window === 'undefined') {
                return null;
            }

            try {
                const raw = window.sessionStorage.getItem(TEMPLATE_CACHE_KEY);
                if (!raw) {
                    return null;
                }

                const cached = JSON.parse(raw) as TemplateCachePayload;
                const isFresh = Date.now() - cached.timestamp < TEMPLATE_CACHE_TTL_MS;
                if (!isFresh || !Array.isArray(cached.data)) {
                    return null;
                }

                return cached.data;
            } catch {
                return null;
            }
        };

        const writeCachedTemplates = (data: AgentTemplateChip[]): void => {
            if (typeof window === 'undefined') {
                return;
            }

            try {
                const payload: TemplateCachePayload = {
                    timestamp: Date.now(),
                    data,
                };
                window.sessionStorage.setItem(TEMPLATE_CACHE_KEY, JSON.stringify(payload));
            } catch {
                // Ignore session storage write failures.
            }
        };

        const loadAgentTemplates = async () => {
            try {
                const cachedTemplates = readCachedTemplates();
                if (cachedTemplates) {
                    setTemplateChips(cachedTemplates);
                    return;
                }

                const response = await api.getAgentTemplates();

                if (!isMounted) {
                    return;
                }

                if (response.error) {
                    return;
                }

                const templates = toTemplateList(response.data);
                const normalized = normalizeTemplateChips(templates);
                setTemplateChips(normalized);
                writeCachedTemplates(normalized);
            } catch (error) {
                console.error('Error loading templates:', error);
            }
        };

        loadAgentTemplates();

        return () => {
            isMounted = false;
        };
    }, []);

    // Find the current agent from Redux state, or use default assistant
    const agent = useMemo(() => {
        if (agentId) {
            return agents.find(a => a.id === agentId) || null;
        }
        return null;
    }, [agentId, agents]);

    const handleSelectAgent = (selectedAgent: Agent) => {
        // If it's a specialized agent type, go to its dedicated page
        if (['voice', 'iframe', 'api'].includes(selectedAgent.type || '')) {
            router.push(`/agent/${selectedAgent.id}`);
        } else {
            // Otherwise stay in the chat interface
            router.push(`/chat?agentId=${selectedAgent.id}`);
        }
    };

    const handleSearch = (query: string) => {
        // Store the message in state, not in URL
        setPendingMessage(query);
        // Navigate to chat without agentId - will use default assistant
        // Or if you want to use a specific agent:
        // router.push(`/chat?agentId=${agents[0]?.id || 'intelegencia-assistant'}`);
    };

    // If user searched and we have a pending message, show chat with default assistant
    if (pendingMessage && !agentId) {
        return (
            <ChatInterface
                agent={defaultAssistant}
                onBack={() => {
                    setPendingMessage(undefined);
                }}
                initialMessage={pendingMessage}
            />
        );
    }

    // If we have an agentId and found the agent, show ChatInterface
    if (agentId && agent) {
        return <ChatInterface agent={agent} onBack={() => router.push('/chat')} />;
    }

    // If agentId provided but not found, use default assistant
    if (agentId && !agent) {
        return <ChatInterface agent={defaultAssistant} onBack={() => router.push('/chat')} />;
    }

    // Otherwise show the home screen with agent selection
    return (
        <MinimalistHome
            onSearch={handleSearch}
            onNewAgent={() => router.push('/dashboard')}
            recentAgents={agents.slice(0, 5)}
            onSelectAgent={handleSelectAgent}
            onMoreClick={() => router.push('/dashboard')}
            templates={templateChips}
            userName={userProfile?.displayName || "There"}
        />
    );
}
