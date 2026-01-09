import React, { useState } from 'react';
import { Search, Funnel, ArrowUpDown, Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'motion/react';

interface DashboardSearchProps {
  value: string;
  onChange: (value: string) => void;
  onFilterClick?: () => void;
  sortBy?: string;
  onSortChange?: (value: any) => void;
  placeholder?: string;
  className?: string;
}

const SORT_OPTIONS = [
  { label: 'Name', value: 'name' },
  { label: 'Tasks completed', value: 'tasks' },
  { label: 'Recent activity', value: 'recent' }
];

export const DashboardSearch: React.FC<DashboardSearchProps> = ({
  value,
  onChange,
  onFilterClick,
  sortBy,
  onSortChange,
  placeholder = "Search agents...",
  className,
}) => {
  const [isSortHovered, setIsSortHovered] = useState(false);

  return (
    <div className={cn(
      "group relative flex items-center w-full bg-white rounded-full border border-black/[0.06] shadow-[0_4px_20px_rgba(0,0,0,0.03)] transition-all duration-300 h-[48px] px-2",
      "focus-within:border-black/10 focus-within:shadow-[0_8px_30px_rgba(0,0,0,0.05)]",
      className
    )}>
      <div className="flex-1 flex items-center pl-4">
        <Search className="w-4 h-4 text-zinc-400 group-focus-within:text-black transition-colors shrink-0" />
        <input 
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full h-full bg-transparent border-none focus:outline-none text-zinc-800 placeholder:text-zinc-300 text-[14px] font-medium ml-3"
        />
      </div>
      
      <div className="flex items-center gap-1 mr-1">
        <div 
          className="relative"
          onMouseEnter={() => setIsSortHovered(true)}
          onMouseLeave={() => setIsSortHovered(false)}
        >
          <button 
            className={cn(
              "flex items-center justify-center gap-2 px-3 h-[38px] rounded-full bg-transparent border-none text-[13px] font-medium transition-all active:scale-95 shrink-0 hover:bg-black/[0.03]",
              sortBy ? "text-indigo-600" : "text-zinc-500 hover:text-black"
            )}
          >
            <ArrowUpDown className={cn("w-4 h-4 stroke-[1.5px]", sortBy && "text-indigo-600")} />
            <span>Sort</span>
            {sortBy && (
              <div className="w-1 h-1 rounded-full bg-indigo-600 ml-0.5" />
            )}
          </button>

          <AnimatePresence>
            {isSortHovered && (
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.95 }}
                transition={{ type: "spring", stiffness: 400, damping: 25 }}
                className="absolute right-0 top-full mt-2 w-48 bg-white rounded-2xl shadow-2xl shadow-black/10 border border-zinc-100 p-1.5 z-50 overflow-hidden"
              >
                {SORT_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    onClick={() => onSortChange?.(option.value)}
                    className={cn(
                      "w-full flex items-center justify-between px-3 py-2 rounded-xl text-[13px] font-medium transition-colors",
                      sortBy === option.value 
                        ? "bg-indigo-50 text-indigo-700" 
                        : "text-zinc-600 hover:bg-zinc-50 hover:text-black"
                    )}
                  >
                    <span>{option.label}</span>
                    {sortBy === option.value && (
                      <Check className="w-3.5 h-3.5" />
                    )}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <button 
          onClick={onFilterClick}
          className="flex items-center justify-center gap-2 px-3 h-[38px] rounded-full bg-transparent border-none text-[13px] font-medium text-zinc-500 hover:text-black hover:bg-black/[0.03] transition-all active:scale-95 shrink-0"
        >
          <Funnel className="w-4 h-4 stroke-[1.5px]" />
          <span>Filter</span>
        </button>
      </div>
    </div>
  );
};