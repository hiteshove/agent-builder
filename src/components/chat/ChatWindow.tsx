import { useEffect, useMemo, useRef } from 'react';
import Image from 'next/image';
import type { ChatMessage } from './types';
import { ChatComposer } from './ChatComposer';

interface ParticipantInfo {
    name: string;
    avatarSrc?: string;
    subtitle?: string;
    status?: string;
}

interface ChatWindowProps {
    agent: ParticipantInfo;
    user: ParticipantInfo;
    messages: ChatMessage[];
    isAgentTyping: boolean;
    inputValue: string;
    onInputChange: (value: string) => void;
    onSendMessage: (message: string) => void;
    onToggleInternet: () => void;
    isInternetSearchEnabled: boolean;
    onMicToggle: () => void;
    isRecording: boolean;
    onPickAttachments: (files: File[]) => void;
    attachments: File[];
    onBack: () => void;
    formatTimestamp: (timestamp: number) => string;
}

const buildInitials = (name?: string) => {
    if (!name) return 'AA';
    const [first = '', second = ''] = name.trim().split(' ');
    return `${first.charAt(0)}${second.charAt(0)}`.toUpperCase();
};

export function ChatWindow({
    agent,
    user,
    messages,
    isAgentTyping,
    inputValue,
    onInputChange,
    onSendMessage,
    onToggleInternet,
    isInternetSearchEnabled,
    onMicToggle,
    isRecording,
    onPickAttachments,
    attachments,
    onBack,
    formatTimestamp,
}: ChatWindowProps) {
    const messageContainerRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        const container = messageContainerRef.current;
        if (!container) return;

        container.scrollTo({
            top: container.scrollHeight,
            behavior: 'smooth',
        });
    }, [messages, isAgentTyping]);

    const agentInitials = useMemo(() => buildInitials(agent.name), [agent.name]);
    const userInitials = useMemo(() => buildInitials(user.name), [user.name]);

    return (
        <div className="w-full h-full flex flex-col rounded-3xl bg-[var(--bg-card)]/80 backdrop-blur border border-[var(--border-primary)] shadow-sm">
            <header className="flex items-center justify-between px-6 py-4 border-b border-[var(--border-primary)]">
                <button
                    type="button"
                    onClick={onBack}
                    className="inline-flex items-center gap-2 text-sm font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] transition"
                >
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--bg-tertiary)]">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path
                                d="M15 18L9 12L15 6"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            />
                        </svg>
                    </span>
                    Back
                </button>

                <div className="flex flex-col items-center text-center">
                    {agent.avatarSrc ? (
                        <Image
                            src={agent.avatarSrc}
                            alt={agent.name}
                            width={48}
                            height={48}
                            className="h-12 w-12 rounded-lg object-cover"
                        />
                    ) : (
                        <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-[var(--accent-secondary)]/10 text-[var(--accent-secondary)] text-lg font-semibold">
                            {agentInitials}
                        </span>
                    )}
                    <span className="mt-2 text-sm font-medium text-[var(--text-primary)]">{agent.name}</span>
                    {agent.subtitle && <span className="text-xs text-[var(--text-muted)]">{agent.subtitle}</span>}
                    {agent.status && (
                        <span className="mt-1 inline-flex items-center gap-1 text-xs text-[var(--color-success)]">
                            <span className="h-2 w-2 rounded-full bg-[var(--color-success)]" />
                            {agent.status}
                        </span>
                    )}
                </div>

                <div/>
            </header>

            <div
                ref={messageContainerRef}
                className="flex-1 overflow-y-auto px-6 py-6 space-y-5 custom-scroll"
            >
                {messages.map((message, idx) => {
                    const isAgent = message.sender === 'agent';

                    return (
                        <div key={idx} className={`flex flex-col ${isAgent ? 'items-start' : 'items-end'} gap-2`}>
                            <div className={`inline-flex ${isAgent ? 'justify-start' : 'justify-end'} items-start gap-2`}>
                                {isAgent && (
                                    <span className="relative flex h-10 w-10 items-center justify-center rounded-full bg-[var(--accent-secondary)]/10 text-[var(--accent-secondary)] text-lg font-medium">
                                        {'AA'}
                                    </span>
                                )}
                                <div
                                    className={`flex max-w-[80%] flex-col gap-1 rounded-2xl border border-[var(--border-primary)] px-4 py-3 text-sm leading-tight ${isAgent ? 'bg-[var(--bg-card)] text-[var(--text-primary)]' : 'bg-[var(--accent-secondary)]/10 text-[var(--text-primary)]'
                                        }`}
                                >
                                    <span className="whitespace-pre-line">{message.text}</span>
                                    <span className="self-end text-xs font-medium text-[var(--text-muted)]">
                                        {formatTimestamp(message.timestamp)}
                                    </span>
                                </div>
                                {!isAgent && (
                                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--accent-secondary)]/20 text-[var(--accent-secondary)] text-sm font-semibold">
                                        {userInitials || 'You'}
                                    </span>
                                )}
                            </div>
                        </div>
                    );
                })}

                {isAgentTyping && (
                    <div className="inline-flex items-start gap-2">
                        <span className="relative flex h-10 w-10 items-center justify-center rounded-full bg-[var(--accent-secondary)]/10 text-[var(--accent-secondary)] text-lg font-medium">
                            {agentInitials || 'AA'}
                            <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-[var(--color-success)] outline outline-1 outline-[var(--bg-card)]" />
                        </span>
                        <div className="flex items-center gap-2 rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-card)] px-4 py-3">
                            <span className="flex gap-1">
                                <span className="h-2 w-2 animate-bounce rounded-full bg-[var(--text-muted)]" style={{ animationDelay: '0ms' }} />
                                <span className="h-2 w-2 animate-bounce rounded-full bg-[var(--text-muted)]" style={{ animationDelay: '150ms' }} />
                                <span className="h-2 w-2 animate-bounce rounded-full bg-[var(--text-muted)]" style={{ animationDelay: '300ms' }} />
                            </span>
                        </div>
                    </div>
                )}
            </div>

            <footer className="px-6 pb-6 pt-4 border-t border-[var(--border-primary)] bg-[var(--bg-card)]">
                <ChatComposer
                    inputValue={inputValue}
                    onInputChange={onInputChange}
                    onSendMessage={onSendMessage}
                    attachments={attachments}
                    onPickAttachments={onPickAttachments}
                    onToggleInternet={onToggleInternet}
                    isInternetSearchEnabled={isInternetSearchEnabled}
                    onMicToggle={onMicToggle}
                    isRecording={isRecording}
                />
            </footer>
        </div>
    );
}

export default ChatWindow;
