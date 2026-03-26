import React, { useState } from 'react';
import {
  Plus,
  ArrowRight,
  User,
  Search,
  Headset,
  Code2,
  ChartLine,
  ScanEye,
  PackageCheck,
  FileText,
  Sparkles,
  Command,
  AudioLines,
  FileUp,
  Brain,
  Lightbulb,
  Ellipsis,
  ChevronRight,
  Truck,
  Bell,
  Target,
  Globe,
  type LucideIcon,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '@/lib/utils';
import type { Agent } from '@/types/api';
import { UnifiedInput } from './UnifiedInput';
import { toast } from 'sonner';

interface MinimalistHomeProps {
  onSearch: (query: string) => void;
  onNewAgent: () => void;
  onSelectAgent?: (agent: Agent) => void;
  onMoreClick?: () => void; // Added prop for navigation
  templates?: AgentTemplateChip[];
  userName?: string;
  recentAgents?: Agent[];
  highlightedAgentId?: string | null;
}

export interface AgentTemplateChip {
  id: string;
  title: string;
  icon?: string;
  iconBackgroundColor?: string;
  prompt?: string;
}

interface ChipItem {
  id: string;
  title: string;
  iconBackgroundColor?: string;
  prompt?: string;
  icon: LucideIcon;
  bg: string;
  color: string;
  agent?: Agent;
}

const API_ICON_MAP: Record<string, LucideIcon> = {
  'code-2': Code2,
  'file-text': FileText,
  globe: Globe,
  headset: Headset,
  'package-check': PackageCheck,
  truck: Truck,
  search: Search,
  target: Target,
  'chart-line': ChartLine,
  sparkles: Sparkles,
  'scan-eye': ScanEye,
};

const CHIP_STYLES: Array<Pick<ChipItem, 'icon' | 'bg' | 'color'>> = [
  { icon: Bell, bg: 'bg-emerald-500/10', color: 'text-emerald-500' },
  { icon: Truck, bg: 'bg-orange-500/10', color: 'text-orange-500' },
  { icon: Globe, bg: 'bg-violet-500/10', color: 'text-violet-500' },
  { icon: User, bg: 'bg-blue-500/10', color: 'text-blue-500' },
  { icon: Target, bg: 'bg-emerald-500/10', color: 'text-emerald-500' },
  { icon: FileText, bg: 'bg-orange-500/10', color: 'text-orange-500' },
  { icon: Plus, bg: 'bg-violet-500/10', color: 'text-violet-500' },
  { icon: Command, bg: 'bg-zinc-500/10', color: 'text-zinc-500' },
  { icon: Brain, bg: 'bg-indigo-500/10', color: 'text-indigo-500' },
  { icon: Sparkles, bg: 'bg-amber-500/10', color: 'text-amber-500' },
  { icon: Lightbulb, bg: 'bg-rose-500/10', color: 'text-rose-500' },
  { icon: AudioLines, bg: 'bg-sky-500/10', color: 'text-sky-500' },
  { icon: FileUp, bg: 'bg-slate-500/10', color: 'text-slate-500' },
];

export const MinimalistHome: React.FC<MinimalistHomeProps> = ({
  onSearch,
  onNewAgent,
  onSelectAgent,
  onMoreClick,
  templates = [],
  userName = "Payal",
}) => {
  const [query, setQuery] = useState('');
  const [isFabHovered, setIsFabHovered] = useState(false);

  const getFirstName = (name?: string) => {
    if (!name) return '';
    const trimmed = name.trim();
    if (!trimmed) return '';

    const parts = trimmed.split(/[\s._-]+/).filter(Boolean);
    return parts[0] ?? '';
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  };

  const firstName = getFirstName(userName) || userName.trim() || 'there';

  // ONLY use API-provided templates, never fall back to hardcoded defaults
  const cloudItems = (templates && templates.length > 0)
    ? templates
        .slice(0, 11)
        .map((template, index) => {
          const style = CHIP_STYLES[index % CHIP_STYLES.length];
          const iconKey = (template.icon || '').trim().toLowerCase();
          const icon = API_ICON_MAP[iconKey] || style.icon;
          const iconBackgroundColor = (template.iconBackgroundColor || '').trim();

          return {
            id: template.id,
            title: template.title,
            prompt: template.prompt,
            iconBackgroundColor: iconBackgroundColor || undefined,
            ...style,
            icon,
          };
        })
    : []; // Empty array if no templates provided

  return (
    <div className="flex-1 flex flex-col bg-[var(--bg-primary)] items-center justify-center p-8 relative overflow-hidden">
      {/* Subtle Rainbow Aurora Background */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-0 opacity-40">
        <motion.div
          animate={{
            rotate: [0, 360],
          }}
          transition={{ duration: 60, repeat: Infinity, ease: "linear" }}
          className="absolute inset-[-50%] opacity-[0.05] bg-[conic-gradient(from_0deg,red,orange,yellow,green,blue,indigo,violet,red)] blur-[120px]"
        />
        <motion.div
          animate={{
            x: ['-20%', '20%', '-20%'],
            opacity: [0.08, 0.12, 0.08],
          }}
          transition={{ duration: 25, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-[-10%] left-0 w-[120%] h-[60%] bg-gradient-to-r from-transparent via-emerald-300/30 to-transparent blur-[100px]"
        />
        <motion.div
          animate={{
            x: ['20%', '-20%', '20%'],
            opacity: [0.06, 0.1, 0.06],
          }}
          transition={{ duration: 30, repeat: Infinity, ease: "easeInOut" }}
          className="absolute bottom-[-10%] left-0 w-[120%] h-[60%] bg-gradient-to-r from-transparent via-indigo-300/20 to-transparent blur-[120px]"
        />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full flex flex-col items-center z-10"
      >
        {/* Greeting */}
        <div className="text-center mb-12 max-w-4xl w-full">
          <h1 className="text-5xl font-bold tracking-tight text-[var(--text-primary)] mb-4 capitalize">
            {getGreeting()}, {firstName}.
          </h1>
          <p className="text-[var(--text-muted)] text-xl font-medium">
            How can I help you today?
          </p>
        </div>

        {/* Search Box */}
        <div className="w-full max-w-2xl mb-16 relative z-20">
          <UnifiedInput
            value={query}
            onChange={setQuery}
            onSubmit={() => {
              if (query.trim()) {
                onSearch(query);
              } else {
                toast.error("Please enter a prompt");
              }
            }}
            placeholder="What should we build today?"
            leftIconType="plus"
            rightButtonType="wave"
            autoFocus
          />
        </div>

        {/* Floating Tags Cloud (Refined) */}
        <div className="w-full flex flex-wrap justify-center gap-3 px-10">
          <AnimatePresence>
            {cloudItems.map((item, i) => (
              <Chip key={item.id + i} item={item} onSelectAgent={onSelectAgent} onSearch={onSearch} />
            ))}
            <MoreChip onClick={onMoreClick} />
          </AnimatePresence>
        </div>
      </motion.div>

      {/* Floating Action Button (FAB) */}
      <motion.button
        onMouseEnter={() => setIsFabHovered(true)}
        onMouseLeave={() => setIsFabHovered(false)}
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{
          opacity: 1,
          scale: 1,
          width: isFabHovered ? '240px' : '64px', // Fixed width for smoother transition
        }}
        transition={{
          type: "spring",
          stiffness: 260,
          damping: 20,
          opacity: { duration: 0.2 }
        }}
        whileHover={{ y: -4, backgroundColor: '#1a1a24' }}
        whileTap={{ scale: 0.95 }}
        onClick={onNewAgent}
        className="absolute bottom-10 right-10 h-16 bg-[var(--accent-primary)] text-[var(--text-inverse)] rounded-full flex items-center justify-center shadow-2xl shadow-[var(--shadow-color)] z-50 transition-colors duration-300 px-4 overflow-hidden"
      >
        <div className="flex items-center justify-center gap-3 whitespace-nowrap w-full">
          <Plus className={cn("w-7 h-7 shrink-0 transition-transform duration-500 ease-out", isFabHovered && "rotate-90")} />
          <AnimatePresence initial={false}>
            {isFabHovered && (
              <motion.span
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                className="text-[15px] font-bold"
              >
                Create New Agent
              </motion.span>
            )}
          </AnimatePresence>
        </div>
      </motion.button>
    </div>
  );
};

// Predefined message for delivery handling agent template
const DELIVERY_HANDLING_PREDEFINED_MESSAGE = "I'm looking to create a delivery handling agent that can connect to my CRM and find out all the products that have been recently ordered by my customers and then check the estimated delivery date. If there is any delay for the delivery date, they need to be notified via email, which is also provided by my customers in their user profile section. This agent should work proactively.";

// Predefined message for outbound cross-sell agent template
const OUTBOUND_CROSS_SELL_PREDEFINED_MESSAGE = "I want to create an outbound cross-selling agent based on my customer's purchase history for the last six months and then tries to create an cross-sell more products to them based on what they have purchased before. This agent should be able to call them proactively on their phone (their contact number will be available in their user profile) and ask them if they are interested in buying another product, because that product is similar to what they have purchased back in the days. Please stick to a recommendation engine that we already have on the website to figure out the right cross-selling product matching their purchase history.";

// Predefined message for crawler agent template
const CRAWLER_PREDEFINED_MESSAGE = "Hey there, I am trying to create a website crawler that can turn all the information on a given URL into structured information that can then be used to power FAQ on a website. These websites can be multi-pages, different sections, etc. This agent should be smart enough to go through entire pages and collect all the information available and then turn them into usable knowledge.";

// Helper components to keep the code clean
const Chip = ({ item, onSelectAgent, onSearch }: { item: ChipItem, onSelectAgent?: (agent: Agent) => void, onSearch: (q: string) => void }) => {
  const handleClick = () => {
    if (item.agent) {
      onSelectAgent?.(item.agent);
    } else if (item.prompt) {
      onSearch(item.prompt);
    } else if (item.title === 'Delivery Handling Agent') {
      // Send predefined message for Delivery Handling Agent
      onSearch(DELIVERY_HANDLING_PREDEFINED_MESSAGE);
    } else if (item.title === 'Outbound Cross-sell Agent') {
      // Send predefined message for Outbound Cross-sell Agent
      onSearch(OUTBOUND_CROSS_SELL_PREDEFINED_MESSAGE);
    } else if (item.title === 'Crawler') {
      // Send predefined message for Crawler Agent
      onSearch(CRAWLER_PREDEFINED_MESSAGE);
    } else {
      onSearch(`Hey, I want to build the "${item.title}" AI agent`);
    }
  };

  return (
  <motion.button
    initial={{ opacity: 0, scale: 0.9 }}
    animate={{ opacity: 1, scale: 1 }}
    whileHover={{ y: -3, scale: 1.02 }}
    whileTap={{ scale: 0.98 }}
    onClick={handleClick}
    className="flex items-center gap-3 p-1.5 pr-6 rounded-full border border-[var(--border-primary)] bg-[var(--bg-card)] hover:bg-[var(--bg-tertiary)] hover:border-[var(--border-secondary)] transition-all duration-300 group shadow-sm"
  >
    <div
      className={cn(
        "w-9 h-9 rounded-full flex items-center justify-center transition-transform group-hover:scale-110 shrink-0",
        item.iconBackgroundColor ? undefined : item.bg,
      )}
      style={item.iconBackgroundColor ? { backgroundColor: item.iconBackgroundColor } : undefined}
    >
      <item.icon className={cn("w-4.5 h-4.5", item.color)} />
    </div>
    <span className="text-[14px] font-semibold text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] whitespace-nowrap">
      {item.title}
    </span>
    <ChevronRight className="w-3.5 h-3.5 text-[var(--text-muted)] group-hover:text-[var(--text-primary)] transition-colors shrink-0" />
  </motion.button>
  );
};

const MoreChip = ({ onClick }: { onClick?: () => void }) => (
  <motion.button
    initial={{ opacity: 0, scale: 0.9 }}
    animate={{ opacity: 1, scale: 1 }}
    whileHover={{ y: -3, scale: 1.02 }}
    whileTap={{ scale: 0.98 }}
    onClick={onClick}
    className="flex items-center gap-3 p-1.5 pr-6 rounded-full border border-[var(--border-primary)] bg-[var(--bg-tertiary)]/50 hover:bg-[var(--bg-tertiary)] hover:border-[var(--border-secondary)] transition-all duration-300 group shadow-sm"
  >
    <div className="w-9 h-9 rounded-full bg-[var(--bg-tertiary)] flex items-center justify-center transition-transform group-hover:scale-110 shrink-0">
      <Ellipsis className="w-4.5 h-4.5 text-[var(--text-muted)]" />
    </div>
    <span className="text-[14px] font-semibold text-[var(--text-muted)] group-hover:text-[var(--text-primary)] whitespace-nowrap">
      More...
    </span>
    <ArrowRight className="w-3.5 h-3.5 text-[var(--text-muted)] group-hover:text-[var(--text-primary)] transition-colors shrink-0" />
  </motion.button>
);