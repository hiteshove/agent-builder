"use client";

import React, { useRef, useEffect } from "react";
import { XCircle, ChevronRight, Folder, Send, Sparkles, Eye, MessageSquare, Bot, User } from "lucide-react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import { KnowledgeBaseFile } from "@/types/api";
import { FileIcon } from "./FileIcon";
import { FilePreview } from "./FilePreview";

interface RightPaneProps {
    selectedFile: KnowledgeBaseFile;
    isChatActive: boolean;
    showFilePreview: boolean;
    chatMessages: { role: 'user' | 'assistant'; content: string }[];
    chatInput: string;
    isTyping: boolean;
    onClose: () => void;
    onSetChatActive: (active: boolean) => void;
    onSetShowPreview: (show: boolean) => void;
    onChatInputChange: (value: string) => void;
    onSendMessage: () => void;
    onNavigateFolder: (folder: KnowledgeBaseFile) => void;
    onSelectFile: (file: KnowledgeBaseFile) => void;
    getFolderCount: (id: string) => number;
    getFolderContents: (id: string) => KnowledgeBaseFile[];
    formatFileSize: (bytes: number) => string;
}

export const RightPane: React.FC<RightPaneProps> = ({
    selectedFile,
    isChatActive,
    showFilePreview,
    chatMessages,
    chatInput,
    isTyping,
    onClose,
    onSetChatActive,
    onSetShowPreview,
    onChatInputChange,
    onSendMessage,
    onNavigateFolder,
    onSelectFile,
    getFolderCount,
    getFolderContents,
    formatFileSize,
}) => {
    const chatEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [chatMessages]);

    return (
        <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="w-1/2 h-full bg-[var(--bg-primary)] border-l border-[var(--border-primary)] flex flex-col shadow-2xl z-20"
        >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border-primary)] bg-[var(--bg-card)]">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[var(--bg-tertiary)] flex items-center justify-center border border-[var(--border-primary)]">
                        <FileIcon type={selectedFile.type === 'folder' ? 'folder' : selectedFile.type} />
                    </div>
                    <div className="min-w-0">
                        <h2 className="text-base font-semibold text-[var(--text-primary)] truncate max-w-[200px]">{selectedFile.name}</h2>
                        <p className="text-xs text-[var(--text-muted)]">
                            {selectedFile.type === 'folder' ? `${getFolderCount(selectedFile.id)} items` : formatFileSize(selectedFile.size || selectedFile.fileSize || 0)} • {selectedFile.uploadedAt}
                        </p>
                    </div>
                </div>
                <button onClick={onClose} className="p-2 hover:bg-[var(--bg-tertiary)] rounded-full transition-colors">
                    <XCircle className="w-5 h-5 text-[var(--text-muted)]" />
                </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-hidden flex flex-col bg-[var(--bg-primary)]">
                {isChatActive ? (
                    <>
                        <div className="flex-1 p-6 space-y-4 overflow-y-auto">
                            {chatMessages.length === 0 && (
                                <div className="flex flex-col items-center justify-center h-full text-center">
                                    <div className="w-16 h-16 rounded-2xl bg-[var(--bg-tertiary)] flex items-center justify-center mb-4 border border-[var(--border-primary)]">
                                        <Sparkles className="w-8 h-8 text-[var(--accent-primary)]" />
                                    </div>
                                    <h3 className="text-lg font-semibold text-[var(--text-primary)] mb-2">Start a conversation</h3>
                                    <p className="text-sm text-[var(--text-muted)] max-w-xs">Ask questions about this {selectedFile.type === 'folder' ? 'folder' : 'document'}</p>
                                </div>
                            )}
                            {chatMessages.map((msg, idx) => (
                                <div key={idx} className={cn("flex gap-3", msg.role === 'user' ? "flex-row-reverse" : "")}>
                                    <div className={cn(
                                        "w-8 h-8 rounded-lg flex-shrink-0 flex items-center justify-center border border-[var(--border-primary)]",
                                        msg.role === 'user' ? "bg-[var(--accent-primary)] text-[var(--text-inverse)]" : "bg-[var(--bg-card)] text-[var(--text-muted)]"
                                    )}>
                                        {msg.role === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                                    </div>
                                    <div className={cn(
                                        "max-w-[80%] px-4 py-3 rounded-2xl text-sm whitespace-pre-wrap",
                                        msg.role === 'user'
                                            ? "bg-[var(--accent-primary)] text-[var(--text-inverse)] rounded-tr-[4px]"
                                            : "bg-[var(--bg-card)] border border-[var(--border-primary)] text-[var(--text-primary)] rounded-tl-[4px]"
                                    )}>
                                        {msg.content}
                                    </div>
                                </div>
                            ))}
                            {isTyping && (
                                <div className="flex gap-3">
                                    <div className="w-8 h-8 rounded-lg bg-[var(--bg-card)] border border-[var(--border-primary)] flex items-center justify-center">
                                        <Bot className="w-4 h-4 text-[var(--text-muted)]" />
                                    </div>
                                    <div className="bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-2xl rounded-tl-[4px] px-4 py-3 flex gap-1.5">
                                        <span className="w-2 h-2 rounded-full bg-[var(--text-muted)] animate-bounce [animation-delay:-0.3s]" />
                                        <span className="w-2 h-2 rounded-full bg-[var(--text-muted)] animate-bounce [animation-delay:-0.15s]" />
                                        <span className="w-2 h-2 rounded-full bg-[var(--text-muted)] animate-bounce" />
                                    </div>
                                </div>
                            )}
                            <div ref={chatEndRef} />
                        </div>
                        <div className="p-4 border-t border-[var(--border-primary)] bg-[var(--bg-card)]">
                            <div className="flex gap-3">
                                <input
                                    className="flex-1 px-4 py-3 bg-[var(--bg-tertiary)] border border-[var(--border-primary)] rounded-xl text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20 focus:border-[var(--accent-primary)] transition-all"
                                    placeholder="Ask a question..."
                                    value={chatInput}
                                    onChange={(e) => onChatInputChange(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && onSendMessage()}
                                    disabled={isTyping}
                                />
                                <button onClick={onSendMessage} disabled={!chatInput.trim() || isTyping} className="px-4 py-3 bg-[var(--accent-primary)] text-[var(--text-inverse)] rounded-xl hover:opacity-90 disabled:opacity-50 transition-all">
                                    <Send className="w-5 h-5" />
                                </button>
                            </div>
                        </div>
                    </>
                ) : showFilePreview ? (
                    <div className="flex-1 overflow-y-auto p-6">
                        <button onClick={() => onSetShowPreview(false)} className="flex items-center gap-2 text-sm text-[var(--accent-primary)] hover:opacity-80 mb-4">
                            <ChevronRight className="w-4 h-4 rotate-180" /> Back to options
                        </button>
                        {selectedFile.type === 'folder' ? (
                            <div className="space-y-4">
                                <h3 className="text-lg font-semibold text-[var(--text-primary)]">Folder Contents</h3>
                                {getFolderContents(selectedFile.id).length === 0 ? (
                                    <div className="text-center py-10 text-[var(--text-muted)]">
                                        <Folder className="w-12 h-12 mx-auto mb-3 opacity-30" />
                                        <p>This folder is empty</p>
                                    </div>
                                ) : (
                                    <div className="space-y-2">
                                        {getFolderContents(selectedFile.id).map(item => (
                                            <div key={item.id} className="flex items-center gap-3 p-3 bg-[var(--bg-card)] rounded-lg border border-[var(--border-primary)] hover:border-[var(--border-secondary)] cursor-pointer transition-colors" onClick={() => {
                                                if (item.type === 'folder') { onNavigateFolder(item); onClose(); }
                                                else { onSelectFile(item); onSetShowPreview(false); }
                                            }}>
                                                <FileIcon type={item.type === 'folder' ? 'folder' : item.type} />
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-sm font-medium text-[var(--text-primary)] truncate">{item.name || "Untitled"}</p>
                                                    <p className="text-xs text-[var(--text-muted)]">{item.type === 'folder' ? `${getFolderCount(item.id)} items` : formatFileSize(item.size || 0)}</p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div className="space-y-4">
                                <FilePreview file={selectedFile} formatFileSize={formatFileSize} />
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="flex-1 flex items-center justify-center p-8">
                        <div className="text-center max-w-sm">
                            <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-[var(--bg-tertiary)] flex items-center justify-center border border-[var(--border-primary)]">
                                <Sparkles className="w-10 h-10 text-[var(--accent-primary)]" />
                            </div>
                            <h3 className="text-xl font-semibold text-[var(--text-primary)] mb-2">What would you like to do?</h3>
                            <p className="text-[var(--text-muted)] mb-8">Chat with AI about this {selectedFile.type === 'folder' ? 'folder' : 'document'} or view its details.</p>
                            <div className="flex flex-col gap-3">
                                <button onClick={() => onSetChatActive(true)} className="w-full px-6 py-4 bg-[var(--accent-primary)] text-[var(--text-inverse)] rounded-xl font-semibold hover:opacity-90 shadow-lg transition-all flex items-center justify-center gap-3">
                                    <MessageSquare className="w-5 h-5" /> Start Chat Session
                                </button>
                                <button onClick={() => onSetShowPreview(true)} className="w-full px-6 py-4 bg-[var(--bg-card)] border-2 border-[var(--border-primary)] text-[var(--text-primary)] rounded-xl font-semibold hover:bg-[var(--bg-tertiary)] transition-all flex items-center justify-center gap-3">
                                    <Eye className="w-5 h-5" /> {selectedFile.type === 'folder' ? 'View Contents' : 'View Details'}
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </motion.div>
    );
};

export default RightPane;
