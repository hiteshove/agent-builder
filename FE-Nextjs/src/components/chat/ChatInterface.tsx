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
  ArrowRight,
  Share2,
  ChevronDown,
  Check,
  CheckCircle2,
  Database,
  Link,
  Mail,
  MessageSquare,
  Phone,
  Table,
  FolderOpen,
  Plug,
  HardDrive,
  Github,
  FileText,
  Trello,
  Cloud,
  Workflow,
  Users,
  ListChecks,
  Copy
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import {
  Agent,
  ChatHistoryItem,
  ChatMessageResponse,
  ChatProduct,
  ChatSource,
  ChatSuggestion,
  CreateChatSessionResponse,
  GetChatSessionResponse,
  KnowledgeBaseFile,
} from "@/types/api";
import { cn } from "@/lib/utils";
import { UnifiedInput } from "./UnifiedInput";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useDispatch, useSelector } from "react-redux";
import { addAgent } from "@/store/slices/agentSlice";
import { RootState } from "@/store";
import { KnowledgeBasePickerModal } from "../workflow/KnowledgeBasePickerModal";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api-client";
import { ChatApiError, chatService } from "@/lib/chat-service";
import { MOCK_DATABASE_TABLES } from "@/lib/mock-data/chat";

interface MessageAction {
  label: string;
  value: string;
  type?: 'primary' | 'secondary' | 'danger';
  icon?: React.ElementType;
}

interface Message {
  id: string;
  role: "agent" | "user" | "system";
  content: string;
  timestamp: Date;
  thought?: string;
  attachments?: { file: File; preview: string }[];
  actions?: MessageAction[];
  sources?: ChatSource[];
  products?: ChatProduct[];
  suggestions?: ChatSuggestion[];
  categoryLabel?: string;
  categoryUrl?: string;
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
  enableAiSession?: boolean;
}

const userEmail = process.env.NEXT_PUBLIC_USER_EMAIL || 'shomron.jacob@intelegencia.com';

