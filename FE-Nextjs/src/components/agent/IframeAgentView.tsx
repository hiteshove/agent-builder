import React, { useState } from 'react';
import { Agent } from '@/types/api';
import { Copy, Check, Code, MessageSquare } from 'lucide-react';
import { toast } from 'sonner';
import { ChatInterface } from '../chat/ChatInterface'; // Reuse for preview

interface IframeAgentViewProps {
    agent: Agent;
}

export const IframeAgentView: React.FC<IframeAgentViewProps> = ({ agent }) => {
    const [copied, setCopied] = useState(false);
    const [showPreview, setShowPreview] = useState(false);

    // Generate specific embed code
    const embedCode = `<iframe
  src="https://agent-builder.com/embed/${agent.id}"
  width="100%"
  height="600px"
  frameborder="0"
></iframe>`;

    const handleCopy = () => {
        navigator.clipboard.writeText(embedCode);
        setCopied(true);
        toast.success("Embed code copied!");
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="flex h-full bg-[var(--bg-secondary)] overflow-hidden">
            {/* Left Panel: Embed Code */}
            <div className="flex-1 flex flex-col items-center justify-center p-8 border-r border-[var(--border-primary)]">
                <div className="max-w-xl w-full bg-[var(--bg-card)] rounded-[24px] border border-[var(--border-primary)] overflow-hidden shadow-xl">
                    <div className="p-8 border-b border-[var(--border-primary)]">
                        <div className="flex items-center gap-4 mb-4">
                            <div className="w-12 h-12 rounded-xl bg-indigo-500/10 flex items-center justify-center">
                                <Code className="w-6 h-6 text-indigo-500" />
                            </div>
                            <div>
                                <h2 className="text-xl font-bold text-[var(--text-primary)]">Embed {agent.name}</h2>
                                <p className="text-[var(--text-muted)] text-sm">Copy this code to add the chatbot to your website.</p>
                            </div>
                        </div>
                    </div>

                    <div className="p-8 bg-[#0D0D15]">
                        <div className="relative group">
                            <pre className="text-gray-300 font-mono text-sm overflow-x-auto p-4 rounded-xl border border-white/10 bg-white/5 line-clamp-none">
                                <code>{embedCode}</code>
                            </pre>
                            <button
                                onClick={handleCopy}
                                className="absolute top-4 right-4 p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors"
                            >
                                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                            </button>
                        </div>
                    </div>

                    <div className="p-6 bg-[var(--bg-tertiary)] flex justify-between items-center">
                        <p className="text-xs text-[var(--text-muted)] font-medium uppercase tracking-widest">
                            Ready to Deploy
                        </p>
                        <button
                            onClick={() => setShowPreview(!showPreview)}
                            className="text-xs font-bold text-indigo-500 hover:text-indigo-400 flex items-center gap-2"
                        >
                            {showPreview ? "Hide Preview" : "Test Chatbot"} <MessageSquare className="w-3 h-3" />
                        </button>
                    </div>
                </div>
            </div>

            {/* Right Panel: Chat Preview */}
            {showPreview && (
                <div className="w-[450px] border-l border-[var(--border-primary)] bg-[var(--bg-primary)] flex flex-col shadow-2xl animate-in slide-in-from-right duration-300">
                    <div className="p-4 border-b border-[var(--border-primary)] bg-[var(--bg-card)]">
                        <h3 className="text-sm font-bold text-[var(--text-primary)]">Preview: {agent.name}</h3>
                    </div>
                    <div className="flex-1 overflow-hidden relative">
                        {/* Render ChatInterface in a constrained container. 
                        We pass minimal props since it's just a preview. */}
                        <ChatInterface
                            agent={agent}
                            onBack={() => { }} // No back action needed in preview
                            // Hide header controls for preview if possible, or we rely on ChatInterface's adaptability
                            isPreview={true}
                        />
                    </div>
                </div>
            )}
        </div>
    );
};
