import React, { useState, useRef, useEffect } from 'react';
import { Agent } from '@/types/api';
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
} from 'lucide-react';
import { toast } from 'sonner';
import { ChatInterface } from '../chat/ChatInterface';
import { chatService } from '@/lib/chat-service';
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

    // Select the correct website config based on the agent's crawled URL
    const mockConfig = getMockWebsiteConfig(
        agent.typeConfig?.websiteUrl || agent.typeConfig?.iframeUrl || agent.typeConfig?.sourcesDetail
    );

    // Prioritize real data if not in mock mode
    const displayInfo = {
        name: !isMock ? agent.name : mockConfig.websiteInfo.name,
        description: !isMock ? agent.description : mockConfig.websiteInfo.description,
        url: !isMock ? (agent.typeConfig?.websiteUrl || agent.typeConfig?.sourcesDetail || mockConfig.websiteInfo.url) : mockConfig.websiteInfo.url,
        title: !isMock ? (agent.typeConfig?.title || agent.name) : mockConfig.websiteInfo.title,
        tags: !isMock ? (agent.typeConfig?.tags || []) : mockConfig.websiteInfo.features.map(f => f.label),
        iframeUrl: agent.typeConfig?.iframeUrl || agent.typeConfig?.websiteUrl || mockConfig.websiteInfo.url
    };

    const publicAgentId = agent.typeConfig?.shareId || agent.id;

    const [copied, setCopied] = useState(false);
    const [linkCopied, setLinkCopied] = useState(false);
    const [showChat, setShowChat] = useState(isEmbedMode);
    const [showFullPreview, setShowFullPreview] = useState(false);
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [inputValue, setInputValue] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const chatEndRef = useRef<HTMLDivElement>(null);

    // AI Service chat session management
    const [chatSessionId, setChatSessionId] = useState<string | null>(null);
    const [chatSuggestions, setChatSuggestions] = useState<ChatSuggestion[]>([]);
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

        // Try AI service first, fall back to FAQ matching
        if (chatSessionId) {
            try {
                const chatRes = await chatService.sendMessage(chatSessionId, trimmed);
                const botMsg: ChatMessage = {
                    id: `bot-${Date.now()}`,
                    role: 'bot',
                    content: chatRes.response,
                    timestamp: new Date(),
                    products: chatRes.products?.map(mapChatProduct),
                    sources: chatRes.sources,
                    categoryLabel: chatRes.categoryLabel,
                    categoryUrl: chatRes.categoryUrl
                };
                setMessages((prev) => [...prev, botMsg]);
                setIsTyping(false);

                // Refresh suggestions after message (non-critical)
                if (chatRes.suggestions && chatRes.suggestions.length > 0) {
                    setChatSuggestions(chatRes.suggestions);
                }
                return;
            } catch (err) {
                console.warn('AI chat message failed, falling back to FAQ:', err);
            }
        }

        // Fallback: FAQ-based matching (original logic)
        setTimeout(() => {
            const match = findBestFaqMatch(trimmed, mockConfig.faqDatabase);
            const wantsTopSellers = isTopSellerQuery(trimmed);
            let products: TopSellerProduct[] | undefined;

            // Show products whenever the matched FAQ has a category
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
    };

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
                            {/* Website Header */}
                            <div className="p-8 pb-6">
                                <div className="flex items-center gap-3 mb-6">
                                    <div className="w-10 h-10 rounded-xl bg-[var(--accent-secondary)]/10 flex items-center justify-center border border-[var(--border-primary)]">
                                        {(() => {
                                            const raw = agent.typeConfig?.sourcesType || agent.workflowConfig?.knowledgeBase?.dataSource || "Not set";
                                            return raw.toLowerCase() === 'local' ? (
                                                <BookOpen className="w-5 h-5 text-[var(--accent-secondary)]" />
                                            ) : (
                                                <Globe className="w-5 h-5 text-[var(--accent-secondary)]" />
                                            );
                                        })()}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-xs text-[var(--text-muted)] font-medium truncate">
                                            {displayInfo.url}
                                            {(() => {
                                                const raw = agent.typeConfig?.sourcesType || agent.workflowConfig?.knowledgeBase?.dataSource || "Not set";
                                                const sourceLabel = raw === "Not set" ? raw : String(raw).replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim().replace(/\b\w/g, char => char.toUpperCase());
                                                const modeLabel = (agent.workflowConfig?.logic?.decisionTree?.toLowerCase() ?? "").includes("page index") ? "Page Index" : "RAG";
                                                return ` • ${sourceLabel} • ${modeLabel}`;
                                            })()}
                                        </p>
                                    </div>
                                    {(() => {
                                        const raw = agent.typeConfig?.sourcesType || agent.workflowConfig?.knowledgeBase?.dataSource || "Not set";
                                        if (raw.toLowerCase() !== 'local' && displayInfo.url) {
                                            return (
                                                <a
                                                    href={displayInfo.url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="p-2 rounded-lg hover:bg-[var(--bg-tertiary)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
                                                >
                                                    <ExternalLink className="w-4 h-4" />
                                                </a>
                                            );
                                        }
                                        return null;
                                    })()}
                                </div>

                                {/* Title Area */}
                                <h1
                                    className="text-3xl font-bold text-[var(--text-primary)] mb-1 tracking-tight"
                                    style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
                                >
                                    {displayInfo.title}
                                </h1>
                                <div className="text-xs text-[var(--text-muted)] mb-5 flex items-center gap-1.5 font-medium">
                                    <Calendar className="w-3.5 h-3.5" />
                                    {agent.createdAt ? `Created ${new Date(agent.createdAt).toLocaleString()}` : "Created date unknown"}
                                </div>
                                <p className="text-[var(--text-secondary)] text-sm leading-relaxed mb-6">
                                    {displayInfo.description}
                                </p>

                                {/* Feature Badges / Tags */}
                                <div className="flex flex-wrap gap-2">
                                    {displayInfo.tags.map((tag) => (
                                        <div
                                            key={tag}
                                            className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[var(--bg-tertiary)] border border-[var(--border-primary)]"
                                        >
                                            {!isMock ? (
                                                <div className="w-1.5 h-1.5 rounded-full bg-[var(--accent-secondary)]" />
                                            ) : (
                                                <Sparkles className="w-3.5 h-3.5 text-[var(--accent-secondary)]" />
                                            )}
                                            <span className="text-xs font-medium text-[var(--text-secondary)]">
                                                {tag}
                                            </span>
                                        </div>
                                    ))}
                                </div>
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

                        {/* Example Questions / AI Suggestions (only show when no messages) */}
                        {!hasUserMessages && (
                            <div className="mb-6">
                                <p className="text-[10px] font-semibold text-[var(--text-muted)] uppercase tracking-[0.15em] mb-4">
                                    {chatSuggestions.length > 0 ? 'Suggested Questions' : 'Example Questions'}
                                </p>
                                <div className="flex flex-col gap-2.5">
                                    {/* Show AI suggestions if available, otherwise show hardcoded examples */}
                                    {(chatSuggestions.length > 0 ? chatSuggestions.map(s => s.text) : (isMock ? mockConfig.exampleQuestions : [])).map((question, index) => (
                                        <button
                                            key={index}
                                            onClick={() => handleSendMessage(question)}
                                            className="text-left px-4 py-3 rounded-xl bg-[var(--bg-tertiary)] border border-[var(--border-primary)] text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)] hover:border-[var(--border-focus)] transition-all"
                                        >
                                            {question}
                                        </button>
                                    ))}
                                </div>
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
                                disabled={isTyping}
                            />
                            <button
                                className="p-2 rounded-xl bg-[var(--bg-tertiary)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)] transition-colors active:scale-95 disabled:opacity-40"
                                onClick={() => handleSendMessage(inputValue)}
                                disabled={isTyping || !inputValue.trim()}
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
        </div>
    );
};