export const ChatInterface: React.FC<ChatInterfaceProps> = ({
  agent,
  allAgents = [],
  onBack,
  initialMessage,
  onDelete,
  onShare,
  onSwitchAgent,
  isPreview = false,
  enableAiSession = false,
}) => {
  const dispatch = useDispatch();
  const router = useRouter();
  const userAvatarUrl = useSelector((state: RootState) => state.userProfile.avatarUrl);
  const [currentModel, setCurrentModel] = useState(agent.model || "GPT-4o");
  const [messages, setMessages] = useState<Message[]>([]);
  const [chatSuggestions, setChatSuggestions] = useState<ChatSuggestion[]>([]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [expandedAttachments, setExpandedAttachments] = useState<Set<string>>(
    new Set(),
  );
  const hasProcessedInitial = useRef(false);
  const kbFilesLoadedForWorkspaceRef = useRef<string | null>(null);
  const isLoadingKbFilesRef = useRef(false);

  // AI Service chat session
  const [chatSessionId, setChatSessionId] = useState<string | null>(null);
  const chatSessionInitialized = useRef(0);

  // Agent Builder State
  const [buildState, setBuildState] = useState<{
    isActive: boolean;
    step: 'idle' | 'name' | 'role' | 'role_confirm' | 'tone' | 'crm_connector' | 'datasource' | 'db_string' | 'db_table' | 'connector_string' | 'connector_table' | 'output' | 'finished' | 'crawler_url' | 'crawler_website_type' | 'crawler_creating';
    data: Partial<Agent> & { dataSourceType?: string; dbString?: string; dbTable?: string; outputChannel?: string; isDeliveryHandlingAgent?: boolean; isDeliveryNotificationAgent?: boolean; isOutboundCrossSellAgent?: boolean; isCrawlerAgent?: boolean; selectedConnector?: string; agentType?: string; websiteUrl?: string };
  }>({
    isActive: false,
    step: 'idle',
    data: {}
  });

  // Modals
  const [isKBPickerOpen, setIsKBPickerOpen] = useState(false);
  const [kbFiles, setKBFiles] = useState<KnowledgeBaseFile[]>([]);
  const [isTablePickerOpen, setIsTablePickerOpen] = useState(false);
  const [isConnectorPickerOpen, setIsConnectorPickerOpen] = useState(false);
  const [selectedTables, setSelectedTables] = useState<string[]>([]);

  // Get connected connectors from Redux store
  const connectedConnectors = useSelector((state: RootState) => state.connector.connectors.filter(c => c.isConnected));
  const currentWorkspace = useSelector((state: RootState) => state.workspace.currentWorkspace);

  // Icon mapping for connectors
  const connectorIcons: Record<string, React.ElementType> = {
    HardDrive, Github, FileText, MessageSquare, Trello, Cloud, Workflow, Database, Users, ListChecks
  };

  const createdAtLabel = (() => {
    if (!agent.createdAt) return "Unknown";
    const parsed = new Date(agent.createdAt);
    return Number.isNaN(parsed.getTime()) ? "Unknown" : parsed.toLocaleString();
  })();

  const knowledgeModeLabel = (() => {
    const decisionTree = agent.workflowConfig?.logic?.decisionTree?.toLowerCase() ?? "";
    return decisionTree.includes("page index") ? "Page Index" : "RAG";
  })();

  const rawSourceType =
    agent.typeConfig?.sourcesType || agent.workflowConfig?.knowledgeBase?.dataSource || "Not set";
  const sourceTypeLabel =
    rawSourceType === "Not set"
      ? rawSourceType
      : String(rawSourceType)
          .replace(/[_-]+/g, " ")
          .replace(/\s+/g, " ")
          .trim()
          .replace(/\b\w/g, (char) => char.toUpperCase());

  const loadKnowledgeBaseFiles = async () => {
    if (!currentWorkspace?.id) return;
    if (kbFilesLoadedForWorkspaceRef.current === currentWorkspace.id) return;
    if (isLoadingKbFilesRef.current) return;

    isLoadingKbFilesRef.current = true;
    try {
      const response = await api.getKnowledgeBaseFiles(currentWorkspace.id);
      if (response.data) {
        setKBFiles(response.data);
        kbFilesLoadedForWorkspaceRef.current = currentWorkspace.id;
      }
    } finally {
      isLoadingKbFilesRef.current = false;
    }
  };

  // Load KB files only when picker is opened
  useEffect(() => {
    if (currentWorkspace?.id !== kbFilesLoadedForWorkspaceRef.current) {
      kbFilesLoadedForWorkspaceRef.current = null;
      setKBFiles([]);
    }
  }, [currentWorkspace?.id]);

  useEffect(() => {
    if (!isKBPickerOpen) return;
    void loadKnowledgeBaseFiles();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isKBPickerOpen, currentWorkspace?.id]);

  const getFallbackWelcomeMessage = () =>
    `Hello! I'm ${agent.name}. How can I assist you with ${agent.description.toLowerCase()} today?`;

  const createWelcomeMessage = (content: string): Message => ({
    id: `welcome-${agent.id}`,
    role: "agent",
    content,
    timestamp: new Date(),
  });

  const mapChatHistoryItemToMessage = (historyItem: ChatHistoryItem): Message => ({
    id: historyItem.messageId,
    role: historyItem.role === "user" ? "user" : "agent",
    content: historyItem.response,
    timestamp: new Date(historyItem.timestamp),
  });

  const mapChatResponseToMessage = (response: ChatMessageResponse): Message => ({
    // Keep answer text user-friendly: source URLs should live in structured source cards.
    id: response.messageId,
    role: response.role === "user" ? "user" : "agent",
    content: response.response.replace(/https?:\/\/\S+/g, ''),
    timestamp: new Date(response.timestamp),
    thought: response.role === "user" ? undefined : "Analyzing input...",
    sources: response.sources,
    products: response.products,
    suggestions: response.suggestions,
    categoryLabel: response.categoryLabel,
    categoryUrl: response.categoryUrl,
  });

  const applyChatSessionToUi = (
    session: CreateChatSessionResponse | GetChatSessionResponse,
    history?: ChatHistoryItem[],
  ) => {
    const sessionHistory = history ?? ("history" in session ? session.history : []);
    const mappedHistory = sessionHistory.map(mapChatHistoryItemToMessage);
    const initialConversation =
      mappedHistory.length > 0
        ? mappedHistory
        : [createWelcomeMessage(session.welcomeMessage || getFallbackWelcomeMessage())];

    setMessages(initialConversation);
    setChatSuggestions(session.suggestions || []);
  };

  // Initialize AI chat session up to 2 attempts
  useEffect(() => {
    if (!enableAiSession) return;
    if (chatSessionInitialized.current >= 2) return;

    const initSession = async () => {
      chatSessionInitialized.current += 1;
      try {
        const session = await chatService.getOrCreateSession(agent.id);
        setChatSessionId(session.sessionId);

        if (!initialMessage) {
          try {
            const sessionWithHistory = await chatService.getSessionHistory(session.sessionId);
            applyChatSessionToUi(sessionWithHistory, sessionWithHistory.history);
          } catch {
            applyChatSessionToUi(session);
          }
        }
      } catch (err) {
        console.warn(`AI chat session init failed (Attempt ${chatSessionInitialized.current}/2):`, err);
        if (err instanceof ChatApiError && err.status === 403) {
          setMessages([
            createWelcomeMessage(
              "This agent is still preparing its knowledge base. Please try again in a few moments.",
            ),
          ]);
          toast.info("Agent is not ready for chat yet.");
          return;
        }
        if (chatSessionInitialized.current < 2) {
          setTimeout(initSession, 1500);
        } else {
          console.warn('Max chat session init attempts reached, using local fallback processResponse.');
          if (!initialMessage && messages.length === 0) {
            setMessages([createWelcomeMessage(getFallbackWelcomeMessage())]);
          }
        }
      }
    };

    if (chatSessionInitialized.current === 0) {
      initSession();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [agent.id, initialMessage, enableAiSession]);

  const handleAgentCreation = (finalData: typeof buildState.data) => {
    const newAgent: Agent = {
      id: Math.random().toString(36).substring(7),
      name: finalData.name || "New Agent",
      description: finalData.description || "Created via chat",
      role: finalData.role || "Assistant",
      model: "GPT-4o",
      status: "idle",
      type: (finalData.agentType as Agent['type']) || "dashboard",
      tasksCompleted: 0,
      lastActive: "Just now",
      lastActiveTimestamp: Date.now(),
      avatar: `https://api.dicebear.com/7.x/bottts/svg?seed=${finalData.name}`,
      typeConfig: {
        websiteUrl: finalData.websiteUrl,
      },
    };
    dispatch(addAgent(newAgent));
    toast.success("Agent created successfully!");
    return newAgent;
  };

  // Predefined message for delivery handling agent template
  const DELIVERY_HANDLING_PREDEFINED_MESSAGE = "I'm looking to create a delivery handling agent that can connect to my CRM and find out all the products that have been recently ordered by my customers and then check the estimated delivery date. If there is any delay for the delivery date, they need to be notified via email, which is also provided by my customers in their user profile section. This agent should work proactively.";

  // Predefined message for outbound cross-sell agent template
  const OUTBOUND_CROSS_SELL_PREDEFINED_MESSAGE = "I want to create an outbound cross-selling agent based on my customer's purchase history for the last six months and then tries to create an cross-sell more products to them based on what they have purchased before. This agent should be able to call them proactively on their phone (their contact number will be available in their user profile) and ask them if they are interested in buying another product, because that product is similar to what they have purchased back in the days. Please stick to a recommendation engine that we already have on the website to figure out the right cross-selling product matching their purchase history.";

  // Predefined message for crawler agent template
  const CRAWLER_PREDEFINED_MESSAGE = "Hey there, I am trying to create a website crawler that can turn all the information on a given URL into structured information that can then be used to power FAQ on a website. These websites can be multi-pages, different sections, etc. This agent should be smart enough to go through entire pages and collect all the information available and then turn them into usable knowledge.";

  const processResponse = (userInput: string) => {
    const lowerInput = userInput.toLowerCase();

    // Check for delivery handling agent predefined message
    if (!buildState.isActive && userInput === DELIVERY_HANDLING_PREDEFINED_MESSAGE) {
      setBuildState(prev => ({ ...prev, isActive: true, step: 'name', data: { ...prev.data, isDeliveryHandlingAgent: true } }));
      return "Great, let's build this agent. What should I call it?";
    }

    // Check for outbound cross-sell agent predefined message
    if (!buildState.isActive && userInput === OUTBOUND_CROSS_SELL_PREDEFINED_MESSAGE) {
      setBuildState(prev => ({ ...prev, isActive: true, step: 'name', data: { ...prev.data, isOutboundCrossSellAgent: true } }));
      return "Sure, I understand you want to sell more products to your customers based on what they are buying. What should we call this agent?";
    }

    // Check for crawler agent predefined message
    if (!buildState.isActive && userInput === CRAWLER_PREDEFINED_MESSAGE) {
      setBuildState(prev => ({ ...prev, isActive: true, step: 'crawler_url', data: { ...prev.data, isCrawlerAgent: true } }));
      return "I understand you want to create an agent that can crawl a website and convert all the available data into structured usable data. Is this right?";
    }

    // Check for build initiation
    if (!buildState.isActive && lowerInput.includes('i want to build')) {
      if (lowerInput.includes("delivery notification agent")) {
        setBuildState(prev => ({ ...prev, isActive: true, step: 'name', data: { ...prev.data, isDeliveryNotificationAgent: true } }));
        return "Let's build a Delivery Notification Agent. What shall we call this notifier?";
      }
      if (lowerInput.includes("delivery handling agent")) {
        setBuildState(prev => ({ ...prev, isActive: true, step: 'name', data: { ...prev.data, isDeliveryHandlingAgent: true } }));
        return "A new Delivery Handling Agent! What name fits this delivery coordinator?";
      }
      setBuildState(prev => ({ ...prev, isActive: true, step: 'name' }));
      if (lowerInput.includes("warranty reminder agent")) return "Excellent choice. What should we name your warranty reminder assistant?";
      if (lowerInput.includes("customer support")) return "Customer Support agents are essential. What name would you like to give your support rep?";
      return "I can help you build a new agent. What should we name it?";
    }

    if (buildState.isActive) {
      switch (buildState.step) {
        case 'crawler_url':
          // User confirmed, now ask for the URL
          setBuildState(prev => ({ ...prev, step: 'crawler_website_type' }));
          return "Great. To get started, Please provide the URL of the website.";

        case 'crawler_website_type':
          // User has provided the URL, now ask about the website type
          setBuildState(prev => ({ ...prev, step: 'crawler_creating', data: { ...prev.data, websiteUrl: userInput } }));
          return "Great, Can you help me understand what kind of website it is? You can give me whatever information you have, and I will take it from there.";

        case 'crawler_creating': {
          // Auto-create the crawler agent after user describes the website
          const websiteUrl = buildState.data.websiteUrl || 'website';
          const websiteType = userInput;

          // Generate agent name based on URL
          let agentName = 'Website Crawler';
          try {
            const url = new URL(websiteUrl);
            const domain = url.hostname.replace('www.', '').split('.')[0];
            agentName = `${domain.charAt(0).toUpperCase() + domain.slice(1)} Crawler`;
          } catch {
            agentName = 'Website Crawler';
          }

          const finalData = {
            name: agentName,
            description: `Crawl ${websiteUrl} and convert all available information into structured FAQ-ready knowledge. Website type: ${websiteType}`,
            role: `Crawl websites and extract structured data from ${websiteUrl}`,
            tone: 'Professional',
            outputChannel: 'chat' as const,
            websiteUrl: websiteUrl,
            agentType: 'iframe',
          };

          // Create the agent
          const newAgent = handleAgentCreation(finalData);

          // Generate iframe embed code
          const iframeCode = `<iframe
  src="${typeof window !== 'undefined' ? window.location.origin : ''}/share/${newAgent.id}"
  width="100%"
  height="600"
  frameborder="0"
  allow="microphone"
  title="${newAgent.name}"
></iframe>`;

          return {
            content: `Perfect. I was able to search the web and find the website. I will now create the agent that can scrape the data available on all the pages of this website.

**${newAgent.name}** has been created successfully! 🎉

You can embed this agent on your website using the iframe code below:`,
            actions: [
              {
                label: "Copy Embed Code",
                value: `copy_iframe:${iframeCode}`,
                icon: Copy,
                type: "primary" as const
              },
              {
                label: "Go to Agent Dashboard",
                value: `goto_agent:${newAgent.id}`,
                icon: ArrowRight,
                type: "secondary" as const
              }
            ]
          };
        }

        case 'name':
          // Check if this is the delivery handling agent flow
          if (buildState.data.isDeliveryHandlingAgent) {
            setBuildState(prev => ({ ...prev, step: 'role_confirm', data: { ...prev.data, name: userInput } }));
            return "Based on your request, the primary role of this agent is to create delivery handling for any products that have been delayed for delivery. Can you confirm if this is right?";
          }

          // Check if this is the outbound cross-sell agent flow
          if (buildState.data.isOutboundCrossSellAgent) {
            const predefinedRole = "Proactively call customers based on their purchase history and cross-sell similar products using the recommendation engine";
            setBuildState(prev => ({ ...prev, step: 'tone', data: { ...prev.data, name: userInput, description: predefinedRole, role: predefinedRole } }));
            return "How do you want this agent to contact your customers? Should it be friendly, professional, or anything specific?";
          }

          // Check if this is the crawler agent flow
          if (buildState.data.isCrawlerAgent) {
            const predefinedRole = "Crawl websites and convert all available information into structured FAQ-ready knowledge";
            setBuildState(prev => ({ ...prev, step: 'tone', data: { ...prev.data, name: userInput, description: predefinedRole, role: predefinedRole } }));
            return "What tone of voice should the agent use? (e.g., Professional, Witty, Empathetic)";
          }

          setBuildState(prev => ({ ...prev, step: 'role', data: { ...prev.data, name: userInput } }));
          // Contextual role questions
          if (buildState.data.name?.toLowerCase().includes("delivery") || userInput.toLowerCase().includes("delivery")) return "What types of deliveries will it be handling (packages, food, documents)?";
          if (buildState.data.name?.toLowerCase().includes("notification") || userInput.toLowerCase().includes("notification")) return "What channels should it use for notifications (SMS, email, push)?";
          if (buildState.data.name?.toLowerCase().includes("warranty") || userInput.toLowerCase().includes("warranty")) return "What types of products will it be tracking warranties for?";
          if (buildState.data.name?.toLowerCase().includes("support") || userInput.toLowerCase().includes("support")) return "What product or service will it be supporting?";
          if (buildState.data.name?.toLowerCase().includes("crawler") || userInput.toLowerCase().includes("crawler")) return "What types of websites will it be crawling?";
          return "What should be the primary role description?";

        case 'role_confirm':
          // Handle yes/no confirmation for delivery handling agent
          if (lowerInput === 'yes' || lowerInput === 'y' || lowerInput.includes('yes') || lowerInput.includes('correct') || lowerInput.includes('right') || lowerInput.includes('confirm')) {
            let predefinedRole = "";
            if (buildState.data.isDeliveryHandlingAgent) {
              predefinedRole = "Create delivery handling for any products that have been delayed for delivery";
            } else if (buildState.data.isOutboundCrossSellAgent) {
              predefinedRole = "Proactively call customers based on their purchase history and cross-sell similar products using the recommendation engine";
            }
            setBuildState(prev => ({ ...prev, step: 'tone', data: { ...prev.data, description: predefinedRole, role: predefinedRole } }));
            return "What tone of voice should the agent use? (e.g., Professional, Witty, Empathetic)";
          } else if (lowerInput === 'no' || lowerInput === 'n' || lowerInput.includes('no') || lowerInput.includes('wrong') || lowerInput.includes('incorrect')) {
            // If user says no, ask them to provide the role description
            setBuildState(prev => ({ ...prev, step: 'role' }));
            return "I understand. What should be the primary role description for this agent?";
          }
          const confirmQuestion = buildState.data.isDeliveryHandlingAgent
            ? "Please confirm with 'yes' or 'no'. Is the primary role to create delivery handling for any products that have been delayed for delivery?"
            : "Please confirm with 'yes' or 'no'. Is the primary role to proactively call customers based on their purchase history and cross-sell similar products using the recommendation engine?";
          return confirmQuestion;

        case 'role':
          setBuildState(prev => ({ ...prev, step: 'tone', data: { ...prev.data, description: userInput, role: userInput } }));
          return "What tone of voice should the agent use? (e.g., Professional, Witty, Empathetic)";

        case 'tone':
          setBuildState(prev => ({ ...prev, step: buildState.data.isOutboundCrossSellAgent ? 'crm_connector' : 'datasource', data: { ...prev.data, tone: userInput } }));
          if (buildState.data.isOutboundCrossSellAgent) {
            return {
              content: "Great, can you help me with connecting to your CRM so I can track the customer details and purchase history?",
              actions: [
                { label: "Connectors", value: "api", icon: Link, type: "secondary" as const }
              ]
            };
          }
          return {
            content: "Okay. What data source should I connect to?",
            actions: [
              { label: "Knowledge Base", value: "kb", icon: FolderOpen, type: "secondary" as const },
              { label: "Database", value: "db", icon: Database, type: "secondary" as const },
              { label: "Connectors", value: "api", icon: Link, type: "secondary" as const }
            ]
          };

        case 'db_string':
          setBuildState(prev => ({ ...prev, step: 'db_table', data: { ...prev.data, dbString: userInput } }));
          setIsTablePickerOpen(true); // Open table picker immediately
          return "Connecting to database... Please select a table from the list below.";

        case 'connector_string':
          setBuildState(prev => ({ ...prev, step: 'connector_table', data: { ...prev.data, dbString: userInput } }));
          setIsTablePickerOpen(true); // Open table picker immediately for connector
          return "Connecting to connector... Please select a table from the list below.";

        case 'output':
          const updatedData = { ...buildState.data, outputChannel: userInput as 'email' | 'sms' | 'call' };
          setBuildState(prev => ({ ...prev, step: 'finished', data: updatedData }));
          // Trigger creation
          const newAgent = handleAgentCreation(updatedData);
          return {
            content: "Perfect! I'm initializing the agent with these settings... Done!",
            actions: [
              { label: "Go to Agent Dashboard", value: `goto_agent:${newAgent.id}`, icon: ArrowRight, type: "primary" as const }
            ]
          };

        default:
          return `I've noted that. Anything else?`;
      }
    }

    return `As your **${agent.name}**, I've processed your request: "${userInput}".\n\nI'm currently analyzing the context using \`${currentModel}\` to give you the most accurate result.`;
  };

  const handleActionClick = (action: MessageAction) => {
    if (action.value.startsWith('goto_agent:')) {
      const agentId = action.value.split(':')[1];
      router.push(`/agent/${agentId}`);
      return;
    }

    if (action.value.startsWith('copy_iframe:')) {
      const iframeCode = action.value.replace('copy_iframe:', '');
      navigator.clipboard.writeText(iframeCode).then(() => {
        toast.success("Embed code copied to clipboard!");
      }).catch(() => {
        toast.error("Failed to copy embed code");
      });
      return;
    }

    // Add user message for the action
    const userMsg: Message = {
      id: Date.now().toString(),
      role: "user",
      content: `Selected: ${action.label}`,
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, userMsg]);
    setIsTyping(true);

    // Process logic
    setTimeout(() => {
      let response: string | { content: string; actions: MessageAction[] } = "";

      if (buildState.step === 'datasource') {
        if (action.value === 'kb') {
          setIsKBPickerOpen(true);
          response = "Please select files from your Knowledge Base.";
        } else if (action.value === 'db') {
          setBuildState(prev => ({ ...prev, step: 'db_string', data: { ...prev.data, dataSourceType: 'database' } }));
          response = "Please provide the database connection string.";
        } else if (action.value === 'api') {
          // Open connector picker modal
          setIsConnectorPickerOpen(true);
          response = "Please select a connector from the list.";
        }
      } else if (buildState.step === 'crm_connector') {
        if (action.value === 'api') {
          // Open connector picker modal
          setIsConnectorPickerOpen(true);
          response = "Please select a connector from the list.";
        }
      } else if (buildState.step === 'output') {
        const updatedData = { ...buildState.data, outputChannel: action.value as 'email' | 'sms' | 'call' };
        setBuildState(prev => ({ ...prev, step: 'finished', data: updatedData }));

        const delay = Math.floor(Math.random() * 4000) + 1000; // 1-5 seconds

        setTimeout(() => {
          const newAgent = handleAgentCreation(updatedData);
          const agentMsg: Message = {
            id: (Date.now() + 1).toString(),
            role: "agent",
            content: "Perfect! I'm initializing the agent with these settings... Done!",
            actions: [
              { label: "Go to Agent Dashboard", value: `goto_agent:${newAgent.id}`, icon: ArrowRight, type: "primary" as const }
            ],
            timestamp: new Date(),
          };
          setMessages(prev => [...prev, agentMsg]);
          setIsTyping(false);
          // Only send email for Delivery Notification Agent or Delivery Handling Agent
          const isDeliveryAgent = buildState.data.isDeliveryHandlingAgent ||
            buildState.data.isDeliveryNotificationAgent;
          if (isDeliveryAgent) {
            api.sendEmail(userEmail, "Agent initialized successfully", newAgent.name, "Agent Initialization");
          }
        }, delay);
        return;
      }

      if (!response) {
        setIsTyping(false);
        return;
      }

      // Type guard for response
      const messageContent = typeof response === 'string' ? response : (response as { content: string; actions: MessageAction[] }).content;
      const messageActions = typeof response === 'string' ? undefined : (response as { content: string; actions: MessageAction[] }).actions;

      const agentMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: "agent",
        content: messageContent,
        actions: messageActions,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, agentMsg]);
      setIsTyping(false);
    }, 1000);
  };

  const handleKBSelect = (files: KnowledgeBaseFile[]) => {
    setIsKBPickerOpen(false);

    // Handle cancellation or empty selection
    if (!files || files.length === 0) {
      const userMsg: Message = {
        id: Date.now().toString(),
        role: "user",
        content: "Cancelled selection",
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, userMsg]);
      setIsTyping(true);

      setTimeout(() => {
        const agentMsg: Message = {
          id: (Date.now() + 1).toString(),
          role: "agent",
          content: "No files selected. What data source should I connect to instead?",
          actions: [
            { label: "Knowledge Base", value: "kb", icon: FolderOpen, type: "secondary" as const },
            { label: "Database", value: "db", icon: Database, type: "secondary" as const },
            { label: "Connectors", value: "api", icon: Link, type: "secondary" as const }
          ],
          timestamp: new Date(),
        };
        setMessages(prev => [...prev, agentMsg]);
        setIsTyping(false);
        // Reset step to datasource to allow re-selection
        setBuildState(prev => ({ ...prev, step: 'datasource' }));
      }, 1000);
      return;
    }

    const userMsg: Message = {
      id: Date.now().toString(),
      role: "user",
      content: `Selected ${files.length} file(s) from Knowledge Base`,
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, userMsg]);
    setIsTyping(true);

    setTimeout(() => {
      setBuildState(prev => ({ ...prev, step: 'output', data: { ...prev.data, dataSourceType: 'kb' } }));
      const agentMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: "agent",
        content: "How would you like the agent to send updates to the customer?",
        actions: [
          { label: "Email", value: "email", icon: Mail, type: "secondary" as const },
          { label: "Text", value: "text", icon: MessageSquare, type: "secondary" as const },
          { label: "Voice", value: "voice", icon: Phone, type: "secondary" as const }
        ],
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, agentMsg]);
      setIsTyping(false);
    }, 1000);
  };

  const handleTableSelect = (table: string) => {
    setIsTablePickerOpen(false);
    const userMsg: Message = {
      id: Date.now().toString(),
      role: "user",
      content: `Selected table: ${table}`,
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, userMsg]);
    setIsTyping(true);

    setTimeout(() => {
      setBuildState(prev => ({ ...prev, step: 'output', data: { ...prev.data, dbTable: table } }));
      const agentMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: "agent",
        content: "How would you like the agent to send updates to the customer?",
        actions: [
          { label: "Email", value: "email", icon: Mail, type: "secondary" as const },
          { label: "Text", value: "text", icon: MessageSquare, type: "secondary" as const },
          { label: "Voice", value: "voice", icon: Phone, type: "secondary" as const }
        ],
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, agentMsg]);
      setIsTyping(false);
    }, 1000);
  };

  const handleConnectorSelect = (connectorId: string, connectorName: string) => {
    setIsConnectorPickerOpen(false);
    const userMsg: Message = {
      id: Date.now().toString(),
      role: "user",
      content: `Selected connector: ${connectorName}`,
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, userMsg]);
    setIsTyping(true);

    setTimeout(() => {
      // For outbound cross-sell agent, go to datasource selection
      if (buildState.data.isOutboundCrossSellAgent) {
        setBuildState(prev => ({
          ...prev,
          step: 'datasource',
          data: { ...prev.data, dataSourceType: 'connector', selectedConnector: connectorId }
        }));
        const agentMsg: Message = {
          id: (Date.now() + 1).toString(),
          role: "agent",
          content: "Great, Also help me connecting with the database if there is any, so I can pull more information on their purchase history before I can start cross-selling.",
          actions: [
            { label: "Database", value: "db", icon: Database, type: "secondary" as const }
          ],
          timestamp: new Date(),
        };
        setMessages(prev => [...prev, agentMsg]);
        setIsTyping(false);
      } else {
        setBuildState(prev => ({
          ...prev,
          step: 'connector_string',
          data: { ...prev.data, dataSourceType: 'connector', selectedConnector: connectorId }
        }));
        const agentMsg: Message = {
          id: (Date.now() + 1).toString(),
          role: "agent",
          content: `Please provide the connection details for ${connectorName}.`,
          timestamp: new Date(),
        };
        setMessages(prev => [...prev, agentMsg]);
        setIsTyping(false);
      }
    }, 1000);
  };

  const handleConnectorTableSelect = (table: string) => {
    setIsTablePickerOpen(false);
    const userMsg: Message = {
      id: Date.now().toString(),
      role: "user",
      content: `Selected table: ${table}`,
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, userMsg]);
    setIsTyping(true);

    setTimeout(() => {
      setBuildState(prev => ({ ...prev, step: 'output', data: { ...prev.data, dbTable: table } }));
      const agentMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: "agent",
        content: "How would you like the agent to send updates to the customer?",
        actions: [
          { label: "Email", value: "email", icon: Mail, type: "secondary" as const },
          { label: "Text", value: "text", icon: MessageSquare, type: "secondary" as const },
          { label: "Voice", value: "voice", icon: Phone, type: "secondary" as const }
        ],
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, agentMsg]);
      setIsTyping(false);
    }, 1000);
  };

  const handleMultiTableSelectConfirm = () => {
    setIsTablePickerOpen(false);
    setSelectedTables([]);
    const userMsg: Message = {
      id: Date.now().toString(),
      role: "user",
      content: `Selected data sources: ${selectedTables.join(', ')}`,
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, userMsg]);
    setIsTyping(true);

    setTimeout(() => {
      setBuildState(prev => ({ ...prev, step: 'output', data: { ...prev.data, dbTable: selectedTables.join(',') } }));
      const agentMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: "agent",
        content: "How would you like the agent to send updates to the customer?",
        actions: [
          { label: "Email", value: "email", icon: Mail, type: "secondary" as const },
          { label: "Text", value: "text", icon: MessageSquare, type: "secondary" as const },
          { label: "Voice", value: "voice", icon: Phone, type: "secondary" as const }
        ],
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, agentMsg]);
      setIsTyping(false);
    }, 1000);
  };

  const toggleTableSelection = (tableId: string) => {
    setSelectedTables(prev => {
      if (prev.includes(tableId)) {
        return prev.filter(id => id !== tableId);
      } else {
        return [...prev, tableId];
      }
    });
  };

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

      const isDeliveryHandlingRequest = initialMessage === DELIVERY_HANDLING_PREDEFINED_MESSAGE;
      const isOutboundCrossSellRequest = initialMessage === OUTBOUND_CROSS_SELL_PREDEFINED_MESSAGE;
      const isCrawlerRequest = initialMessage === CRAWLER_PREDEFINED_MESSAGE;

      if (isDeliveryHandlingRequest || isOutboundCrossSellRequest || isCrawlerRequest) {
        // Staged animation for Delivery Handling Agent
        // Step 1: Show thinking message first (after initial delay)
        setTimeout(() => {
          setIsTyping(false); // Stop initial typing indicator when thinking appears
          const thinkingMsg: Message = {
            id: (Date.now() + 1).toString(),
            role: "agent",
            content: "", // Empty content initially - will be hidden in render
            thought: "Continuing with that, analyzing user request...",
            timestamp: new Date(),
          };
          setMessages((prev) => [...prev, thinkingMsg]);
        }, 800);

        // Step 2: Update thinking with second thought
        setTimeout(() => {
          setMessages((prev) => {
            const updated = [...prev];
            const lastMsg = updated[updated.length - 1];
            if (lastMsg && lastMsg.role === "agent") {
              lastMsg.thought = "Understanding requirements, preparing response...";
            }
            return updated;
          });
        }, 1800);

        // Step 3: Keep thinking visible and show typing indicator below it
        setTimeout(() => {
          setIsTyping(true); // Show typing bubble below the thinking message
        }, 2800);

        // Step 4: Show the actual response after typing
        setTimeout(() => {
          const response = processResponse(initialMessage);
          setMessages((prev) => {
            const updated = [...prev];
            const lastMsg = updated[updated.length - 1];
            if (lastMsg && lastMsg.role === "agent") {
              lastMsg.content = typeof response === 'string' ? response : response.content;
              lastMsg.actions = typeof response !== 'string' ? response.actions : undefined;
              // Keep the thinking visible with the final response
            }
            return updated;
          });
          setIsTyping(false);
        }, 4000);
      } else {
        // Normal flow for other messages
        setTimeout(() => {
          const response = processResponse(initialMessage);
          const thoughtMessage = "Analyzing user request...";
          const agentMsg: Message = {
            id: (Date.now() + 1).toString(),
            role: "agent",
            content: typeof response === 'string' ? response : response.content,
            actions: typeof response !== 'string' ? response.actions : undefined,
            thought: thoughtMessage,
            timestamp: new Date(),
          };
          setMessages((prev) => [...prev, agentMsg]);
          setIsTyping(false);
        }, 1500);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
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

    // Check if this is the crawler creating step for staged animation
    const isCrawlerCreatingStep = buildState.isActive && buildState.step === 'crawler_creating';

    if (isCrawlerCreatingStep) {
      // Staged animation for crawler agent creation
      // Dynamic delay: 10-20 seconds
      const delay = Math.floor(Math.random() * 10000) + 10000; // 10-20 seconds (10000-20000ms)

      // Step 1: Show thinking message first
      setIsTyping(false);
      const thinkingMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: "agent",
        content: "", // Empty content initially
        thought: "Searching the web and calling the provided URL...",
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, thinkingMsg]);

      // Step 2: Show typing indicator below thinking message for the remaining time
      setTimeout(() => {
        setIsTyping(true);
      }, 1000);

      // Step 3: Show the actual response after delay
      setTimeout(() => {
        const response = processResponse(text);
        setMessages((prev) => {
          const updated = [...prev];
          const lastMsg = updated[updated.length - 1];
          if (lastMsg && lastMsg.role === "agent") {
            lastMsg.content = typeof response === 'string' ? response : response.content;
            lastMsg.actions = typeof response !== 'string' ? response.actions : undefined;
            // Keep the thinking visible with the final response
          }
          return updated;
        });
        setIsTyping(false);
      }, delay);
    } else {
      // Normal flow for other messages
      setIsTyping(true);

      // Try AI service first, fall back to local processResponse
      if (enableAiSession && chatSessionId && !buildState.isActive) {
        (async () => {
          try {
            const chatRes = await chatService.sendMessage(chatSessionId, text);
            const agentMsg = mapChatResponseToMessage(chatRes);
            setMessages((prev) => [...prev, agentMsg]);
            if (chatRes.suggestions) {
              setChatSuggestions(chatRes.suggestions);
            }
            setIsTyping(false);
            return;
          } catch (err) {
            const message =
              err instanceof Error
                ? err.message
                : "Unable to get response right now. Please try again.";
            const errorMessage: Message = {
              id: (Date.now() + 1).toString(),
              role: "system",
              content: message,
              timestamp: new Date(),
            };
            setMessages((prev) => [...prev, errorMessage]);
            toast.error(message);
            setIsTyping(false);
          }
        })();
        return;
      }

      // Fallback: local processResponse
      const delay = 1500;
      setTimeout(() => {
        const response = processResponse(text);
        const agentMsg: Message = {
          id: (Date.now() + 1).toString(),
          role: "agent",
          content: typeof response === 'string' ? response : response.content,
          actions: typeof response !== 'string' ? response.actions : undefined,
          thought: "Analyzing input...",
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, agentMsg]);
        setIsTyping(false);
      }, delay);
    }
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
    agent.name.includes("Agent Builder") || agent.id === "agent-builder";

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
                {/* <div className="w-12 h-12 rounded-2xl bg-[var(--bg-tertiary)] overflow-hidden border border-[var(--border-primary)] p-0.5 relative">
                  <img
                    src={agent.avatar}
                    alt={agent.name}
                    className="w-full h-full object-cover rounded-[14px]"
                  />
                </div> */}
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

      <div className="border-b border-[var(--border-primary)] bg-[var(--bg-card)] px-10 py-3">
        <div className="mx-auto flex max-w-[720px] flex-wrap items-center gap-2 text-xs">
          <span className="rounded-full border border-[var(--border-primary)] px-3 py-1 text-[var(--text-muted)]">
            Created: {createdAtLabel}
          </span>
          <span className="rounded-full border border-[var(--border-primary)] px-3 py-1 text-[var(--text-muted)]">
            Mode: {knowledgeModeLabel}
          </span>
          <span className="rounded-full border border-[var(--border-primary)] px-3 py-1 text-[var(--text-muted)]">
            Source: {sourceTypeLabel}
          </span>
          {agent.typeConfig?.sourcesDetail && (
            <span className="rounded-full border border-[var(--border-primary)] px-3 py-1 text-[var(--text-muted)]">
              Source Detail: {agent.typeConfig.sourcesDetail}
            </span>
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
                    "w-10 h-10 rounded-[14px] flex-shrink-0 flex items-center justify-center border border-[var(--border-primary)] shadow-sm overflow-hidden",
                    msg.role === "user"
                      ? "bg-[var(--accent-primary)] text-[var(--text-inverse)]"
                      : "bg-[var(--bg-card)] text-[var(--text-muted)]",
                  )}
                >
                  {msg.role === "user" ? (
                    userAvatarUrl ? (
                      <img src={userAvatarUrl} alt="User" className="w-full h-full object-cover" />
                    ) : (
                      <User className="w-5 h-5" />
                    )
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

                  {/* Only show content bubble if there is content or attachments or actions */}
                  {(msg.content || (msg.attachments && msg.attachments.length > 0) || (msg.actions && msg.actions.length > 0)) && (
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

                        {msg.sources && msg.sources.length > 0 && (
                          <div className="mt-4 space-y-2">
                            <p className="text-[11px] font-bold uppercase tracking-widest text-[var(--text-muted)]">
                              Sources
                            </p>
                            <div className="flex flex-col gap-2">
                              {msg.sources.map((source) =>
                                source.url ? (
                                  <a
                                    key={`${msg.id}-${source.title}`}
                                    href={source.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center gap-2 rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-tertiary)] px-4 py-3 text-sm text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-primary)]"
                                  >
                                    <Link className="h-4 w-4 text-[var(--accent-primary)]" />
                                    <span className="truncate">{source.title}</span>
                                  </a>
                                ) : (
                                  <div
                                    key={`${msg.id}-${source.title}`}
                                    className="flex items-center gap-2 rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-tertiary)] px-4 py-3 text-sm text-[var(--text-primary)]"
                                  >
                                    <FileText className="h-4 w-4 text-[var(--accent-primary)]" />
                                    <span className="truncate">{source.title}</span>
                                  </div>
                                ),
                              )}
                            </div>
                          </div>
                        )}

                        {msg.products && msg.products.length > 0 && (
                          <div className="mt-4 space-y-3">
                            <div className="flex items-center justify-between gap-3">
                              <p className="text-[11px] font-bold uppercase tracking-widest text-[var(--text-muted)]">
                                {msg.categoryLabel || 'Products'}
                              </p>
                              {msg.categoryUrl && (
                                <a
                                  href={msg.categoryUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-xs font-semibold text-[var(--accent-primary)] hover:underline"
                                >
                                  View all
                                </a>
                              )}
                            </div>
                            <div className="grid gap-3">
                              {msg.products.map((product) => (
                                <a
                                  key={`${msg.id}-${product.url}`}
                                  href={product.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="rounded-[24px] border border-[var(--border-primary)] bg-[var(--bg-tertiary)] p-4 transition-colors hover:bg-[var(--bg-primary)]"
                                >
                                  <div className="flex items-start justify-between gap-4">
                                    <div className="space-y-1">
                                      <p className="text-sm font-semibold text-[var(--text-primary)]">
                                        {product.name}
                                      </p>
                                      <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-[var(--text-muted)]">
                                        {product.brand && <span>Brand: {product.brand}</span>}
                                        {product.partNumber && <span>Part #: {product.partNumber}</span>}
                                        {product.condition && <span>{product.condition}</span>}
                                        {product.warranty && <span>{product.warranty}</span>}
                                      </div>
                                    </div>
                                    <span className="shrink-0 rounded-full bg-[var(--accent-primary)]/10 px-3 py-1 text-sm font-bold text-[var(--accent-primary)]">
                                      {product.price}
                                    </span>
                                  </div>
                                </a>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Render Actions */}
                        {msg.actions && msg.actions.length > 0 && (
                          <div className="mt-4 flex flex-wrap gap-2">
                            {msg.actions.map((action, idx) => (
                              <button
                                key={idx}
                                onClick={() => handleActionClick(action)}
                                className={cn(
                                  "flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all hover:-translate-y-0.5 active:scale-95",
                                  action.type === 'primary'
                                    ? "bg-[var(--accent-primary)] text-[var(--text-inverse)] shadow-lg shadow-[var(--accent-primary)]/20"
                                    : "bg-[var(--bg-tertiary)] text-[var(--text-primary)] border border-[var(--border-primary)] hover:bg-[var(--bg-primary)]"
                                )}
                              >
                                {action.icon && <action.icon className="w-4 h-4" />}
                                {action.label}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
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
          {chatSuggestions.length > 0 && !buildState.isActive && (
            <div className="mb-4 flex flex-wrap gap-2">
              {chatSuggestions.map((suggestion) => (
                <button
                  key={suggestion.id}
                  onClick={() => handleSend(suggestion.text, [])}
                  className="rounded-full border border-[var(--border-primary)] bg-[var(--bg-card)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-tertiary)]"
                >
                  {suggestion.text}
                </button>
              ))}
            </div>
          )}
          <UnifiedInput
            value={input}
            onChange={setInput}
            onSubmit={handleSend}
            placeholder={`Type a command for ${agent.name}...`}
            leftIconType="paperclip"
            rightButtonType="arrow"
            autoFocus={true}
          />

        </div>
      </div>

      {/* Knowledge Base Picker Modal */}
      <KnowledgeBasePickerModal
        isOpen={isKBPickerOpen}
        onClose={() => setIsKBPickerOpen(false)}
        onSelect={(files) => handleKBSelect(files)}
        files={kbFiles}
        initialSelected={[]}
      />

      {/* Connector Picker Dialog */}
      <Dialog open={isConnectorPickerOpen} onOpenChange={setIsConnectorPickerOpen}>
        <DialogContent className="sm:max-w-[500px] bg-[var(--bg-card)] border-[var(--border-primary)]">
          <DialogHeader>
            <DialogTitle className="text-[var(--text-primary)]">Select a Connector</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <p className="text-sm text-[var(--text-muted)]">
              Choose a connected connector to use as a data source.
            </p>
            <div className="flex flex-col gap-2 max-h-[300px] overflow-y-auto">
              {connectedConnectors.length > 0 ? (
                connectedConnectors.map((connector) => {
                  const IconComponent = connectorIcons[connector.icon] || Plug;
                  return (
                    <button
                      key={connector.id}
                      onClick={() => handleConnectorSelect(connector.id, connector.name)}
                      className="flex items-center gap-3 w-full p-3 rounded-xl border border-[var(--border-primary)] hover:bg-[var(--bg-tertiary)] transition-all text-left"
                    >
                      <div className="w-10 h-10 rounded-lg bg-[var(--bg-tertiary)] flex items-center justify-center border border-[var(--border-primary)]">
                        <IconComponent className="w-5 h-5 text-[var(--accent-primary)]" />
                      </div>
                      <div className="flex flex-col">
                        <span className="text-sm font-semibold text-[var(--text-primary)]">{connector.name}</span>
                        <span className="text-xs text-[var(--text-muted)]">{connector.description}</span>
                      </div>
                      <div className="ml-auto">
                        <span className="text-xs px-2 py-1 rounded-full bg-green-100 text-green-700">Connected</span>
                      </div>
                    </button>
                  );
                })
              ) : (
                <div className="text-center py-8">
                  <Plug className="w-12 h-12 mx-auto mb-4 text-[var(--text-muted)]" />
                  <p className="text-sm text-[var(--text-muted)]">No connectors connected.</p>
                  <p className="text-xs text-[var(--text-muted)] mt-1">Go to Settings → Connectors to add one.</p>
                </div>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Database/Connector Table Picker Dialog */}
      <Dialog open={isTablePickerOpen} onOpenChange={(open) => { if (!open) { setIsTablePickerOpen(false); setSelectedTables([]); } }}>
        <DialogContent className="sm:max-w-[500px] bg-[var(--bg-card)] border-[var(--border-primary)]">
          <DialogHeader>
            <DialogTitle className="text-[var(--text-primary)]">
              {buildState.data.isOutboundCrossSellAgent ? "Select Data Sources" : "Select Table"}
            </DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <p className="text-sm text-[var(--text-muted)]">
              {buildState.data.isOutboundCrossSellAgent
                ? "Choose the data sources to connect for cross-selling. You can select multiple options."
                : "Select a table from the database."}
            </p>
            <div className="flex flex-col gap-2">
              {(buildState.data.isOutboundCrossSellAgent
                ? [
                  { id: 'users', name: 'User', description: 'Customer profiles and contact information', icon: Users },
                  { id: 'purchase_history', name: 'Purchase History', description: 'Customer order history and transactions', icon: ListChecks }
                ]
                : MOCK_DATABASE_TABLES.map((table) => ({
                  id: table,
                  name: table.charAt(0).toUpperCase() + table.slice(1),
                  description: `Table: ${table}`,
                  icon: Table
                }))
              ).map((item) => {
                const IconComponent = item.icon;
                const isSelected = selectedTables.includes(item.id);
                const isMultiSelect = buildState.data.isOutboundCrossSellAgent;

                return (
                  <button
                    key={item.id}
                    onClick={() => isMultiSelect ? toggleTableSelection(item.id) : (buildState.step === 'connector_table' ? handleConnectorTableSelect(item.id) : handleTableSelect(item.id))}
                    className={cn(
                      "flex items-center gap-3 w-full p-3 rounded-xl border transition-all text-left",
                      isSelected ? "bg-[var(--accent-primary)]/10 border-[var(--accent-primary)]" : "border-[var(--border-primary)] hover:bg-[var(--bg-tertiary)]"
                    )}
                  >
                    {isMultiSelect && (
                      <div className={cn(
                        "w-5 h-5 rounded-md border flex items-center justify-center transition-all",
                        isSelected ? "bg-[var(--accent-primary)] border-[var(--accent-primary)]" : "border-[var(--border-primary)]"
                      )}>
                        {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-white" />}
                      </div>
                    )}
                    <div className="w-10 h-10 rounded-lg bg-[var(--bg-tertiary)] flex items-center justify-center border border-[var(--border-primary)]">
                      <IconComponent className={cn("w-5 h-5", isSelected ? "text-[var(--accent-primary)]" : "text-[var(--accent-primary)]")} />
                    </div>
                    <div className="flex flex-col flex-1">
                      <span className={cn("text-sm font-semibold", isSelected ? "text-[var(--accent-primary)]" : "text-[var(--text-primary)]")}>{item.name}</span>
                      <span className="text-xs text-[var(--text-muted)]">{item.description}</span>
                    </div>
                  </button>
                );
              })}
            </div>
            {buildState.data.isOutboundCrossSellAgent && selectedTables.length > 0 && (
              <div className="pt-2 border-t border-[var(--border-primary)]">
                <button
                  onClick={handleMultiTableSelectConfirm}
                  className="w-full py-3 px-4 rounded-xl bg-[var(--accent-primary)] text-[var(--text-inverse)] font-semibold hover:opacity-90 transition-all flex items-center justify-center gap-2"
                >
                  <Check className="w-4 h-4" />
                  Confirm Selection ({selectedTables.length})
                </button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
