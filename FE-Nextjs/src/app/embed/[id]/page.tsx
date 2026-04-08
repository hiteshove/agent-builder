'use client';

import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { useParams, useSearchParams } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { RootState } from '@/store';
import { api } from '@/lib/api-client';
import { MOCK_AGENTS } from '@/lib/mock-data/agents';
import { normalizeAgent } from '@/lib/agent-contract';
import type { Agent } from '@/types/api';
import { IframeAgentView } from '@/components/agent/IframeAgentView';

export default function EmbedAgentPage() {
    const params = useParams<{ id: string }>();
    const searchParams = useSearchParams();
    const isMock = searchParams.get('mock') === 'true';
    const agentId = params?.id;
    const storedAgents = useSelector((state: RootState) => state.agent.agents);
    const [agent, setAgent] = useState<Agent | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!agentId) {
            setLoading(false);
            return;
        }

        const loadAgent = async () => {
            setLoading(true);

            const existingAgent = storedAgents.find((item) => item.id === agentId || item.typeConfig?.shareId === agentId);
            if (existingAgent) {
                setAgent(existingAgent);
                setLoading(false);
                return;
            }

            if (isMock) {
                const mockAgent = MOCK_AGENTS.find((item) => item.id === agentId) || null;
                setAgent(mockAgent);
                setLoading(false);
                return;
            }

            try {
                const response = await api.getAgentById(agentId);
                setAgent(response.data ? normalizeAgent(response.data) : null);
            } catch (error) {
                console.error('Failed to load embedded agent', error);
                setAgent(null);
            } finally {
                setLoading(false);
            }
        };

        void loadAgent();
    }, [agentId, isMock, storedAgents]);

    if (loading) {
        return (
            <div className="flex h-screen items-center justify-center bg-[var(--bg-primary)]">
                <Loader2 className="h-8 w-8 animate-spin text-[var(--accent-primary)]" />
            </div>
        );
    }

    if (!agent) {
        return (
            <div className="flex h-screen items-center justify-center bg-[var(--bg-primary)] px-6 text-center text-sm text-[var(--text-muted)]">
                Embedded agent not found.
            </div>
        );
    }

    return (
        <div className="h-screen w-full bg-[var(--bg-primary)]">
            <IframeAgentView agent={agent} mode="embed" />
        </div>
    );
}
