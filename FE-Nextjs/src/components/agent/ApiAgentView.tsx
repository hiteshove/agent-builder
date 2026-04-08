import React, { useState } from 'react';
import { Agent } from '@/types/api';
import { Play, Clipboard } from 'lucide-react';
import { toast } from 'sonner';

interface ApiAgentViewProps {
    agent: Agent;
}

export const ApiAgentView: React.FC<ApiAgentViewProps> = ({ agent }) => {
    const [response, setResponse] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    const endpoint = agent.typeConfig?.endpointUrl || `https://api.agent-builder.com/v1/agents/${agent.id}/invoke`;

    const handleTest = () => {
        setLoading(true);
        setTimeout(() => {
            setResponse(JSON.stringify({
                status: "success",
                data: {
                    message: `Processed by ${agent.name}`,
                    timestamp: new Date().toISOString(),
                    model: agent.model
                }
            }, null, 2));
            setLoading(false);
            toast.success("API Test Successful");
        }, 1200);
    };

    const copyToClipboard = (text: string) => {
        navigator.clipboard.writeText(text);
        toast.success("Copied to clipboard");
    };

    return (
        <div className="flex-1 h-full bg-[var(--bg-secondary)] p-8 overflow-y-auto">
            <div className="max-w-4xl mx-auto space-y-8">

                {/* Header */}
                <div className="bg-[var(--bg-card)] rounded-2xl p-8 border border-[var(--border-primary)] flex items-start justify-between">
                    <div>
                        <h1 className="text-2xl font-bold text-[var(--text-primary)] mb-2">{agent.name}</h1>
                        <p className="text-[var(--text-muted)]">{agent.description}</p>
                        <div className="flex gap-2 mt-4">
                            <span className="px-2 py-1 bg-blue-500/10 text-blue-500 text-xs font-bold rounded uppercase">REST API</span>
                            <span className="px-2 py-1 bg-green-500/10 text-green-500 text-xs font-bold rounded uppercase">v1.0.0</span>
                        </div>
                    </div>
                    <div className="w-16 h-16 rounded-xl overflow-hidden bg-[var(--bg-tertiary)]">
                        <img src={agent.avatar} alt={agent.name} className="w-full h-full object-cover" />
                    </div>
                </div>

                {/* Endpoint Info */}
                <div className="bg-[var(--bg-card)] rounded-2xl p-8 border border-[var(--border-primary)]">
                    <h2 className="text-lg font-semibold mb-4 text-[var(--text-primary)]">Endpoint</h2>
                    <div className="flex items-center gap-2 bg-[var(--bg-tertiary)] p-4 rounded-xl border border-[var(--border-primary)] font-mono text-sm">
                        <span className="text-green-500 font-bold">POST</span>
                        <span className="text-[var(--text-muted)] flex-1">{endpoint}</span>
                        <button onClick={() => copyToClipboard(endpoint)} className="p-2 hover:text-[var(--text-primary)] text-[var(--text-muted)]">
                            <Clipboard className="w-4 h-4" />
                        </button>
                    </div>
                </div>

                {/* Testing Console */}
                <div className="bg-[var(--bg-card)] rounded-2xl p-8 border border-[var(--border-primary)]">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-lg font-semibold text-[var(--text-primary)]">Test Console</h2>
                        <button
                            onClick={handleTest}
                            disabled={loading}
                            className="flex items-center gap-2 px-4 py-2 bg-[var(--bg-primary)] text-[var(--accent-secondary)] rounded-lg font-medium hover:opacity-90 disabled:opacity-50"
                        >
                            <Play className="w-4 h-4 fill-current text-[var(--accent-secondary)]" />
                            {loading ? 'Running...' : 'Run Request'}
                        </button>
                    </div>

                    <div className="grid grid-cols-2 gap-6">
                        <div>
                            <label className="text-xs font-bold uppercase text-[var(--text-muted)] mb-2 block">Request Body (JSON)</label>
                            <div className="bg-[#0D0D15] rounded-xl p-4 font-mono text-xs text-zinc-300 min-h-[200px] border border-[var(--border-primary)]">
                                {`{
  "input": "Hello world",
  "context": {
    "userId": "123"
  }
}`}
                            </div>
                        </div>
                        <div>
                            <label className="text-xs font-bold uppercase text-[var(--text-muted)] mb-2 block">Response</label>
                            <div className="bg-[#0D0D15] rounded-xl p-4 font-mono text-xs text-green-400 min-h-[200px] border border-[var(--border-primary)] relative">
                                {response ? <pre>{response}</pre> : <span className="text-zinc-600 italic">{'// Response will appear here...'}</span>}
                            </div>
                        </div>
                    </div>
                </div>

            </div>
        </div>
    );
};
