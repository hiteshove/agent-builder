import React, { useState, useRef, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  Paperclip,
  Sparkles,
  Bot,
  User,
  Trash2,
  ArrowLeft,
  Share2,
  ChevronDown,
  Check,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Agent } from "@/types/api";
import { cn } from "@/lib/utils";
import { UnifiedInput } from "./UnifiedInput";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface Message {
  id: string;
  role: "agent" | "user" | "system";
  content: string;
  timestamp: Date;
  thought?: string;
  attachments?: { file: File; preview: string }[];
}

interface ChatInterfaceProps {
  agent: Agent;
  allAgents?: Agent[]; // For switcher
  onBack: () => void;
  initialMessage?: string;
  onDelete?: (id: string) => void;
  onShare?: (id: string) => void;
  onSwitchAgent?: (agent: Agent) => void;
  isPreview?: boolean;
}

export const ChatInterface: React.FC<ChatInterfaceProps> = ({
  agent,
  allAgents = [],
  onBack,
  initialMessage,
  onDelete,
  onShare,
  onSwitchAgent,
  isPreview = false,
}) => {
  const [currentModel, setCurrentModel] = useState(agent.model || "GPT-4o");
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [expandedAttachments, setExpandedAttachments] = useState<Set<string>>(
    new Set(),
  );
  const hasProcessedInitial = useRef(false);

  // Initialize welcome message on client side to avoid hydration mismatch with Dates
  useEffect(() => {
    if (messages.length === 0 && !initialMessage) {
      setMessages([
        {
          id: "1",
          role: "agent",
          content: `Hello! I'm ${agent.name}. How can I assist you with ${agent.description.toLowerCase()} today?`,
          timestamp: new Date(),
        },
      ]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Run once on mount

  useEffect(() => {
    if (initialMessage && !hasProcessedInitial.current) {
      hasProcessedInitial.current = true;
      const userMsg: Message = {
        id: Date.now().toString(),
        role: "user",
        content: initialMessage,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, userMsg]);
      setIsTyping(true);
      setTimeout(() => {
        const agentMsg: Message = {
          id: (Date.now() + 1).toString(),
          role: "agent",
          content: `I received your request: "${initialMessage}". Processing it now...`,
          thought: "Analyzing user request from initial input...",
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, agentMsg]);
        setIsTyping(false);
      }, 1500);
    }
  }, [initialMessage]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  const handleSend = (
    text: string,
    files: { file: File; preview: string }[],
  ) => {
    if (!text.trim() && files.length === 0) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: "user",
      content: text,
      attachments: files,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsTyping(true);

    // Mock agent response
    setTimeout(() => {
      const agentMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: "agent",
        content: `As your **${agent.name}**, I've processed your request.\n\nHere is a summary:\n\n* Analyzed input: *"${text}"*\n* Attachments received: **${files.length}**\n\nI'm currently analyzing the context using \`${currentModel}\` to give you the most accurate result.`,
        thought: "Analyzing user intent and checking available tools...",
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, agentMsg]);
      setIsTyping(false);
    }, 1500);
  };

  if (isPreview) {
    // Simplified render for preview inside IframeAgentView
    return (
      <div className="flex flex-col h-full bg-[var(--bg-primary)]">
        <div
          className="flex-1 overflow-y-auto p-4 space-y-6 scroll-smooth bg-[var(--bg-primary)]"
          ref={scrollRef}
        >
          <AnimatePresence>
            {messages.map((msg) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                className={cn(
                  "flex gap-3 mb-6",
                  msg.role === "user" ? "flex-row-reverse" : "",
                )}
              >
                <div
                  className={cn(
                    "w-8 h-8 rounded-lg flex-shrink-0 flex items-center justify-center border border-[var(--border-primary)] shadow-sm",
                    msg.role === "user"
                      ? "bg-[var(--accent-primary)] text-[var(--text-inverse)]"
                      : "bg-[var(--bg-card)] text-[var(--text-muted)]",
                  )}
                >
                  {msg.role === "user" ? (
                    <User className="w-4 h-4" />
                  ) : (
                    <Bot className="w-4 h-4" />
                  )}
                </div>
                <div
                  className={cn(
                    "flex flex-col max-w-[85%]",
                    msg.role === "user" ? "items-end" : "items-start",
                  )}
                >
                  {/* Attachments for Preview */}
                  {msg.attachments && msg.attachments.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-2 justify-end">
                      {msg.attachments.map((att, idx) => (
                        <div
                          key={idx}
                          className="w-20 h-20 rounded-lg overflow-hidden border border-white/20"
                        >
                          {att.preview ? (
                            <img
                              src={att.preview}
                              alt="attachment"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full bg-white/10 flex items-center justify-center">
                              <Paperclip className="w-4 h-4 text-white" />
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  <div
                    className={cn(
                      "px-4 py-3 rounded-[20px] shadow-sm text-sm",
                      msg.role === "user"
                        ? "bg-[var(--accent-primary)] text-[var(--text-inverse)] rounded-tr-[4px]"
                        : "bg-[var(--bg-card)] border border-[var(--border-primary)] text-[var(--text-primary)] rounded-tl-[4px]",
                    )}
                  >
                    <div className="prose prose-invert prose-sm max-w-none break-words [&>p]:mb-2 [&>p:last-child]:mb-0 [&>pre]:bg-black/20 [&>pre]:p-2 [&>pre]:rounded-lg [&>code]:bg-black/20 [&>code]:px-1 [&>code]:rounded">
                      <ReactMarkdown
                        components={{
                          a: ({ node: _node, ...props }) => (
                            <a
                              {...props}
                              className="underline text-blue-400 hover:text-blue-300"
                              target="_blank"
                              rel="noopener noreferrer"
                            />
                          ),
                          img: ({ node: _node, ...props }) => (
                            <img
                              {...props}
                              className="rounded-lg max-w-full h-auto my-2"
                              alt={props.alt || "markdown image"}
                            />
                          ),
                        }}
                      >
                        {msg.content}
                      </ReactMarkdown>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
        <div className="p-4 bg-[var(--bg-primary)] border-t border-[var(--border-primary)]">
          <UnifiedInput
            value={input}
            onChange={setInput}
            onSubmit={handleSend}
            placeholder="Type to test..."
            rightButtonType="arrow"
          />
        </div>
      </div>
    );
  }

  // Check if this is the "Intelegencia Assistant" using a rudimentary check (e.g., specific ID or name)
  const isIntelegencia =
    agent.name.includes("Intelegencia") || agent.id === "intelegencia";

  return (
    <div className="flex flex-col h-full bg-[var(--bg-primary)]">
      {/* Chat Header */}
      <div className="flex items-center justify-between px-10 py-5 border-b border-[var(--border-primary)] bg-[var(--bg-card)] z-10 sticky top-0">
        <div className="flex items-center gap-6">
          <button
            onClick={onBack}
            className="p-3 hover:bg-[var(--bg-tertiary)] rounded-2xl transition-all text-[var(--text-muted)] hover:text-[var(--text-primary)] active:scale-95"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-4">
            {/* Agent Switcher: Only active if NOT Intelegencia AND has multiple agents */}
            {isIntelegencia || allAgents.length <= 1 ? (
              // Static Display
              <div className="flex items-center gap-4 p-2 -ml-2">
                <div className="w-12 h-12 rounded-2xl bg-[var(--bg-tertiary)] overflow-hidden border border-[var(--border-primary)] p-0.5 relative">
                  <img
                    src={agent.avatar}
                    alt={agent.name}
                    className="w-full h-full object-cover rounded-[14px]"
                  />
                </div>
                <div className="text-left">
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-[17px] text-[var(--text-primary)] tracking-tight">
                      {agent.name}
                    </h3>
                  </div>
                </div>
              </div>
            ) : (
              // Dropdown for switching agents
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="flex items-center gap-4 group hover:bg-[var(--bg-tertiary)] p-2 -ml-2 rounded-2xl transition-all outline-none">
                    <div className="w-12 h-12 rounded-2xl bg-[var(--bg-tertiary)] overflow-hidden border border-[var(--border-primary)] p-0.5 relative">
                      <img
                        src={agent.avatar}
                        alt={agent.name}
                        className="w-full h-full object-cover rounded-[14px]"
                      />
                    </div>
                    <div className="text-left">
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-[17px] text-[var(--text-primary)] tracking-tight group-hover:text-[var(--accent-primary)] transition-colors">
                          {agent.name}
                        </h3>
                        <ChevronDown className="w-4 h-4 text-[var(--text-muted)] group-hover:text-[var(--text-primary)] transition-colors" />
                      </div>
                    </div>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="start"
                  className="w-[300px] p-2 bg-[var(--bg-card)] border-[var(--border-primary)] shadow-xl rounded-[20px]"
                >
                  {allAgents.map((a) => (
                    <DropdownMenuItem
                      key={a.id}
                      onClick={() => onSwitchAgent?.(a)}
                      className="flex items-center gap-3 p-3 rounded-[12px] cursor-pointer hover:bg-[var(--bg-tertiary)] focus:bg-[var(--bg-tertiary)] outline-none"
                    >
                      <div className="w-10 h-10 rounded-[10px] overflow-hidden border border-[var(--border-primary)] shrink-0">
                        <img
                          src={a.avatar}
                          alt={a.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p
                          className={cn(
                            "font-semibold text-sm truncate",
                            a.id === agent.id
                              ? "text-[var(--accent-primary)]"
                              : "text-[var(--text-primary)]",
                          )}
                        >
                          {a.name}
                        </p>
                        <p className="text-xs text-[var(--text-muted)] truncate">
                          {a.role}
                        </p>
                      </div>
                      {a.id === agent.id && (
                        <Check className="w-4 h-4 text-[var(--accent-primary)]" />
                      )}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            )}

            {/* Separator / Connection Line (Visual Only - Optional) */}
            <div className="h-8 w-[1px] bg-[var(--border-primary)] mx-2 hidden sm:block" />

            {/* Model Switcher: Only for Intelegencia */}
            {isIntelegencia ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-[var(--bg-tertiary)] transition-colors outline-none group/model">
                    <div className="flex flex-col items-start">
                      <span className="text-[10px] uppercase font-bold text-[var(--text-muted)] tracking-wider">
                        Model
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-success)] shadow-[0_0_8px_var(--color-success)] animate-pulse" />
                        <span className="text-[13px] font-medium text-[var(--text-primary)] group-hover/model:text-[var(--accent-primary)] transition-colors">
                          {currentModel}
                        </span>
                        <ChevronDown className="w-3 h-3 text-[var(--text-muted)] opacity-50 group-hover/model:opacity-100 transition-opacity" />
                      </div>
                    </div>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="start"
                  className="w-[200px] p-1 bg-[var(--bg-card)] border-[var(--border-primary)] shadow-xl rounded-[16px]"
                >
                  {[
                    "GPT-4o",
                    "Claude 3.5 Sonnet",
                    "Gemini 1.5 Pro",
                    "Llama 3",
                  ].map((model) => (
                    <DropdownMenuItem
                      key={model}
                      onClick={() => {
                        setCurrentModel(model);
                        toast.success(`Switched to ${model}`);
                      }}
                      className="flex items-center justify-between p-2.5 rounded-[10px] cursor-pointer hover:bg-[var(--bg-tertiary)] outline-none text-xs font-medium"
                    >
                      <span
                        className={cn(
                          currentModel === model
                            ? "text-[var(--accent-primary)]"
                            : "text-[var(--text-primary)]",
                        )}
                      >
                        {model}
                      </span>
                      {currentModel === model && (
                        <Check className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                      )}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              // Static Model Display for other agents
              <div className="flex flex-col items-start px-3 py-1.5">
                <span className="text-[10px] uppercase font-bold text-[var(--text-muted)] tracking-wider">
                  Model
                </span>
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-success)] shadow-[0_0_8px_var(--color-success)] animate-pulse" />
                  <span className="text-[13px] font-medium text-[var(--text-primary)]">
                    {agent.model}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
        <div className="flex items-center gap-3">
          {onDelete && (
            <button
              onClick={() => onDelete(agent.id)}
              className="p-3 hover:bg-red-500/10 hover:text-red-500 rounded-2xl transition-all text-[var(--text-muted)]"
              title="Delete Agent"
            >
              <Trash2 className="w-5 h-5" />
            </button>
          )}
          {onShare && (
            <button
              onClick={() => onShare(agent.id)}
              className="px-6 py-2.5 rounded-full bg-[var(--accent-primary)] text-[var(--text-inverse)] text-[14px] font-bold hover:opacity-90 transition-all shadow-lg active:scale-95 flex items-center gap-2"
            >
              <Share2 className="w-4 h-4" />
              Share
            </button>
          )}
        </div>
      </div>

      {/* Messages Area */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-10 space-y-12 scroll-smooth bg-[var(--bg-primary)]"
      >
        <div className="max-w-[720px] mx-auto w-full pb-10">
          <AnimatePresence>
            {messages.map((msg) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                className={cn(
                  "flex gap-6 mb-12",
                  msg.role === "user" ? "flex-row-reverse" : "",
                )}
              >
                <div
                  className={cn(
                    "w-10 h-10 rounded-[14px] flex-shrink-0 flex items-center justify-center border border-[var(--border-primary)] shadow-sm",
                    msg.role === "user"
                      ? "bg-[var(--accent-primary)] text-[var(--text-inverse)]"
                      : "bg-[var(--bg-card)] text-[var(--text-muted)]",
                  )}
                >
                  {msg.role === "user" ? (
                    <User className="w-5 h-5" />
                  ) : (
                    <Bot className="w-5 h-5" />
                  )}
                </div>
                <div
                  className={cn(
                    "flex flex-col max-w-[85%]",
                    msg.role === "user" ? "items-end" : "items-start",
                  )}
                >
                  {msg.thought && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      className="mb-4 p-5 rounded-[24px] bg-[var(--bg-tertiary)] border border-[var(--border-primary)] text-[13px] text-[var(--text-muted)] font-medium flex items-start gap-3"
                    >
                      <Sparkles className="w-4 h-4 text-[var(--accent-secondary)] mt-0.5 shrink-0" />
                      <p className="italic leading-relaxed">{msg.thought}</p>
                    </motion.div>
                  )}

                  <div
                    className={cn(
                      "px-7 py-5 rounded-[32px] shadow-sm relative overflow-hidden",
                      msg.role === "user"
                        ? "bg-[var(--accent-primary)] text-[var(--text-inverse)] rounded-tr-[4px]"
                        : "bg-[var(--bg-card)] border border-[var(--border-primary)] text-[var(--text-primary)] rounded-tl-[4px]",
                    )}
                  >
                    {/* Integrated Attachments */}
                    {msg.attachments && msg.attachments.length > 0 && (
                      <div className="mb-3">
                        <div className="flex flex-wrap gap-1.5">
                          {(expandedAttachments.has(msg.id)
                            ? msg.attachments
                            : msg.attachments.slice(0, 3)
                          ).map((att, idx) => (
                            <div
                              key={idx}
                              className={cn(
                                "flex items-center gap-2 p-1.5 pr-2 rounded-lg border max-w-[150px] w-full transition-colors cursor-pointer group bg-opacity-50",
                                msg.role === "user"
                                  ? "bg-[var(--text-inverse)]/5 border-[var(--text-inverse)]/10 hover:bg-[var(--text-inverse)]/10"
                                  : "bg-[var(--bg-tertiary)] border-[var(--border-primary)] hover:bg-[var(--bg-primary)]",
                              )}
                            >
                              <div
                                className={cn(
                                  "w-7 h-7 rounded-md flex items-center justify-center shrink-0 overflow-hidden",
                                  msg.role === "user"
                                    ? "bg-black/20"
                                    : "bg-white border border-black/5",
                                )}
                              >
                                {att.preview ? (
                                  <img
                                    src={att.preview}
                                    alt="attachment"
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <Paperclip
                                    className={cn(
                                      "w-3.5 h-3.5",
                                      msg.role === "user"
                                        ? "text-[var(--text-inverse)]/70"
                                        : "text-gray-400",
                                    )}
                                  />
                                )}
                              </div>
                              <div className="flex flex-col min-w-0 flex-1">
                                <span
                                  className={cn(
                                    "text-[10px] font-medium truncate leading-tight",
                                    msg.role === "user"
                                      ? "text-[var(--text-inverse)]/90"
                                      : "text-[var(--text-primary)]",
                                  )}
                                >
                                  {att.file.name}
                                </span>
                                <span
                                  className={cn(
                                    "text-[8px] leading-none mt-0.5",
                                    msg.role === "user"
                                      ? "text-[var(--text-inverse)]/50"
                                      : "text-[var(--text-muted)]",
                                  )}
                                >
                                  {(att.file.size / 1024).toFixed(0)}KB
                                </span>
                              </div>
                            </div>
                          ))}
                          {msg.attachments.length > 3 &&
                            !expandedAttachments.has(msg.id) && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setExpandedAttachments((prev) => {
                                    const next = new Set(prev);
                                    next.add(msg.id);
                                    return next;
                                  });
                                }}
                                className={cn(
                                  "flex items-center justify-center h-[34px] px-2.5 rounded-lg border text-[10px] font-bold transition-colors shrink-0",
                                  msg.role === "user"
                                    ? "bg-[var(--text-inverse)]/5 border-[var(--text-inverse)]/10 hover:bg-[var(--text-inverse)]/10 text-[var(--text-inverse)]"
                                    : "bg-[var(--bg-tertiary)] border-[var(--border-primary)] hover:bg-[var(--bg-primary)] text-[var(--text-primary)]",
                                )}
                              >
                                +{msg.attachments.length - 3}
                              </button>
                            )}
                          {msg.attachments.length > 3 &&
                            expandedAttachments.has(msg.id) && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setExpandedAttachments((prev) => {
                                    const next = new Set(prev);
                                    next.delete(msg.id);
                                    return next;
                                  });
                                }}
                                className={cn(
                                  "flex items-center justify-center h-[34px] px-2.5 rounded-lg border text-[10px] font-bold transition-colors shrink-0",
                                  msg.role === "user"
                                    ? "bg-[var(--text-inverse)]/5 border-[var(--text-inverse)]/10 hover:bg-[var(--text-inverse)]/10 text-[var(--text-inverse)]"
                                    : "bg-[var(--bg-tertiary)] border-[var(--border-primary)] hover:bg-[var(--bg-primary)] text-[var(--text-primary)]",
                                )}
                              >
                                Less
                              </button>
                            )}
                        </div>
                      </div>
                    )}

                    <div className="text-[15px] leading-relaxed font-medium">
                      <div className="prose prose-invert prose-sm max-w-none break-words [&>p]:mb-2 [&>p:last-child]:mb-0 [&>pre]:bg-black/20 [&>pre]:p-2 [&>pre]:rounded-lg [&>code]:bg-black/20 [&>code]:px-1 [&>code]:rounded">
                        <ReactMarkdown
                          remarkPlugins={[remarkGfm]}
                          components={{
                            a: ({ node: _node, ...props }) => (
                              <a
                                {...props}
                                className="underline text-blue-400 hover:text-blue-300"
                                target="_blank"
                                rel="noopener noreferrer"
                              />
                            ),
                            img: ({ node: _node, ...props }) => (
                              <img
                                {...props}
                                className="rounded-lg max-w-full h-auto my-2"
                                alt={props.alt || "markdown image"}
                              />
                            ),
                            ul: ({ node: _node, className, ...props }) => {
                              const isTaskList =
                                className?.includes("contains-task-list");
                              return (
                                <ul
                                  {...props}
                                  className={cn(
                                    "mb-3 space-y-1",
                                    isTaskList
                                      ? "list-none pl-0"
                                      : "list-disc pl-5",
                                    className,
                                  )}
                                />
                              );
                            },
                            ol: ({ node: _node, ...props }) => (
                              <ol
                                {...props}
                                className="list-decimal pl-5 mb-3 space-y-1"
                              />
                            ),
                            li: ({ node: _node, ...props }) => (
                              <li {...props} className="" />
                            ),
                            input: ({ node: _node, ...props }) => (
                              <input
                                {...props}
                                className="mr-2 align-middle accent-[var(--accent-primary)] h-3.5 w-3.5"
                              />
                            ),
                            table: ({ node: _node, ...props }) => (
                              <div className="overflow-x-auto my-3 rounded-lg border border-[var(--border-primary)]">
                                <table
                                  {...props}
                                  className="w-full text-sm text-left border-collapse"
                                />
                              </div>
                            ),
                            thead: ({ node: _node, ...props }) => (
                              <thead
                                {...props}
                                className="bg-[var(--bg-tertiary)]"
                              />
                            ),
                            th: ({ node: _node, ...props }) => (
                              <th
                                {...props}
                                className="p-2 font-semibold border-b border-[var(--border-primary)] whitespace-nowrap"
                              />
                            ),
                            td: ({ node: _node, ...props }) => (
                              <td
                                {...props}
                                className="p-2 border-b border-[var(--border-primary)]"
                              />
                            ),
                            blockquote: ({ node: _node, ...props }) => (
                              <blockquote
                                {...props}
                                className="border-l-4 border-[var(--accent-primary)] pl-4 italic text-[var(--text-muted)] my-3"
                              />
                            ),
                          }}
                        >
                          {msg.content}
                        </ReactMarkdown>
                      </div>
                    </div>
                  </div>
                  <span
                    suppressHydrationWarning
                    className="text-[10px] text-[var(--text-muted)] mt-3 px-1 font-bold uppercase tracking-widest"
                  >
                    {msg.timestamp.toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
              </motion.div>
            ))}
            {isTyping && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex gap-6"
              >
                <div className="w-10 h-10 rounded-[14px] bg-[var(--bg-card)] border border-[var(--border-primary)] flex items-center justify-center shadow-sm">
                  <Bot className="w-5 h-5 text-[var(--text-muted)]" />
                </div>
                <div className="px-7 py-5 rounded-[32px] bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-tl-[4px] flex gap-1.5 shadow-sm">
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--text-muted)] animate-bounce [animation-delay:-0.3s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--text-muted)] animate-bounce [animation-delay:-0.15s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--text-muted)] animate-bounce" />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Input Area */}
      <div className="p-10 bg-[var(--bg-primary)] border-t border-[var(--border-primary)]">
        <div className="max-w-[720px] mx-auto w-full">
          <UnifiedInput
            value={input}
            onChange={setInput}
            onSubmit={handleSend}
            placeholder={`Type a command for ${agent.name}...`}
            leftIconType="paperclip"
            rightButtonType="arrow"
            autoFocus
          />
          <div className="flex items-center justify-center gap-6 mt-6">
            <span className="text-[9px] text-[var(--text-muted)] font-extrabold uppercase tracking-[0.3em]">
              Neural link established
            </span>
            <div className="w-1.5 h-1.5 rounded-full bg-[var(--accent-secondary)] animate-pulse" />
            <span className="text-[9px] text-[var(--text-muted)] font-extrabold uppercase tracking-[0.3em]">
              Privacy mode on
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
