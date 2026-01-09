'use client';

import { useEffect, useState } from 'react';
import { VoiceAgentView } from '@/components/agent/VoiceAgentView';
import { IframeAgentView } from '@/components/agent/IframeAgentView';
import { ApiAgentView } from '@/components/agent/ApiAgentView';
import { ChatInterface } from '@/components/chat/ChatInterface';
import { Agent } from '@/types/api';
import { Loader2 } from 'lucide-react';
import { useParams } from 'next/navigation';

// Mock data mapping for demo share IDs
const MOCK_SHARED_AGENTS: Record<string, Agent> = {
    'demo1': {
        id: '1',
        name: 'Shared Assistant',
        description: 'This is a shared version of the assistant.',
        model: 'GPT-4o',
        status: 'running',
        tasksCompleted: 42,
        avatar: 'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=100&h=100&fit=crop',
        role: 'Support',
        type: 'chat',
        lastActive: 'Now'
    }
};

export default function SharePage() {
    // useParams is safe to use in Client Components in Next.js 13+
    const params = useParams();
    const shareId = params?.shareId as string;
    const [agent, setAgent] = useState<Agent | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Simulate fetch
        setTimeout(() => {
            // For demo, we just return a default agent or one from mock map if explicitly there
            // In real app, we would fetch by shareId from backend
            setAgent(MOCK_SHARED_AGENTS[shareId] || {
                ...MOCK_SHARED_AGENTS['demo1'],
                id: `shared-${shareId}`,
                name: `Shared Agent ${shareId.substring(0, 4)}`
            });
            setLoading(false);
        }, 1000);
    }, [shareId]);

    if (loading) {
        return (
            <div className="flex items-center justify-center h-screen bg-[var(--bg-primary)]">
                <Loader2 className="w-8 h-8 animate-spin text-[var(--accent-primary)]" />
            </div>
        );
    }

    if (!agent) {
        return (
            <div className="flex items-center justify-center h-screen bg-[var(--bg-primary)] text-[var(--text-muted)]">
                Agent not found or link expired.
            </div>
        );
    }

    // Render Read-Only Views
    if (agent.type === 'chat') {
        return (
            <div className="h-screen w-full">
                {/* Simplified Chat Interface for Share (No delete, no switch) */}
                <ChatInterface
                    agent={agent}
                    onBack={() => { }} // No back button on public share
                />
            </div>
        );
    }

    return (
        <div className="flex flex-col h-screen bg-[var(--bg-primary)]">
            <div className="flex items-center justify-between px-10 py-5 border-b border-[var(--border-primary)] bg-[var(--bg-card)] z-10 sticky top-0">
                <div className="flex items-center gap-4">
                    <h1 className="text-lg font-bold">Shared Agent Preview</h1>
                    <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs">Read Only</span>
                </div>
            </div>
            <div className="flex-1 overflow-hidden relative">
                {agent.type === 'voice' && <VoiceAgentView agent={agent} />}
                {agent.type === 'iframe' && <IframeAgentView agent={agent} />}
                {agent.type === 'api' && <ApiAgentView agent={agent} />}
            </div>
        </div>
    );
}
