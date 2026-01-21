'use client';

import { MinimalistHome } from '@/components/chat/MinimalistHome';
import { ChatInterface } from '@/components/chat/ChatInterface';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState, useMemo } from 'react';
import { useSelector } from 'react-redux';
import { RootState } from '@/store';
import type { Agent } from '@/types/api';

export default function ChatPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const agentId = searchParams.get('agentId');
    const userProfile = useSelector((state: RootState) => state.userProfile);
    
    // Get default AI settings from Redux
    const aiSettings = useSelector((state: RootState) => state.ai);

    // Default Intelegencia Chat Assistant (dynamically uses the default model)
    const defaultAssistant: Agent = useMemo(() => ({
        id: 'intelegencia-assistant',
        name: 'Intelegencia Assistant',
        description: 'Your AI-powered assistant for any task. Ask me anything!',
        model: aiSettings.defaultModel || 'GPT-4o', // Use default model from settings
        status: 'running',
        tasksCompleted: 0,
        avatar: 'https://api.dicebear.com/7.x/bottts/svg?seed=intelegencia',
        role: 'General Assistant',
        lastActive: 'Now'
    }), [aiSettings.defaultModel]);

    // Local state to hold the initial message (not in URL)
    const [pendingMessage, setPendingMessage] = useState<string | undefined>(undefined);

    // Get agents from Redux
    const agents = useSelector((state: RootState) => state.agent.agents);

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
            userName={userProfile?.displayName || "There"}
        />
    );
}
