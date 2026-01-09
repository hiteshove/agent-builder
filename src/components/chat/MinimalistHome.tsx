import React, { useState } from 'react';
import {
  Plus,
  ArrowRight,
  User,
  LayoutGrid,
  Mic,
  FileText,
  Sparkles,
  Command,
  AudioLines,
  FileUp,
  ImagePlus,
  Brain,
  Lightbulb,
  Ellipsis,
  ChevronRight,
  Orbit
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import type { Agent } from '@/types/api';
import { UnifiedInput } from './UnifiedInput';
import { toast } from 'sonner';

interface MinimalistHomeProps {
  onSearch: (query: string) => void;
  onNewAgent: () => void;
  onSelectAgent?: (agent: Agent) => void;
  onMoreClick?: () => void; // Added prop for navigation
  userName?: string;
  recentAgents?: Agent[];
  highlightedAgentId?: string | null;
}

export const MinimalistHome: React.FC<MinimalistHomeProps> = ({
  onSearch,
  onNewAgent,
  onSelectAgent,
  onMoreClick,
  userName = "Payal",
  recentAgents = [],
  highlightedAgentId = null
}) => {
  const [query, setQuery] = useState('');
  const [isFabHovered, setIsFabHovered] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  };

  const templates = [
    { title: 'Market Analyzer', icon: LayoutGrid, bg: 'bg-emerald-500/10', color: 'text-emerald-500' },
    { title: 'Content Strategist', icon: FileText, bg: 'bg-orange-500/10', color: 'text-orange-500' },
    { title: 'Code Reviewer Pro', icon: Plus, bg: 'bg-violet-500/10', color: 'text-violet-500' },
    { title: 'Customer Support', icon: User, bg: 'bg-blue-500/10', color: 'text-blue-500' },
    { title: 'Data Analyst', icon: LayoutGrid, bg: 'bg-emerald-500/10', color: 'text-emerald-500' },
    { title: 'Content Writer', icon: FileText, bg: 'bg-orange-500/10', color: 'text-orange-500' },
    { title: 'Sales Agent', icon: Plus, bg: 'bg-violet-500/10', color: 'text-violet-500' },
    { title: 'Code Reviewer', icon: Command, bg: 'bg-zinc-500/10', color: 'text-zinc-500' },
    { title: 'Market Researcher', icon: Brain, bg: 'bg-indigo-500/10', color: 'text-indigo-500' },
    { title: 'SEO Strategist', icon: Sparkles, bg: 'bg-amber-500/10', color: 'text-amber-500' },
    { title: 'UX Auditor', icon: Lightbulb, bg: 'bg-rose-500/10', color: 'text-rose-500' },
    { title: 'Social Media Manager', icon: AudioLines, bg: 'bg-sky-500/10', color: 'text-sky-500' },
    { title: 'Legal Assistant', icon: FileUp, bg: 'bg-slate-500/10', color: 'text-slate-500' },
  ];

  // Helper to map agent to template-like style
  const getAgentStyle = (index: number, agentId?: string) => {
    const isHighlighted = agentId === highlightedAgentId;

    if (isHighlighted) {
      return { icon: User, bg: 'bg-[#EBF3FF]', color: 'text-[#2563EB]' };
    }

    const styles = [
      { icon: LayoutGrid, bg: 'bg-[#ECFDF5]', color: 'text-[#059669]' },
      { icon: FileText, bg: 'bg-[#FFF7ED]', color: 'text-[#EA580C]' },
      { icon: Plus, bg: 'bg-[#F5F3FF]', color: 'text-[#7C3AED]' },
      { icon: Command, bg: 'bg-[#F4F4F5]', color: 'text-[#52525B]' },
      { icon: Brain, bg: 'bg-[#EEF2FF]', color: 'text-[#4F46E5]' },
      { icon: Sparkles, bg: 'bg-[#FFFBEB]', color: 'text-[#D97706]' },
      { icon: Lightbulb, bg: 'bg-[#FFF1F2]', color: 'text-[#E11D48]' },
      { icon: AudioLines, bg: 'bg-[#F0F9FF]', color: 'text-[#0284C7]' },
      { icon: FileUp, bg: 'bg-[#F8FAFC]', color: 'text-[#475569]' },
    ];
    return styles[index % styles.length];
  };

  // Combine recent agents with templates for a richer cloud
  const cloudItems = [
    ...recentAgents.map((agent, i) => ({
      title: agent.name,
      id: agent.id,
      agent: agent,
      ...getAgentStyle(i, agent.id),
    })),
    ...templates.map((t, i) => ({ ...t, id: `template-${i}` }))
  ].slice(0, 11); // 11 items + 1 "More" chip = 12 items

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      onSearch(query);
    }
  };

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
          <h1 className="text-5xl font-bold tracking-tight text-[var(--text-primary)] mb-4">
            {getGreeting()}, {userName}.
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
            placeholder="Search or ask anything..."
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

// Helper components to keep the code clean
const Chip = ({ item, onSelectAgent, onSearch }: { item: any, onSelectAgent?: (agent: Agent) => void, onSearch: (q: string) => void }) => (
  <motion.button
    initial={{ opacity: 0, scale: 0.9 }}
    animate={{ opacity: 1, scale: 1 }}
    whileHover={{ y: -3, scale: 1.02 }}
    whileTap={{ scale: 0.98 }}
    onClick={() => item.agent ? onSelectAgent?.(item.agent) : onSearch(item.title)}
    className="flex items-center gap-3 p-1.5 pr-6 rounded-full border border-[var(--border-primary)] bg-[var(--bg-card)] hover:bg-[var(--bg-tertiary)] hover:border-[var(--border-secondary)] transition-all duration-300 group shadow-sm"
  >
    <div className={cn("w-9 h-9 rounded-full flex items-center justify-center transition-transform group-hover:scale-110 shrink-0", item.bg)}>
      <item.icon className={cn("w-4.5 h-4.5", item.color)} />
    </div>
    <span className="text-[14px] font-semibold text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] whitespace-nowrap">
      {item.title}
    </span>
    <ChevronRight className="w-3.5 h-3.5 text-[var(--text-muted)] group-hover:text-[var(--text-primary)] transition-colors shrink-0" />
  </motion.button>
);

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