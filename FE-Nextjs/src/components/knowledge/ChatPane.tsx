"use client";

import React, { useRef, useEffect } from "react";
import { Send, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { KnowledgeBaseFile } from "@/types/api";
import { FileIcon } from "./FileIcon";

interface ChatPaneProps {
    selectedFile?: KnowledgeBaseFile | null;
    chatMessages: { role: 'user' | 'assistant'; content: string }[];
    chatInput: string;
    setChatInput: (value: string) => void;
    isTyping: boolean;
    onSendMessage: () => void;
    // Multi-file chat props
    isMultiFile?: boolean;
    selectedIds?: Set<string>;
    documents?: KnowledgeBaseFile[];
}

export const ChatPane: React.FC<ChatPaneProps> = ({
    selectedFile,
    chatMessages,
    chatInput,
    setChatInput,
    isTyping,
    onSendMessage,
    isMultiFile = false,
    selectedIds,
    documents = [],
}) => {
    const chatEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [chatMessages]);

    const contextDescription = isMultiFile && selectedIds
        ? `${selectedIds.size} selected files`
        : selectedFile?.type === 'folder'
            ? 'folder'
            : 'document';

    return (
        <>
            {/* Chat Messages */}
            <div className="flex-1 p-6 space-y-4 overflow-y-auto">
                {/* Multi-file selected files list */}
                {isMultiFile && selectedIds && selectedIds.size > 0 && (
                    <div className="p-4 border-b bg-white rounded-xl mb-4">
                        <p className="text-xs font-medium text-zinc-500 mb-2">SELECTED FILES</p>
                        <div className="flex flex-wrap gap-2">
                            {Array.from(selectedIds).map(id => {
                                const doc = documents.find(d => d.id === id);
                                if (!doc) return null;
                                return (
                                    <div key={id} className="flex items-center gap-2 px-3 py-1.5 bg-zinc-100 rounded-full text-sm">
                                        <FileIcon type={doc.type === 'folder' ? 'folder' : doc.type} size="sm" />
                                        <span className="text-zinc-700 truncate max-w-[100px]">{doc.name || 'Untitled'}</span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                {chatMessages.length === 0 && (
                    <div className="flex flex-col items-center justify-center h-full text-center">
                        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-100 to-purple-100 flex items-center justify-center mb-4">
                            <Sparkles className="w-8 h-8 text-blue-600" />
                        </div>
                        <h3 className="text-lg font-semibold text-zinc-800 mb-2">
                            {isMultiFile ? 'Chat with multiple files' : 'Start a conversation'}
                        </h3>
                        <p className="text-sm text-zinc-500 max-w-xs">
                            {isMultiFile
                                ? `Ask questions about all ${selectedIds?.size || 0} selected files and I'll help you find answers across them.`
                                : `Ask questions about this ${contextDescription} and I'll help you find answers.`
                            }
                        </p>
                    </div>
                )}

                {chatMessages.map((msg, idx) => (
                    <div key={idx} className={cn("flex", msg.role === 'user' ? "justify-end" : "justify-start")}>
                        <div className={cn(
                            "max-w-[80%] p-4 rounded-2xl text-sm whitespace-pre-wrap",
                            msg.role === 'user'
                                ? "bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-br-md"
                                : "bg-white border border-zinc-200 text-zinc-800 rounded-bl-md shadow-sm"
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

            {/* Chat Input */}
            <div className="p-4 border-t border-zinc-200 bg-white">
                <div className="flex gap-3">
                    <input
                        className="flex-1 px-4 py-3 bg-zinc-100 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                        placeholder={isMultiFile ? `Ask about ${selectedIds?.size || 0} files...` : "Ask a question..."}
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && onSendMessage()}
                        disabled={isTyping}
                    />
                    <button
                        onClick={onSendMessage}
                        disabled={!chatInput.trim() || isTyping}
                        className="px-4 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl hover:opacity-90 disabled:opacity-50 transition-all"
                    >
                        <Send className="w-5 h-5" />
                    </button>
                </div>
            </div>
        </>
    );
};

export default ChatPane;
