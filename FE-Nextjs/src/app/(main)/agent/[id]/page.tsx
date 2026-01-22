'use client';

import { useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '@/store';
import { removeAgent } from '@/store/slices/agentSlice';
import { ChatInterface } from '@/components/chat/ChatInterface';
import { VoiceAgentView } from '@/components/agent/VoiceAgentView';
import { IframeAgentView } from '@/components/agent/IframeAgentView';
import { ApiAgentView } from '@/components/agent/ApiAgentView';
import { MockApi } from '@/app/api/mock';
import { toast } from 'sonner';
import { Agent } from '@/types/api';
import { ArrowLeft, Trash2, Share2 } from 'lucide-react';
import { AgentDashboardView } from '@/components/agent/AgentDashboardView';

export default function AgentPage({ params }: { params: Promise<{ id: string }> }) {
    const router = useRouter();
    const { id } = use(params);
    const dispatch = useDispatch();
    const agents = useSelector((state: RootState) => state.agent.agents);
    const [agent, setAgent] = useState<Agent | null>(null);

    useEffect(() => {
        const found = agents.find(a => a.id === id);
        if (found) {
            setAgent(found);
        } else {
            router.push('/dashboard');
        }
    }, [id, agents, router]);

    const handleDelete = async (id: string) => {
        if (confirm("Are you sure you want to delete this agent?")) {
            const success = await MockApi.deleteAgent(id);
            if (success) {
                dispatch(removeAgent(id));
                toast.success("Agent deleted");
                router.push('/dashboard');
            }
        }
    };

    const handleShare = async (id: string) => {
        const { link } = await MockApi.shareAgent(id);
        navigator.clipboard.writeText(link);
        toast.success("Share link copied to clipboard!");
    };

    const handleSwitchAgent = (newAgent: Agent) => {
        router.push(`/agent/${newAgent.id}`);
    };

    if (!agent) return null;

    // Chat Interface handles its own header/layout usually, but we want to wrap others
    if (agent.type === 'chat' || !agent.type) {
        return (
            <ChatInterface
                agent={agent}
                allAgents={agents} // Pass all agents for switching
                onBack={() => router.push('/dashboard')}
                onDelete={handleDelete}
                onShare={handleShare}
                onSwitchAgent={handleSwitchAgent}
            />
        );
    }

    // Common Layout for other types
    return (
        <div className="flex flex-col h-full bg-[var(--bg-primary)]">
            {/* Header */}
            <div className="flex items-center justify-between px-10 py-5 border-b border-[var(--border-primary)] bg-[var(--bg-card)] z-10 sticky top-0">
                <div className="flex items-center gap-6">
                    <button
                        onClick={() => router.push('/dashboard')}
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

            {/* Content View */}
            <div className="flex-1 overflow-hidden relative">
                {agent.type === 'voice' && <VoiceAgentView agent={agent} />}
                {agent.type === 'iframe' && <IframeAgentView agent={agent} />}
                {agent.type === 'api' && <ApiAgentView agent={agent} />}
                {agent.type === 'dashboard' && <AgentDashboardView agent={agent} />}
            </div>
        </div>
    );
}
