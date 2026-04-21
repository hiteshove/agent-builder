import React, { useState, useRef, useEffect } from 'react';
import { Agent } from '@/types/api';
import type { KnowledgeBaseFile } from '@/types/api';
import {
    Copy,
    Check,
    Code,
    ExternalLink,
    Globe,
    Link2,
    Send,
    BookOpen,
    Search,
    Sparkles,
    X,
    Bot,
    Calendar,
    FileText,
    File,
    Clock,
    Database,
    Eye,
    Loader2,
} from 'lucide-react';
import { toast } from 'sonner';
import { ChatInterface } from '../chat/ChatInterface';
import { chatService } from '@/lib/chat-service';
import { api } from '@/lib/api-client';
import { useSelector } from 'react-redux';
import type { RootState } from '@/store';
import type { ChatProduct, ChatSource, ChatSuggestion } from '@/types/api';
import {
    findBestFaqMatch,
    getMockWebsiteConfig,
    type TopSellerProduct,
} from '@/lib/mock-data/iframe-site-data';

interface IframeAgentViewProps {
    agent: Agent;
    mode?: 'dashboard' | 'embed';
}

// ---------------------------------------------------------------------------
// Chat message type
// ---------------------------------------------------------------------------
interface ChatMessage {
    id: string;
    role: 'user' | 'bot';
    content: string;
    timestamp: Date;
    products?: TopSellerProduct[];
    sources?: ChatSource[];
    categoryUrl?: string;
    categoryLabel?: string;
}

function mapChatProduct(product: ChatProduct): TopSellerProduct {
    return {
        name: product.name,
        price: product.price,
        url: product.url,
        imageUrl: product.imageUrl,
        brand: product.brand || '',
        partNumber: product.partNumber || '',
        condition: product.condition || '',
        warranty: product.warranty || '',
    };
}

// ==========================================================================
// COMPONENT
// ==========================================================================

