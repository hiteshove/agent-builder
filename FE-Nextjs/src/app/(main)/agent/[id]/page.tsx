'use client';

import { useEffect, useState, useRef, use, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '@/store';
import { removeAgent, setCurrentAgent } from '@/store/slices/agentSlice';
import { ChatInterface } from '@/components/chat/ChatInterface';
import { VoiceAgentView } from '@/components/agent/VoiceAgentView';
import { IframeAgentView } from '@/components/agent/IframeAgentView';
import { ApiAgentView } from '@/components/agent/ApiAgentView';
import { toast } from 'sonner';
import { Agent } from '@/types/api';
import { ArrowLeft, Trash2, Share2, Loader2 } from 'lucide-react';
import { AgentDashboardView } from '@/components/agent/AgentDashboardView';
import { api } from '@/lib/api-client';
import { MOCK_AGENTS } from '@/lib/mock-data/agents';
import { normalizeAgent } from '@/lib/agent-contract';

function formatDateLabel(dateValue?: string) {
    if (!dateValue) return 'Unknown';
    const parsed = new Date(dateValue);
    if (Number.isNaN(parsed.getTime())) return 'Unknown';
    return parsed.toLocaleString();
}

function getKnowledgeModeLabel(agent: Agent) {
    const decisionTree = agent.workflowConfig?.logic?.decisionTree?.toLowerCase() ?? '';
    return decisionTree.includes('page index') ? 'Page Index' : 'RAG';
}

function getSourceTypeLabel(agent: Agent) {
    return agent.typeConfig?.sourcesType || agent.workflowConfig?.knowledgeBase?.dataSource || 'Not set';
}

function AgentPageContent({ id }: { id: string }) {
    const router = useRouter();
    const searchParams = useSearchParams();
    const isMock = searchParams.get('mock') === 'true';
    const dispatch = useDispatch();
    const agents = useSelector((state: RootState) => state.agent.agents);
    const [agent, setAgent] = useState<Agent | null>(null);
    const [loading, setLoading] = useState(true);
    const fetchAttempted = useRef(false);

    useEffect(() => {
        if (fetchAttempted.current) return;
        fetchAttempted.current = true;

        const fetchAgent = async () => {
            setLoading(true);

            // Mock mode — look up in mock data
            if (isMock) {
                const found = MOCK_AGENTS.find(a => a.id === id) || agents.find(a => a.id === id);
                if (found) {
                    setAgent(found);
                    dispatch(setCurrentAgent(found));
                } else {
                    toast.error('Agent not found');
                    router.push('/dashboard?mock=true');
                }
                setLoading(false);
                return;
            }

            // Try Redux store first (cached from dashboard)
            const found = agents.find(a => a.id === id);
            if (found) {
                setAgent(found);
                dispatch(setCurrentAgent(found));
                setLoading(false);
                return;
            }

            // Fetch from API
            try {
                const response = await api.getAgentById(id);
                if (response.data) {
                    const agentData = normalizeAgent(response.data);
                    setAgent(agentData);
                    dispatch(setCurrentAgent(agentData));
                } else {
                    toast.error('Agent not found');
                    router.push('/dashboard');
                }
            } catch (err) {
                console.error('Failed to fetch agent:', err);
                toast.error('Failed to load agent details');
                router.push('/dashboard');
            } finally {
                setLoading(false);
            }
        };

        fetchAgent();
    }, [id, agents, router, dispatch, isMock]);

    const handleDelete = async (agentId: string) => {
        if (!confirm("Are you sure you want to delete this agent?")) return;

        if (isMock) {
            dispatch(removeAgent(agentId));
            toast.success("Agent deleted");
            router.push('/dashboard?mock=true');
            return;
        }

        try {
            await api.deleteAgent(agentId);
            dispatch(removeAgent(agentId));
            toast.success("Agent deleted");
            router.push('/dashboard');
        } catch {
            toast.error("Failed to delete agent");
        }
    };

    const handleShare = async (agentId: string) => {
        const shareUrl = `${window.location.origin}/share/${agentId}`;
        try {
            await navigator.clipboard.writeText(shareUrl);
            toast.success("Share link copied to clipboard!");
        } catch {
            toast.error("Failed to copy share link");
        }
    };

    const handleSwitchAgent = (newAgent: Agent) => {
        router.push(`/agent/${newAgent.id}${isMock ? '?mock=true' : ''}`);
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-full bg-[var(--bg-primary)]">
                <div className="flex flex-col items-center gap-4">
                    <Loader2 className="w-8 h-8 text-[var(--accent-primary)] animate-spin" />
                    <p className="text-sm text-[var(--text-muted)] font-medium">Loading agent...</p>
                </div>
            </div>
        );
    }

    if (!agent) return null;

    if (agent.status === 'error') {
        return (
            <div className="flex h-full items-center justify-center bg-[var(--bg-primary)] px-6">
                <div className="max-w-xl rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-card)] p-8 text-center">
                    <h2 className="text-xl font-bold text-[var(--text-primary)]">Agent setup failed</h2>
                    <p className="mt-3 text-sm text-[var(--text-muted)]">
                        {agent.description || 'This agent failed during ingestion. Please go back and retry with existing or new knowledge base files.'}
                    </p>
                    <button
                        onClick={() => router.push(`/dashboard${isMock ? '?mock=true' : ''}`)}
                        className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-sm font-semibold text-[var(--text-inverse)] hover:opacity-90"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Back to Dashboard
                    </button>
                </div>
            </div>
        );
    }

    if (agent.type === 'chat' || !agent.type) {
        return (
            <ChatInterface
                agent={agent}
                allAgents={agents}
                onBack={() => router.push(`/dashboard${isMock ? '?mock=true' : ''}`)}
                onDelete={handleDelete}
                onShare={handleShare}
                onSwitchAgent={handleSwitchAgent}
                enableAiSession={!isMock}
            />
        );
    }

    return (
        <div className="flex flex-col h-full bg-[var(--bg-primary)]">
            <div className="flex items-center justify-between px-10 py-5 border-b border-[var(--border-primary)] bg-[var(--bg-card)] z-10 sticky top-0">
                <div className="flex items-center gap-6">
                    <button
                        onClick={() => router.push(`/dashboard${isMock ? '?mock=true' : ''}`)}
                        className="p-3 hover:bg-[var(--bg-tertiary)] rounded-2xl transition-all text-[var(--text-muted)] hover:text-[var(--text-primary)] active:scale-95"
                    >
                        <ArrowLeft className="w-5 h-5" />
                    </button>
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-[var(--bg-tertiary)] overflow-hidden border border-[var(--border-primary)] p-0.5">
                            <img src={agent.avatar} alt={agent.name} className="w-full h-full object-cover rounded-[14px]" />
                        </div>
                        <div>
                            <div className="flex items-center gap-3">
                                <h3 className="font-bold text-[17px] text-[var(--text-primary)] tracking-tight">{agent.name}</h3>
                                {agent.type && (
                                    <span className="px-2 py-0.5 rounded-lg text-[9px] bg-[var(--bg-tertiary)] text-[var(--text-muted)] font-extrabold uppercase tracking-widest">
                                        {agent.type}
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <button
                        onClick={() => handleDelete(agent.id)}
                        className="p-3 hover:bg-red-500/10 hover:text-red-500 rounded-2xl transition-all text-[var(--text-muted)]"
                    >
                        <Trash2 className="w-5 h-5" />
                    </button>
                    <button
                        onClick={() => handleShare(agent.id)}
                        className="px-6 py-2.5 rounded-full bg-[var(--accent-primary)] text-[var(--text-inverse)] text-[14px] font-bold hover:opacity-90 transition-all shadow-lg active:scale-95 flex items-center gap-2"
                    >
                        <Share2 className="w-4 h-4" />
                        Share
                    </button>
                </div>
            </div>

            <div className="border-b border-[var(--border-primary)] bg-[var(--bg-card)] px-10 py-3">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded-full border border-[var(--border-primary)] px-3 py-1 text-[var(--text-muted)]">
                        Created: {formatDateLabel(agent.createdAt)}
                    </span>
                    <span className="rounded-full border border-[var(--border-primary)] px-3 py-1 text-[var(--text-muted)]">
                        Mode: {getKnowledgeModeLabel(agent)}
                    </span>
                    <span className="rounded-full border border-[var(--border-primary)] px-3 py-1 text-[var(--text-muted)]">
                        Source: {getSourceTypeLabel(agent)}
                    </span>
                    {agent.typeConfig?.sourcesDetail && (
                        <span className="rounded-full border border-[var(--border-primary)] px-3 py-1 text-[var(--text-muted)]">
                            Source Detail: {agent.typeConfig.sourcesDetail}
                        </span>
                    )}
                </div>
            </div>

            <div className="flex-1 overflow-hidden relative">
                {agent.type === 'voice' && <VoiceAgentView agent={agent} />}
                {agent.type === 'iframe' && <IframeAgentView agent={agent} />}
                {agent.type === 'api' && <ApiAgentView agent={agent} />}
                {agent.type === 'dashboard' && <AgentDashboardView agent={agent} />}
            </div>
        </div>
    );
}

export default function AgentPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    return (
        <Suspense fallback={
            <div className="flex items-center justify-center h-full bg-[var(--bg-primary)]">
                <Loader2 className="w-8 h-8 text-[var(--accent-primary)] animate-spin" />
            </div>
        }>
            <AgentPageContent id={id} />
        </Suspense>
    );
}
