"use client";

import React, { useRef, useEffect } from "react";
import { XCircle, Send, Sparkles } from "lucide-react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import { KnowledgeBaseFile } from "@/types/api";
import { FileIcon } from "./FileIcon";
import { MessageSquare } from "lucide-react";

interface MultiFileChatProps {
    isOpen: boolean;
    selectedIds: Set<string>;
    documents: KnowledgeBaseFile[];
    chatMessages: { role: 'user' | 'assistant'; content: string }[];
    chatInput: string;
    isTyping: boolean;
    onClose: () => void;
    onChatInputChange: (value: string) => void;
    onSendMessage: () => void;
}

export const MultiFileChat: React.FC<MultiFileChatProps> = ({
    isOpen,
    selectedIds,
    documents,
    chatMessages,
    chatInput,
    isTyping,
    onClose,
    onChatInputChange,
    onSendMessage,
}) => {
    const chatEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [chatMessages]);

    if (!isOpen || selectedIds.size === 0) return null;

    return (
        <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="fixed right-0 top-0 w-1/2 h-full bg-white border-l border-[var(--border-primary)] flex flex-col shadow-2xl z-30"
        >
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border-primary)]">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-100 to-purple-100 flex items-center justify-center">
                        <MessageSquare className="w-5 h-5 text-blue-600" />
                    </div>
                    <div className="min-w-0">
                        <h2 className="text-base font-semibold text-[var(--text-primary)]">Chat with {selectedIds.size} files</h2>
                        <p className="text-xs text-[var(--text-muted)]">
                            {Array.from(selectedIds).slice(0, 3).map(id => documents.find(d => d.id === id)?.name || 'Untitled').join(', ')}
                            {selectedIds.size > 3 && ` +${selectedIds.size - 3} more`}
                        </p>
                    </div>
                </div>
                <button onClick={onClose} className="p-2 hover:bg-zinc-100 rounded-full transition-colors">
                    <XCircle className="w-5 h-5 text-zinc-400" />
                </button>
            </div>

            <div className="flex-1 overflow-hidden flex flex-col bg-gradient-to-b from-zinc-50 to-white">
                {/* Selected Files */}
                <div className="p-4 border-b bg-white">
                    <p className="text-xs font-medium text-zinc-500 mb-2">SELECTED FILES</p>
                    <div className="flex flex-wrap gap-2">
                        {Array.from(selectedIds).map(id => {
                            const doc = documents.find(d => d.id === id);
                            if (!doc) return null;
                            return (
                                <div key={id} className="flex items-center gap-2 px-3 py-1.5 bg-zinc-100 rounded-full text-sm">
                                    <FileIcon type={doc.type === 'folder' ? 'folder' : doc.type} />
                                    <span className="text-zinc-700 truncate max-w-[100px]">{doc.name || 'Untitled'}</span>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Messages */}
                <div className="flex-1 p-6 space-y-4 overflow-y-auto">
                    {chatMessages.length === 0 && (
                        <div className="flex flex-col items-center justify-center h-full text-center">
                            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-100 to-purple-100 flex items-center justify-center mb-4">
                                <Sparkles className="w-8 h-8 text-blue-600" />
                            </div>
                            <h3 className="text-lg font-semibold text-zinc-800 mb-2">Chat with multiple files</h3>
                            <p className="text-sm text-zinc-500 max-w-xs">Ask questions about all {selectedIds.size} selected files</p>
                        </div>
                    )}
                    {chatMessages.map((msg, idx) => (
                        <div key={idx} className={cn("flex", msg.role === 'user' ? "justify-end" : "justify-start")}>
                            <div className={cn(
                                "max-w-[80%] p-4 rounded-2xl text-sm whitespace-pre-wrap",
                                msg.role === 'user' ? "bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-br-md" : "bg-white border border-zinc-200 text-zinc-800 rounded-bl-md shadow-sm"
                            )}>
                                {msg.content}
                            </div>
                        </div>
                    ))}
                    {isTyping && (
                        <div className="flex justify-start">
                            <div className="bg-white border border-zinc-200 rounded-2xl rounded-bl-md p-4 shadow-sm">
                                <div className="flex gap-1.5">
                                    <div className="w-2 h-2 bg-zinc-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                                    <div className="w-2 h-2 bg-zinc-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                                    <div className="w-2 h-2 bg-zinc-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                                </div>
                            </div>
                        </div>
                    )}
                    <div ref={chatEndRef} />
                </div>

                {/* Input */}
                <div className="p-4 border-t border-zinc-200 bg-white">
                    <div className="flex gap-3">
                        <input
                            className="flex-1 px-4 py-3 bg-zinc-100 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                            placeholder={`Ask about ${selectedIds.size} files...`}
                            value={chatInput}
                            onChange={(e) => onChatInputChange(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && onSendMessage()}
                            disabled={isTyping}
                        />
                        <button onClick={onSendMessage} disabled={!chatInput.trim() || isTyping} className="px-4 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl hover:opacity-90 disabled:opacity-50 transition-all">
                            <Send className="w-5 h-5" />
                        </button>
                    </div>
                </div>
            </div>
        </motion.div>
    );
};

export default MultiFileChat;