export const IframeAgentView: React.FC<IframeAgentViewProps> = ({ agent, mode = 'dashboard' }) => {
    const isEmbedMode = mode === 'embed';
    const isMock = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('mock') === 'true';

    // Select the correct website config based on the agent's crawled URL (mock mode only)
    const mockConfig = getMockWebsiteConfig(
        agent.typeConfig?.websiteUrl || agent.typeConfig?.iframeUrl || agent.typeConfig?.sourcesDetail
    );

    // Always prioritize real agent data; fall back to mock config only in mock mode
    const displayInfo = {
        name: agent.name,
        description: agent.description || (isMock ? mockConfig.websiteInfo.description : ''),
        url: agent.typeConfig?.websiteUrl || agent.typeConfig?.sourcesDetail || (isMock ? mockConfig.websiteInfo.url : ''),
        title: agent.typeConfig?.title || agent.name,
        tags: agent.typeConfig?.tags || (isMock ? mockConfig.websiteInfo.features.map(f => f.label) : []),
        iframeUrl: agent.typeConfig?.iframeUrl || agent.typeConfig?.websiteUrl || (isMock ? mockConfig.websiteInfo.url : ''),
    };

    const publicAgentId = agent.typeConfig?.shareId || agent.id;

    const currentWorkspace = useSelector((state: RootState) => state.workspace.currentWorkspace);

    const [copied, setCopied] = useState(false);
    const [linkCopied, setLinkCopied] = useState(false);
    const [showChat, setShowChat] = useState(isEmbedMode);
    const [showFullPreview, setShowFullPreview] = useState(false);
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [inputValue, setInputValue] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const chatEndRef = useRef<HTMLDivElement>(null);

    // KB file resolution: map UUIDs → real KnowledgeBaseFile objects
    const [resolvedKbFiles, setResolvedKbFiles] = useState<KnowledgeBaseFile[]>([]);
    const [kbFilesLoading, setKbFilesLoading] = useState(false);
    const [previewFile, setPreviewFile] = useState<KnowledgeBaseFile | null>(null);
    const [previewBlobUrl, setPreviewBlobUrl] = useState<string | null>(null);
    const [previewTextContent, setPreviewTextContent] = useState<string | null>(null);
    const [previewLoading, setPreviewLoading] = useState(false);

    // AI Service chat session management
    const [chatSessionId, setChatSessionId] = useState<string | null>(null);
    const [chatSuggestions, setChatSuggestions] = useState<ChatSuggestion[]>([]);
    const [isSessionInitializing, setIsSessionInitializing] = useState(false);
    const sessionInitAttempts = useRef(0);
    const hasUserMessages = messages.some((message) => message.role === 'user');

    const embedUrl =
        typeof window !== 'undefined'
            ? `${window.location.origin}/embed/${publicAgentId}`
            : `/embed/${publicAgentId}`;
    const embedCode = `<iframe
  src="${embedUrl}"
  width="100%"
  height="600px"
  frameborder="0"
></iframe>`;

    // Auto-scroll to bottom when messages change
    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, isTyping]);

    // Initialize chat session up to 2 attempts when chat panel opens
    useEffect(() => {
        if ((!showChat && !isEmbedMode) || chatSessionId || sessionInitAttempts.current >= 2) return;

        const initSession = async () => {
            sessionInitAttempts.current += 1;
            setIsSessionInitializing(true);
            try {
                // If we already have a session ID locally for this agent, we can try to restore its history.
                // However, the getOrCreateSession fetches a new session or returns local stored basic info.
                // It's better to get the history specifically to hydrate the UI.
                const storedSessionId = JSON.parse(sessionStorage.getItem(`chat_session_data_${agent.id}`) || '{}').sessionId;
                
                if (storedSessionId) {
                    const history = await chatService.getSessionHistory(storedSessionId);
                    setChatSessionId(history.sessionId);
                    if (history.suggestions && history.suggestions.length > 0) {
                        setChatSuggestions(history.suggestions);
                    }
                    if (history.history && history.history.length > 0) {
                        const mappedHistory: ChatMessage[] = history.history.map((msg, i) => ({
                            id: msg.messageId || `hist-${i}`,
                            role: msg.role === 'user' ? 'user' : 'bot',
                            content: msg.response || '',
                            timestamp: new Date(msg.timestamp || Date.now()),
                            products: msg.products?.map(mapChatProduct),
                            sources: msg.sources,
                            categoryLabel: msg.categoryLabel,
                            categoryUrl: msg.categoryUrl
                        }));
                        setMessages(mappedHistory);
                    } else {
                        // Use welcome message and suggestions from history response
                        setMessages([
                            {
                                id: `welcome-${history.sessionId}`,
                                role: 'bot',
                                content: history.welcomeMessage || 'Hello! How can I help you today?',
                                timestamp: new Date(history.createdAt || Date.now()),
                            },
                        ]);
                    }
                } else {
                    const response = await chatService.getOrCreateSession(agent.id);
                    setChatSessionId(response.sessionId);

                    // Load suggestions (non-critical)
                    if (response.suggestions && response.suggestions.length > 0) {
                        setChatSuggestions(response.suggestions);
                    }
                    setMessages([
                        {
                            id: `welcome-${response.sessionId}`,
                            role: 'bot',
                            content: response.welcomeMessage || 'Hello! I am your AI assistant. How can I help you today?',
                            timestamp: new Date(response.createdAt || Date.now()),
                        },
                    ]);
                }
            } catch (err) {
                console.warn(`AI chat session init failed (Attempt ${sessionInitAttempts.current}/2):`, err);
                if (sessionInitAttempts.current >= 2) {
                    console.warn('Max chat session init attempts reached, using FAQ fallback permanently.');
                } else {
                    // Retry once more after a small delay
                    setTimeout(initSession, 1500);
                }
            } finally {
                setIsSessionInitializing(false);
            }
        };

        if (sessionInitAttempts.current === 0) {
            initSession();
        }
    }, [showChat, agent.id, chatSessionId, isEmbedMode]);

    const handleCopyCode = () => {
        navigator.clipboard.writeText(embedCode);
        setCopied(true);
        toast.success('Embed code copied!');
        setTimeout(() => setCopied(false), 2000);
    };

    const handleCopyLink = () => {
        navigator.clipboard.writeText(embedUrl);
        setLinkCopied(true);
        toast.success('iFrame link copied!');
        setTimeout(() => setLinkCopied(false), 2000);
    };

    // Detect if the user is asking about top/best sellers
    const isTopSellerQuery = (query: string): boolean => {
        const lower = query.toLowerCase();
        const sellerKeywords = ['top', 'best', 'popular', 'seller', 'selling', 'rated', 'recommended'];
        return sellerKeywords.some((kw) => lower.includes(kw));
    };

    const handleSendMessage = async (text: string) => {
        const trimmed = text.trim();
        if (!trimmed) return;

        // Add user message
        const userMsg: ChatMessage = {
            id: `user-${Date.now()}`,
            role: 'user',
            content: trimmed,
            timestamp: new Date(),
        };
        setMessages((prev) => [...prev, userMsg]);
        setInputValue('');
        setIsTyping(true);

        // Mock mode: use FAQ matching
        if (isMock) {
            setTimeout(() => {
                const match = findBestFaqMatch(trimmed, mockConfig.faqDatabase);
                const wantsTopSellers = isTopSellerQuery(trimmed);
                let products: TopSellerProduct[] | undefined;

                if (match?.topSellerCategory) {
                    products = mockConfig.topSellersDb[match.topSellerCategory];
                }

                const categoryLabel = match?.topSellerCategory
                    ? match.topSellerCategory === 'ac'
                        ? 'A/C Compressor'
                        : match.topSellerCategory === 'driveline'
                            ? 'Drive Axle'
                            : match.topSellerCategory.charAt(0).toUpperCase() + match.topSellerCategory.slice(1)
                    : '';

                const catInfo = match?.topSellerCategory ? mockConfig.categoryUrls[match.topSellerCategory] : undefined;

                let botContent: string;
                if (wantsTopSellers && products) {
                    botContent = `Here are the **top 3 best-selling ${categoryLabel}** products on ${displayInfo.name}:`;
                } else if (match) {
                    botContent = products
                        ? `${match.answer}\n\nHere are some popular **${categoryLabel}** products:`
                        : match.answer;
                } else {
                    botContent = mockConfig.fallbackResponse;
                }

                const botMsg: ChatMessage = {
                    id: `bot-${Date.now()}`,
                    role: 'bot',
                    content: botContent,
                    timestamp: new Date(),
                    products,
                    categoryUrl: products ? catInfo?.url : undefined,
                    categoryLabel: products ? catInfo?.label : undefined,
                };
                setMessages((prev) => [...prev, botMsg]);
                setIsTyping(false);
            }, 600 + Math.random() * 400);
            return;
        }

        // Real mode: use AI service only
        let activeSessionId = chatSessionId;
        if (!isMock && !activeSessionId) {
            try {
                setIsSessionInitializing(true);
                const session = await chatService.getOrCreateSession(agent.id);
                activeSessionId = session.sessionId;
                setChatSessionId(session.sessionId);
                if (session.suggestions && session.suggestions.length > 0) {
                    setChatSuggestions(session.suggestions);
                }
            } catch (err) {
                console.error('AI chat session bootstrap failed:', err);
            } finally {
                setIsSessionInitializing(false);
            }
        }

        if (activeSessionId) {
            try {
                const chatRes = await chatService.sendMessage(activeSessionId, trimmed);
                const botMsg: ChatMessage = {
                    id: `bot-${Date.now()}`,
                    role: 'bot',
                    content: chatRes.response,
                    timestamp: new Date(),
                    products: chatRes.products?.map(mapChatProduct),
                    sources: chatRes.sources,
                    categoryLabel: chatRes.categoryLabel,
                    categoryUrl: chatRes.categoryUrl,
                };
                setMessages((prev) => [...prev, botMsg]);
                setIsTyping(false);

                if (chatRes.suggestions && chatRes.suggestions.length > 0) {
                    setChatSuggestions(chatRes.suggestions);
                }
                return;
            } catch (err) {
                console.error('AI chat message failed:', err);
                toast.error('Failed to get a response. Please try again.');
                setMessages((prev) => [
                    ...prev,
                    {
                        id: `bot-error-${Date.now()}`,
                        role: 'bot',
                        content: 'Sorry, I encountered an error while processing your request. Please try again.',
                        timestamp: new Date(),
                    },
                ]);
                setIsTyping(false);
                return;
            }
        }

        // No session available yet after bootstrap attempt
        toast.error('Unable to initialize chat session. Please try again.');
        setIsTyping(false);
    };

    // ---------------------------------------------------------------------------
    // Time-ago helper
    // ---------------------------------------------------------------------------
    function timeAgo(dateStr?: string): string {
        if (!dateStr) return '';
        const date = new Date(dateStr);
        if (isNaN(date.getTime())) return '';
        const now = new Date();
        const diffMs = now.getTime() - date.getTime();
        const diffSec = Math.floor(diffMs / 1000);
        const diffMin = Math.floor(diffSec / 60);
        const diffHr = Math.floor(diffMin / 60);
        const diffDay = Math.floor(diffHr / 24);
        const diffMonth = Math.floor(diffDay / 30);
        if (diffMonth >= 1) {
            return date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
        }
        if (diffDay >= 1) return diffDay === 1 ? 'yesterday' : `${diffDay} days ago`;
        if (diffHr >= 1) return diffHr === 1 ? '1 hour ago' : `${diffHr} hours ago`;
        if (diffMin >= 1) return diffMin === 1 ? '1 min ago' : `${diffMin} mins ago`;
        return 'just now';
    }

    // KB source resolution
    const sourcesType = (agent.typeConfig?.sourcesType || agent.workflowConfig?.knowledgeBase?.dataSource || '').toLowerCase();
    const isLocalSource = sourcesType === 'local' || sourcesType === 'file upload' || sourcesType === 'file_upload';
    const kbFileIds: string[] = agent.workflowConfig?.knowledgeBase?.files ?? [];
    const sourcesDetail = agent.typeConfig?.sourcesDetail || agent.workflowConfig?.knowledgeBase?.sourceUrl || '';

    // Fetch real file metadata for KB file IDs
    useEffect(() => {
        if (isEmbedMode || isMock || kbFileIds.length === 0) return;
        const workspaceId = agent.workspaceId || currentWorkspace?.id;
        if (!workspaceId) return;
        let cancelled = false;
        setKbFilesLoading(true);
        api.getKnowledgeBaseFiles(workspaceId)
            .then((res) => {
                if (cancelled) return;
                const all = res.data ?? [];
                // Filter to only files that are referenced by this agent
                const matched = all.filter((f) => kbFileIds.includes(f.id));
                setResolvedKbFiles(matched.length > 0 ? matched : []);
            })
            .catch(() => { /* silently ignore */ })
            .finally(() => { if (!cancelled) setKbFilesLoading(false); });
        return () => { cancelled = true; };
    }, [agent.id, agent.workspaceId, currentWorkspace?.id, kbFileIds.join(','), isMock, isEmbedMode]);

    // Open file preview — handles text/CSV/image/PDF
    const handlePreviewFile = async (file: KnowledgeBaseFile) => {
        setPreviewFile(file);
        setPreviewBlobUrl(null);
        setPreviewTextContent(null);
        setPreviewLoading(true);

        const ext = (file.name || file.filename || '').split('.').pop()?.toLowerCase() ?? '';
        const mime = file.mimeType?.toLowerCase() ?? '';
        const isText = mime.startsWith('text/') || ['txt', 'md', 'csv', 'json', 'xml', 'html', 'js', 'ts', 'py'].includes(ext);

        try {
            const token = (await import('@/lib/cookie-utils')).getAuthToken();
            const base = process.env.NEXT_PUBLIC_API_BASE_URL || '/api';
            const res = await fetch(`${base}/knowledge-base/download/${file.id}`, {
                headers: { Authorization: `Bearer ${token || ''}` },
            });

            if (!res.ok) throw new Error(`HTTP ${res.status}`);

            const blob = await res.blob();
            if (isText) {
                const text = await blob.text();
                setPreviewTextContent(text);
            } else {
                setPreviewBlobUrl(window.URL.createObjectURL(blob));
            }
        } catch {
            // leave both null → "Preview unavailable" state
        } finally {
            setPreviewLoading(false);
        }
    };

    const closePreview = () => {
        if (previewBlobUrl) window.URL.revokeObjectURL(previewBlobUrl);
        setPreviewFile(null);
        setPreviewBlobUrl(null);
        setPreviewTextContent(null);
    };

    // File icon by extension
    function getFileIcon(filename: string) {
        const ext = filename.split('.').pop()?.toLowerCase() ?? '';
        if (['pdf', 'doc', 'docx', 'txt', 'md', 'csv', 'xlsx', 'xls'].includes(ext)) {
            return <FileText className="w-3.5 h-3.5 flex-shrink-0" />;
        }
        return <File className="w-3.5 h-3.5 flex-shrink-0" />;
    }

    // Previewable types
    function isPreviewable(file: KnowledgeBaseFile): boolean {
        const ext = (file.name || file.filename || '').split('.').pop()?.toLowerCase() ?? '';
        const mime = file.mimeType?.toLowerCase() ?? '';
        return (
            mime.startsWith('image/') ||
            mime === 'application/pdf' ||
            mime.startsWith('text/') ||
            ['pdf', 'png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'txt', 'md', 'csv'].includes(ext)
        );
    }

    // Render markdown-like bold text
    const renderBotText = (text: string) => {
        const parts = text.split(/(\*\*[^*]+\*\*)/g);
        return parts.map((part, i) => {
            if (part.startsWith('**') && part.endsWith('**')) {
                return (
                    <strong key={i} className="text-[var(--text-primary)] font-semibold">
                        {part.slice(2, -2)}
                    </strong>
                );
            }
            // Handle newlines
            return part.split('\n').map((line, j) => (
                <React.Fragment key={`${i}-${j}`}>
                    {j > 0 && <br />}
                    {line}
                </React.Fragment>
            ));
        });
    };

    return (
        <div className="flex h-full bg-[var(--bg-secondary)] overflow-hidden">
            {/* Left Panel: Website Preview + Embed Code */}
            {!isEmbedMode && (
                <div
                    className="flex-1 flex flex-col overflow-y-auto"
                    style={{ scrollbarWidth: 'thin' }}
                >
                {/* Hero / Website Preview Section */}
                <div className="flex-1 flex flex-col items-center justify-center p-8 min-h-0">
                    <div className="max-w-2xl w-full">
                        {/* Website Card */}
                        <div className="bg-[var(--bg-card)] rounded-[24px] border border-[var(--border-primary)] overflow-hidden shadow-xl">
                            {/* ── Card Header ── */}
                            <div className="px-8 pt-7 pb-5">

                                {/* Row 1: source icon + type pill + date (top-right) */}
                                <div className="flex items-start justify-between gap-4 mb-5">
                                    <div className="flex items-center gap-3">
                                        {/* Source icon bubble */}
                                        <div className="w-10 h-10 rounded-xl bg-[var(--accent-secondary)]/10 flex items-center justify-center border border-[var(--accent-secondary)]/20 flex-shrink-0">
                                            {isLocalSource ? (
                                                <Database className="w-5 h-5 text-[var(--accent-secondary)]" />
                                            ) : (
                                                <Globe className="w-5 h-5 text-[var(--accent-secondary)]" />
                                            )}
                                        </div>

                                        {/* Source label */}
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                {/* Source type badge */}
                                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--bg-tertiary)] border border-[var(--border-primary)] text-[10px] font-bold uppercase tracking-widest text-[var(--text-muted)]">
                                                    {isLocalSource ? (
                                                        <BookOpen className="w-3 h-3" />
                                                    ) : (
                                                        <Globe className="w-3 h-3" />
                                                    )}
                                                    {sourcesType
                                                        ? String(sourcesType).replace(/[_-]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
                                                        : isLocalSource ? 'File Upload' : 'Web'}
                                                </span>
                                                {/* Knowledge mode badge */}
                                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--accent-secondary)]/10 border border-[var(--accent-secondary)]/20 text-[10px] font-bold uppercase tracking-widest text-[var(--accent-secondary)]">
                                                    <Sparkles className="w-3 h-3" />
                                                    {(agent.workflowConfig?.logic?.decisionTree?.toLowerCase() ?? '').includes('page index') ? 'Page Index' : 'RAG'}
                                                </span>
                                            </div>

                                            {/* Web URL (if not local) */}
                                            {!isLocalSource && displayInfo.url && (
                                                <a
                                                    href={displayInfo.url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="mt-1.5 flex items-center gap-1 text-xs text-[var(--text-muted)] hover:text-[var(--accent-secondary)] transition-colors max-w-xs"
                                                >
                                                    <span className="truncate">{displayInfo.url}</span>
                                                    <ExternalLink className="w-3 h-3 flex-shrink-0" />
                                                </a>
                                            )}
                                        </div>
                                    </div>

                                    {/* ── Creation / update date (top-right) ── */}
                                    {(agent.createdAt || agent.updatedAt) && (
                                        <div className="flex-shrink-0 flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[var(--bg-tertiary)] border border-[var(--border-primary)] text-[var(--text-muted)]" title={agent.updatedAt ? `Updated: ${new Date(agent.updatedAt).toLocaleString()}` : `Created: ${new Date(agent.createdAt!).toLocaleString()}`}>
                                            <Clock className="w-3 h-3 flex-shrink-0" />
                                            <span className="text-[11px] font-semibold whitespace-nowrap">
                                                {timeAgo(agent.updatedAt || agent.createdAt)}
                                            </span>
                                        </div>
                                    )}
                                </div>

                                {/* Row 2: Agent title */}
                                <h1
                                    className="text-[28px] font-bold text-[var(--text-primary)] mb-3 tracking-tight leading-tight"
                                    style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
                                >
                                    {displayInfo.title}
                                </h1>

                                {/* Description */}
                                {displayInfo.description && (
                                    <p className="text-[var(--text-secondary)] text-sm leading-relaxed mb-5">
                                        {displayInfo.description}
                                    </p>
                                )}

                                {/* ── KB Source files ── */}
                                {(kbFileIds.length > 0 || (isLocalSource && sourcesDetail)) && (
                                    <div className="mb-5 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-secondary)] overflow-hidden">
                                        <div className="px-4 py-2.5 border-b border-[var(--border-primary)] flex items-center gap-2">
                                            <BookOpen className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                                            <span className="text-[10px] font-bold uppercase tracking-widest text-[var(--text-muted)]">
                                                Knowledge Base
                                            </span>
                                            <span className="ml-auto text-[10px] font-semibold text-[var(--text-muted)] bg-[var(--bg-tertiary)] px-2 py-0.5 rounded-full">
                                                {kbFilesLoading ? '…' : resolvedKbFiles.length > 0
                                                    ? `${resolvedKbFiles.length} file${resolvedKbFiles.length > 1 ? 's' : ''}`
                                                    : kbFileIds.length > 0
                                                        ? `${kbFileIds.length} file${kbFileIds.length > 1 ? 's' : ''}`
                                                        : '1 file'}
                                            </span>
                                        </div>
                                        <div className="p-2 flex flex-col gap-1">
                                            {kbFilesLoading ? (
                                                // Loading skeletons
                                                Array.from({ length: Math.min(kbFileIds.length, 3) }).map((_, i) => (
                                                    <div key={i} className="flex items-center gap-2.5 px-3 py-2 rounded-lg animate-pulse">
                                                        <div className="w-7 h-7 rounded-lg bg-[var(--bg-tertiary)] flex-shrink-0" />
                                                        <div className="flex-1 h-3.5 bg-[var(--bg-tertiary)] rounded" />
                                                        <div className="w-12 h-5 bg-[var(--bg-tertiary)] rounded-full" />
                                                    </div>
                                                ))
                                            ) : resolvedKbFiles.length > 0 ? (
                                                // Resolved real files with name + preview
                                                resolvedKbFiles.map((file) => {
                                                    const displayName = file.name || file.filename || file.id;
                                                    const ext = displayName.split('.').pop()?.toLowerCase() ?? '';
                                                    const canPreview = isPreviewable(file);
                                                    return (
                                                        <div key={file.id} className="flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-[var(--bg-tertiary)] transition-colors group">
                                                            <div className="w-7 h-7 rounded-lg bg-[var(--accent-secondary)]/10 border border-[var(--accent-secondary)]/20 flex items-center justify-center flex-shrink-0 text-[var(--accent-secondary)]">
                                                                {getFileIcon(displayName)}
                                                            </div>
                                                            <span className="text-xs font-medium text-[var(--text-secondary)] truncate group-hover:text-[var(--text-primary)] transition-colors flex-1 min-w-0">
                                                                {displayName}
                                                            </span>
                                                            {ext && (
                                                                <span className="flex-shrink-0 text-[9px] font-bold uppercase tracking-wider text-[var(--text-muted)] bg-[var(--bg-card)] px-1.5 py-0.5 rounded border border-[var(--border-primary)]">
                                                                    {ext}
                                                                </span>
                                                            )}
                                                            {canPreview && (
                                                                <button
                                                                    onClick={() => handlePreviewFile(file)}
                                                                    className="flex-shrink-0 flex items-center gap-1 px-2 py-1 rounded-lg bg-[var(--accent-secondary)]/10 border border-[var(--accent-secondary)]/20 text-[var(--accent-secondary)] text-[10px] font-semibold opacity-0 group-hover:opacity-100 transition-opacity hover:bg-[var(--accent-secondary)]/20"
                                                                >
                                                                    <Eye className="w-3 h-3" />
                                                                    Preview
                                                                </button>
                                                            )}
                                                        </div>
                                                    );
                                                })
                                            ) : kbFileIds.length > 0 ? (
                                                // Fallback: raw UUIDs couldn't be resolved
                                                kbFileIds.map((id, i) => (
                                                    <div key={i} className="flex items-center gap-2.5 px-3 py-2 rounded-lg">
                                                        <div className="w-7 h-7 rounded-lg bg-[var(--bg-tertiary)] flex items-center justify-center flex-shrink-0 text-[var(--text-muted)]">
                                                            <File className="w-3.5 h-3.5" />
                                                        </div>
                                                        <span className="text-xs font-mono text-[var(--text-muted)] truncate">{id}</span>
                                                    </div>
                                                ))
                                            ) : sourcesDetail ? (
                                                <div className="flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-[var(--bg-tertiary)] transition-colors group">
                                                    <div className="w-7 h-7 rounded-lg bg-[var(--accent-secondary)]/10 border border-[var(--accent-secondary)]/20 flex items-center justify-center flex-shrink-0 text-[var(--accent-secondary)]">
                                                        {getFileIcon(sourcesDetail)}
                                                    </div>
                                                    <span className="text-xs font-medium text-[var(--text-secondary)] truncate group-hover:text-[var(--text-primary)] transition-colors">
                                                        {sourcesDetail.includes('/') || sourcesDetail.includes('http')
                                                            ? sourcesDetail.split('/').pop() || sourcesDetail
                                                            : sourcesDetail}
                                                    </span>
                                                </div>
                                            ) : null}
                                        </div>
                                    </div>
                                )}

                                {/* Tags / Badges — real data only */}
                                {displayInfo.tags.length > 0 && (
                                    <div className="flex flex-wrap gap-2">
                                        {displayInfo.tags.map((tag) => (
                                            <div
                                                key={tag}
                                                className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[var(--bg-tertiary)] border border-[var(--border-primary)]"
                                            >
                                                {isMock ? (
                                                    <Sparkles className="w-3.5 h-3.5 text-[var(--accent-secondary)]" />
                                                ) : (
                                                    <div className="w-1.5 h-1.5 rounded-full bg-[var(--accent-secondary)]" />
                                                )}
                                                <span className="text-xs font-medium text-[var(--text-secondary)]">
                                                    {tag}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Chat Prompt Bar */}
                            <div className="px-8 pb-6">
                                <button
                                    onClick={() => setShowChat(true)}
                                    className="w-full flex items-center gap-3 p-4 rounded-2xl bg-[var(--bg-input)] border border-[var(--border-primary)] hover:border-[var(--border-focus)] transition-all group cursor-pointer"
                                >
                                    <Search className="w-4 h-4 text-[var(--text-muted)] group-hover:text-[var(--text-secondary)] transition-colors" />
                                    <span className="text-sm text-[var(--text-muted)] group-hover:text-[var(--text-secondary)] transition-colors">
                                        Ask about {displayInfo.name}...
                                    </span>
                                    <div className="ml-auto flex items-center gap-1 px-2 py-1 rounded-lg bg-[var(--bg-tertiary)] border border-[var(--border-primary)]">
                                        <Sparkles className="w-3 h-3 text-[var(--accent-secondary)]" />
                                        <span className="text-[10px] font-semibold text-[var(--text-muted)]">
                                            AI
                                        </span>
                                    </div>
                                </button>
                            </div>

                            {/* Embed Code Section */}
                            <div className="border-t border-[var(--border-primary)]">
                                <div className="px-8 py-5 flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="w-8 h-8 rounded-lg bg-[var(--accent-secondary)]/10 flex items-center justify-center">
                                            <Code className="w-4 h-4 text-[var(--accent-secondary)]" />
                                        </div>
                                        <div>
                                            <h3 className="text-sm font-bold text-[var(--text-primary)]">
                                                Embed {agent.name}
                                            </h3>
                                            <p className="text-xs text-[var(--text-muted)]">
                                                Add the chatbot to your website
                                            </p>
                                        </div>
                                    </div>
                                    <button
                                        onClick={handleCopyLink}
                                        className="flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[var(--bg-tertiary)] hover:bg-[var(--bg-card-hover)] border border-[var(--border-primary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all active:scale-95"
                                    >
                                        {linkCopied ? (
                                            <Check className="w-3.5 h-3.5 text-[var(--color-success)]" />
                                        ) : (
                                            <Link2 className="w-3.5 h-3.5" />
                                        )}
                                        {linkCopied ? 'Link Copied!' : 'Copy iFrame Link'}
                                    </button>
                                </div>

                                <div className="px-8 pb-6">
                                    <div className="relative group rounded-2xl overflow-hidden bg-[var(--bg-code-block)] border border-[var(--border-primary)]">
                                        <pre className="text-[var(--text-code)] font-mono text-sm overflow-x-auto p-5 leading-relaxed">
                                            <code>{embedCode}</code>
                                        </pre>
                                        <button
                                            onClick={handleCopyCode}
                                            className="absolute top-3 right-3 p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white/70 hover:text-white transition-all active:scale-95"
                                            title="Copy embed code"
                                        >
                                            {copied ? (
                                                <Check className="w-4 h-4" />
                                            ) : (
                                                <Copy className="w-4 h-4" />
                                            )}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                </div>
            )}

            {/* ============================================================ */}
            {/* Right Panel: Ask AI Chat (Expandable)                        */}
            {/* ============================================================ */}
            {(showChat || isEmbedMode) && (
                <div
                    className={`${isEmbedMode ? 'w-full h-full' : 'w-[480px] border-l'} flex flex-col bg-[var(--bg-card)] border-[var(--border-primary)] shadow-2xl`}
                    style={{
                        animation: 'slideInRight 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
                    }}
                >
                    {/* Chat Header */}
                    <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-primary)] bg-[var(--bg-card)]">
                        <span className="text-sm font-semibold text-[var(--text-primary)]">
                            {isEmbedMode ? agent.name : 'Ask AI'}
                        </span>
                        <div className="flex items-center gap-1">
                            {!isEmbedMode && (
                                <>
                                    <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[var(--bg-tertiary)] text-[var(--text-primary)] border border-[var(--border-primary)]">
                                        <Sparkles className="w-3 h-3" />
                                        Ask Docs
                                    </button>
                                    <button
                                        onClick={() => setShowChat(false)}
                                        className="ml-1 p-1.5 rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-tertiary)] hover:text-[var(--text-primary)] transition-colors"
                                    >
                                        <X className="w-4 h-4" />
                                    </button>
                                </>
                            )}
                        </div>
                    </div>

                    {/* Chat Body */}
                    <div className="flex-1 overflow-y-auto p-6" style={{ scrollbarWidth: 'thin' }}>
                        {/* Bot Welcome Message */}
                        <div className="flex gap-4 mb-8">
                            <div className="w-10 h-10 rounded-xl bg-[var(--bg-tertiary)] border border-[var(--border-primary)] flex items-center justify-center flex-shrink-0">
                                <BookOpen className="w-5 h-5 text-[var(--text-secondary)]" />
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="text-sm font-bold text-[var(--text-primary)] mb-2">
                                    Hi!
                                </p>
                                <p className="text-sm text-[var(--text-secondary)] leading-relaxed mb-3">
                                    I&apos;m an AI assistant trained on documentation, help articles,
                                    and other content.
                                </p>
                                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                                    Ask me anything about{' '}
                                    <span className="font-bold text-[var(--text-primary)]">
                                        {displayInfo.name}
                                    </span>{' '}
                                    .
                                </p>
                            </div>
                        </div>

                        {/* Suggested / Example Questions (only show when no messages yet) */}
                        {!hasUserMessages && (
                            <div className="mb-6">
                                {/* Use AI suggestions if available; in mock mode fall back to hardcoded examples */}
                                {(chatSuggestions.length > 0 || (isMock && mockConfig.exampleQuestions.length > 0)) && (
                                    <>
                                        <p className="text-[10px] font-semibold text-[var(--text-muted)] uppercase tracking-[0.15em] mb-4">
                                            {chatSuggestions.length > 0 ? 'Suggested Questions' : 'Example Questions'}
                                        </p>
                                        <div className="flex flex-col gap-2.5">
                                            {(chatSuggestions.length > 0
                                                ? chatSuggestions.map(s => s.text)
                                                : mockConfig.exampleQuestions
                                            ).map((question, index) => (
                                                <button
                                                    key={index}
                                                    onClick={() => handleSendMessage(question)}
                                                    className="text-left px-4 py-3 rounded-xl bg-[var(--bg-tertiary)] border border-[var(--border-primary)] text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)] hover:border-[var(--border-focus)] transition-all"
                                                >
                                                    {question}
                                                </button>
                                            ))}
                                        </div>
                                    </>
                                )}
                            </div>
                        )}

                        {/* Chat Messages */}
                        {messages.map((msg) => (
                            <div key={msg.id}>
                                <div
                                    className={`mb-4 flex ${msg.role === 'user' ? 'justify-end' : 'gap-3'}`}
                                >
                                    {msg.role === 'bot' && (
                                        <div className="w-8 h-8 rounded-lg bg-[var(--bg-tertiary)] border border-[var(--border-primary)] flex items-center justify-center flex-shrink-0 mt-0.5">
                                            <Bot className="w-4 h-4 text-[var(--accent-secondary)]" />
                                        </div>
                                    )}
                                    <div
                                        className={`max-w-[85%] px-4 py-3 rounded-2xl text-sm leading-relaxed ${msg.role === 'user'
                                            ? 'bg-[var(--accent-secondary)] text-white rounded-br-md'
                                            : 'bg-[var(--bg-tertiary)] border border-[var(--border-primary)] text-[var(--text-secondary)] rounded-bl-md'
                                            }`}
                                    >
                                        {msg.role === 'bot'
                                            ? renderBotText(msg.content)
                                            : msg.content}
                                    </div>
                                </div>

                                {/* Product Cards */}
                                {msg.products && msg.products.length > 0 && (
                                    <div className="ml-11 mb-4 flex flex-col gap-2.5">
                                        {/* Category Title Header */}
                                        {msg.categoryLabel && msg.categoryUrl && (
                                            <a
                                                href={msg.categoryUrl}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[var(--accent-secondary)]/10 border border-[var(--accent-secondary)]/20 hover:bg-[var(--accent-secondary)]/20 transition-all group"
                                            >
                                                <span className="text-xs">🏷️</span>
                                                <span className="text-xs font-bold text-[var(--accent-secondary)] group-hover:underline">
                                                    {msg.categoryLabel}
                                                </span>
                                                <ExternalLink className="w-3 h-3 text-[var(--accent-secondary)] opacity-60 group-hover:opacity-100 transition-opacity ml-auto" />
                                            </a>
                                        )}

                                        {msg.products.map((product, idx) => (
                                            <a
                                                key={idx}
                                                href={product.url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="block rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] hover:border-[var(--border-focus)] hover:shadow-lg transition-all overflow-hidden group"
                                            >
                                                <div className="p-3.5">
                                                    {/* Price + Badge row */}
                                                    <div className="flex items-center justify-between mb-2">
                                                        <span className="text-lg font-bold text-[var(--accent-secondary)]">
                                                            {product.price}
                                                        </span>
                                                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400">
                                                            🚚 Free Shipping
                                                        </span>
                                                    </div>

                                                    {/* Product name */}
                                                    <p className="text-xs font-semibold text-[var(--text-primary)] mb-2.5 leading-snug group-hover:text-[var(--accent-secondary)] transition-colors">
                                                        {product.name}
                                                    </p>

                                                    {/* Details grid */}
                                                    <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                                                        <div className="flex items-center gap-1.5">
                                                            <span className="text-[10px] text-[var(--text-muted)] font-medium">Brand:</span>
                                                            <span className="text-[10px] text-[var(--text-secondary)] font-semibold">{product.brand}</span>
                                                        </div>
                                                        <div className="flex items-center gap-1.5">
                                                            <span className="text-[10px] text-[var(--text-muted)] font-medium">Part #:</span>
                                                            <span className="text-[10px] text-[var(--text-secondary)] font-semibold">{product.partNumber}</span>
                                                        </div>
                                                        <div className="flex items-center gap-1.5">
                                                            <span className="text-[10px] text-[var(--text-muted)] font-medium">Condition:</span>
                                                            <span className="text-[10px] text-[var(--text-secondary)] font-semibold">{product.condition}</span>
                                                        </div>
                                                        <div className="flex items-center gap-1.5">
                                                            <span className="text-[10px] text-[var(--text-muted)] font-medium">Warranty:</span>
                                                            <span className="text-[10px] text-[var(--text-secondary)] font-semibold">{product.warranty}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                            </a>
                                        ))}
                                    </div>
                                )}

                                {msg.sources && msg.sources.length > 0 && (
                                    <div className="ml-11 mb-4 flex flex-col gap-2">
                                        {msg.sources.map((source) => (
                                            <a
                                                key={`${msg.id}-${source.title}`}
                                                href={source.url || '#'}
                                                target={source.url ? "_blank" : undefined}
                                                rel={source.url ? "noopener noreferrer" : undefined}
                                                className="flex items-center gap-2 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] px-3.5 py-3 text-xs font-medium text-[var(--text-secondary)] transition-all hover:border-[var(--border-focus)] hover:text-[var(--text-primary)]"
                                            >
                                                <ExternalLink className="h-3.5 w-3.5 text-[var(--accent-secondary)]" />
                                                <span className="truncate">{source.title}</span>
                                            </a>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ))}

                        {/* Typing Indicator */}
                        {isTyping && (
                            <div className="mb-4 flex gap-3">
                                <div className="w-8 h-8 rounded-lg bg-[var(--bg-tertiary)] border border-[var(--border-primary)] flex items-center justify-center flex-shrink-0 mt-0.5">
                                    <Bot className="w-4 h-4 text-[var(--accent-secondary)]" />
                                </div>
                                <div className="px-4 py-3 rounded-2xl rounded-bl-md bg-[var(--bg-tertiary)] border border-[var(--border-primary)]">
                                    <div className="flex items-center gap-1.5">
                                        <div
                                            className="w-2 h-2 rounded-full bg-[var(--text-muted)]"
                                            style={{
                                                animation: 'typingDot 1.4s infinite ease-in-out',
                                                animationDelay: '0s',
                                            }}
                                        />
                                        <div
                                            className="w-2 h-2 rounded-full bg-[var(--text-muted)]"
                                            style={{
                                                animation: 'typingDot 1.4s infinite ease-in-out',
                                                animationDelay: '0.2s',
                                            }}
                                        />
                                        <div
                                            className="w-2 h-2 rounded-full bg-[var(--text-muted)]"
                                            style={{
                                                animation: 'typingDot 1.4s infinite ease-in-out',
                                                animationDelay: '0.4s',
                                            }}
                                        />
                                    </div>
                                </div>
                            </div>
                        )}

                        <div ref={chatEndRef} />
                    </div>

                    {/* Chat Input */}
                    <div className="p-4 border-t border-[var(--border-primary)] bg-[var(--bg-tertiary)]">
                        {chatSuggestions.length > 0 && (
                            <div className="mb-3 flex flex-wrap gap-2">
                                {chatSuggestions.map((suggestion) => (
                                    <button
                                        key={suggestion.id}
                                        onClick={() => handleSendMessage(suggestion.text)}
                                        className="rounded-full border border-[var(--border-primary)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-card-hover)]"
                                    >
                                        {suggestion.text}
                                    </button>
                                ))}
                            </div>
                        )}
                        <div className="flex items-center gap-2 bg-[var(--bg-input)] rounded-2xl border border-[var(--border-primary)] px-4 py-3">
                            <input
                                type="text"
                                value={inputValue}
                                onChange={(e) => setInputValue(e.target.value)}
                                placeholder="How do I get started?"
                                className="flex-1 bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none"
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' && !e.shiftKey) {
                                        e.preventDefault();
                                        handleSendMessage(inputValue);
                                    }
                                }}
                                disabled={isTyping || isSessionInitializing}
                            />
                            <button
                                className="p-2 rounded-xl bg-[var(--bg-tertiary)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)] transition-colors active:scale-95 disabled:opacity-40"
                                onClick={() => handleSendMessage(inputValue)}
                                disabled={isTyping || isSessionInitializing || !inputValue.trim()}
                            >
                                <Send className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Full Chat Preview (Test Chatbot) */}
            {showFullPreview && (
                <div
                    className="w-[450px] border-l border-[var(--border-primary)] bg-[var(--bg-primary)] flex flex-col shadow-2xl"
                    style={{
                        animation: 'slideInRight 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
                    }}
                >
                    <div className="p-4 border-b border-[var(--border-primary)] bg-[var(--bg-card)] flex items-center justify-between">
                        <h3 className="text-sm font-bold text-[var(--text-primary)]">
                            Preview: {agent.name}
                        </h3>
                        <button
                            onClick={() => setShowFullPreview(false)}
                            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-tertiary)] hover:text-[var(--text-primary)] transition-colors"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                    <div className="flex-1 overflow-hidden relative">
                        <ChatInterface agent={agent} onBack={() => { }} isPreview={true} />
                    </div>
                </div>
            )}

            {/* Animations */}
            <style jsx>{`
                @keyframes slideInRight {
                    from {
                        transform: translateX(100%);
                        opacity: 0;
                    }
                    to {
                        transform: translateX(0);
                        opacity: 1;
                    }
                }
                @keyframes typingDot {
                    0%,
                    80%,
                    100% {
                        opacity: 0.3;
                        transform: scale(0.8);
                    }
                    40% {
                        opacity: 1;
                        transform: scale(1);
                    }
                }
            `}</style>

            {/* ── KB File Preview Modal ── */}
            {previewFile && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/70 backdrop-blur-sm"
                    onClick={closePreview}
                >
                    <div
                        className="w-full max-w-4xl max-h-[90vh] flex flex-col bg-[var(--bg-card)] rounded-2xl border border-[var(--border-primary)] shadow-2xl overflow-hidden"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Modal header */}
                        <div className="flex items-center gap-3 px-5 py-4 border-b border-[var(--border-primary)] bg-[var(--bg-secondary)]">
                            <div className="w-8 h-8 rounded-lg bg-[var(--accent-secondary)]/10 border border-[var(--accent-secondary)]/20 flex items-center justify-center text-[var(--accent-secondary)]">
                                {getFileIcon(previewFile.name || previewFile.filename || '')}
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="text-sm font-semibold text-[var(--text-primary)] truncate">
                                    {previewFile.name || previewFile.filename || 'File Preview'}
                                </p>
                                <p className="text-xs text-[var(--text-muted)]">
                                    {previewFile.mimeType || 'Unknown type'}{previewFile.fileSize ? ` · ${(previewFile.fileSize / 1024).toFixed(0)} KB` : ''}
                                </p>
                            </div>
                            <button
                                onClick={closePreview}
                                className="w-8 h-8 rounded-lg hover:bg-[var(--bg-tertiary)] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        {/* Modal body */}
                        <div className="flex-1 overflow-auto min-h-[400px] max-h-[70vh] flex items-center justify-center bg-[var(--bg-primary)]">
                            {previewLoading ? (
                                <div className="flex flex-col items-center gap-3 text-[var(--text-muted)]">
                                    <Loader2 className="w-8 h-8 animate-spin" />
                                    <p className="text-sm font-medium">Loading preview…</p>
                                </div>
                            ) : previewTextContent !== null ? (
                                // ── Text / CSV inline renderer ──
                                (() => {
                                    const fname = previewFile?.name || previewFile?.filename || '';
                                    const ext = fname.split('.').pop()?.toLowerCase() ?? '';
                                    if (ext === 'csv') {
                                        // Parse CSV into table
                                        const lines = previewTextContent.trim().split('\n');
                                        const headers = lines[0]?.split(',').map(h => h.replace(/^"|"$/g, '').trim()) ?? [];
                                        const rows = lines.slice(1).map(l => l.split(',').map(c => c.replace(/^"|"$/g, '').trim()));
                                        return (
                                            <div className="w-full h-full overflow-auto p-4">
                                                <table className="w-full text-xs border-collapse">
                                                    <thead>
                                                        <tr>
                                                            {headers.map((h, i) => (
                                                                <th key={i} className="text-left px-3 py-2 bg-[var(--bg-tertiary)] border border-[var(--border-primary)] font-bold text-[var(--text-primary)] whitespace-nowrap">
                                                                    {h}
                                                                </th>
                                                            ))}
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {rows.map((row, ri) => (
                                                            <tr key={ri} className="hover:bg-[var(--bg-tertiary)]/50">
                                                                {row.map((cell, ci) => (
                                                                    <td key={ci} className="px-3 py-1.5 border border-[var(--border-primary)] text-[var(--text-secondary)]">
                                                                        {cell}
                                                                    </td>
                                                                ))}
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                                <p className="text-[10px] text-[var(--text-muted)] mt-2 text-right">{rows.length} rows · {headers.length} columns</p>
                                            </div>
                                        );
                                    }
                                    // Generic text / markdown / code
                                    return (
                                        <div className="w-full h-full overflow-auto p-4">
                                            <pre className="text-xs text-[var(--text-secondary)] font-mono leading-relaxed whitespace-pre-wrap break-words">
                                                {previewTextContent}
                                            </pre>
                                        </div>
                                    );
                                })()
                            ) : previewBlobUrl ? (
                                (() => {
                                    const mime = previewFile?.mimeType?.toLowerCase() ?? '';
                                    const ext = (previewFile?.name || previewFile?.filename || '').split('.').pop()?.toLowerCase() ?? '';
                                    if (mime.startsWith('image/') || ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'].includes(ext)) {
                                        return (
                                            <img
                                                src={previewBlobUrl}
                                                alt={previewFile?.name || 'Preview'}
                                                className="max-w-full max-h-full object-contain rounded"
                                            />
                                        );
                                    }
                                    return (
                                        <iframe
                                            src={previewBlobUrl}
                                            className="w-full h-full min-h-[500px] border-0"
                                            title={previewFile?.name || 'Preview'}
                                        />
                                    );
                                })()
                            ) : (
                                <div className="flex flex-col items-center gap-3 text-[var(--text-muted)]">
                                    <File className="w-10 h-10" />
                                    <p className="text-sm font-medium">Preview unavailable</p>
                                    <p className="text-xs text-center max-w-xs">Could not load this file. Try downloading it instead.</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
