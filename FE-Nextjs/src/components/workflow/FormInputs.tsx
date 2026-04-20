'use client';

import React, { useRef, useState } from 'react';
import { ChevronDown, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '@/lib/utils';

interface PremiumFieldInputProps {
    field: string;
    value: string;
    onChange: (v: string) => void;
    onEnter?: () => void;
    placeholder?: string;
}

export const PremiumFieldInput: React.FC<PremiumFieldInputProps> = ({
    field,
    value,
    onChange,
    onEnter,
    placeholder,
}) => {
    return (
        <div className={cn(
            "w-full bg-[#F9FAFB] rounded-[12px] border border-black/[0.02] flex items-center h-[48px] px-6 transition-all duration-300",
            "focus-within:bg-white focus-within:border-black/5 focus-within:shadow-[0_10px_30px_rgba(0,0,0,0.04)]"
        )}>
            <input
                type="text"
                placeholder={placeholder || field}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                onKeyDown={(e) => {
                    if (e.key === 'Enter' && onEnter) onEnter();
                }}
                className="w-full bg-transparent border-none focus:outline-none text-zinc-900 font-medium tracking-tight text-[15px] placeholder:text-[14px] placeholder:text-zinc-400 placeholder:font-normal"
            />
        </div>
    );
};

interface PremiumDropdownProps {
    field: string;
    value: string;
    onChange: (v: string) => void;
    options: string[];
    placeholder?: string;
}
export const PremiumDropdown: React.FC<PremiumDropdownProps> = ({
    field,
    value,
    onChange,
    options,
    placeholder,
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const [openUpwards, setOpenUpwards] = useState(false);
    const buttonRef = useRef<HTMLButtonElement>(null);

    const handleToggle = () => {
        if (buttonRef.current) {
            const rect = buttonRef.current.getBoundingClientRect();
            const spaceBelow = window.innerHeight - rect.bottom;
            const spaceAbove = rect.top;

            // dropdown height approx 200px
            setOpenUpwards(spaceBelow < 200 && spaceAbove > spaceBelow);
        }
        setIsOpen((prev) => !prev);
    };

    return (
        <div className="relative w-full">
            <button
                ref={buttonRef}
                type="button"
                onClick={handleToggle}
                className={cn(
                    "w-full bg-[#F9FAFB] rounded-[12px] border border-black/[0.02] flex items-center justify-between h-[48px] px-6 transition-all duration-300",
                    "hover:bg-white hover:border-black/5 hover:shadow-[0_10px_30px_rgba(0,0,0,0.04)]",
                    isOpen && "bg-white border-black/5 shadow-[0_10px_30px_rgba(0,0,0,0.04)]"
                )}
            >
                <span className={cn(
                    "text-[15px] tracking-tight",
                    value ? "text-zinc-900 font-medium" : "text-zinc-400 font-normal text-[14px]"
                )}>
                    {value || placeholder || field}
                </span>
                <ChevronDown className={cn("w-4 h-4 text-zinc-400 transition-transform", isOpen && "rotate-180")} />
            </button>

            <AnimatePresence>
                {isOpen && (
                    <>
                        <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
                        <motion.div
                            initial={{ opacity: 0, y: openUpwards ? 10 : -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: openUpwards ? 10 : -10 }}
                            className={cn(
                                "absolute left-0 right-0 bg-white rounded-xl shadow-xl border border-black/10 overflow-hidden z-50 max-h-[200px] overflow-y-auto",
                                openUpwards
                                    ? "bottom-full mb-2"
                                    : "top-full mt-2"
                            )}
                        >
                            {options.map((option) => (
                                <button
                                    key={option}
                                    type="button"
                                    onClick={() => {
                                        onChange(option);
                                        setIsOpen(false);
                                    }}
                                    className={cn(
                                        "w-full px-4 py-3 text-left text-sm hover:bg-zinc-50 transition-colors",
                                        value === option ? "bg-zinc-50 font-semibold text-zinc-900" : "text-zinc-600"
                                    )}
                                >
                                    {option}
                                </button>
                            ))}
                        </motion.div>
                    </>
                )}
            </AnimatePresence>
        </div>
    );
};

interface PremiumMultiSelectProps {
    field: string;
    value: string;
    onChange: (v: string) => void;
    options: string[];
    placeholder?: string;
}

export const PremiumMultiSelect: React.FC<PremiumMultiSelectProps> = ({
    field,
    value,
    onChange,
    options,
    placeholder,
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const selectedItems = value ? value.split(',').map(s => s.trim()).filter(Boolean) : [];

    const toggleItem = (item: string) => {
        const newItems = selectedItems.includes(item)
            ? selectedItems.filter(i => i !== item)
            : [...selectedItems, item];
        onChange(newItems.join(', '));
    };

    return (
        <div className="relative w-full">
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className={cn(
                    "w-full bg-[#F9FAFB] rounded-[12px] border border-black/[0.02] flex items-center justify-between min-h-[48px] px-6 py-3 transition-all duration-300",
                    "hover:bg-white hover:border-black/5 hover:shadow-[0_10px_30px_rgba(0,0,0,0.04)]",
                    isOpen && "bg-white border-black/5 shadow-[0_10px_30px_rgba(0,0,0,0.04)]"
                )}
            >
                <div className="flex flex-wrap gap-1.5 flex-1">
                    {selectedItems.length > 0 ? (
                        selectedItems.map((item) => (
                            <span
                                key={item}
                                className="inline-flex items-center gap-1 px-2 py-0.5 bg-zinc-100 rounded-md text-xs font-medium text-zinc-700"
                            >
                                {item.length > 20 ? item.slice(0, 20) + '...' : item}
                            </span>
                        ))
                    ) : (
                        <span className="text-zinc-400 font-normal text-[14px]">{placeholder || field}</span>
                    )}
                </div>
                <ChevronDown className={cn("w-4 h-4 text-zinc-400 transition-transform shrink-0 ml-2", isOpen && "rotate-180")} />
            </button>

            <AnimatePresence>
                {isOpen && (
                    <>
                        <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
                        <motion.div
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            className="absolute top-full left-0 right-0 mt-2 bg-white rounded-xl shadow-xl border border-black/10 overflow-hidden z-50 max-h-[200px] overflow-y-auto"
                        >
                            {options.map((option) => (
                                <button
                                    key={option}
                                    type="button"
                                    onClick={() => toggleItem(option)}
                                    className={cn(
                                        "w-full px-4 py-3 text-left text-sm hover:bg-zinc-50 transition-colors flex items-center gap-3",
                                        selectedItems.includes(option) ? "bg-zinc-50" : ""
                                    )}
                                >
                                    <div className={cn(
                                        "w-4 h-4 rounded border flex items-center justify-center shrink-0",
                                        selectedItems.includes(option) ? "bg-zinc-900 border-zinc-900" : "border-zinc-300"
                                    )}>
                                        {selectedItems.includes(option) && <Check className="w-2.5 h-2.5 text-white" />}
                                    </div>
                                    <span className={cn(
                                        "truncate",
                                        selectedItems.includes(option) ? "font-medium text-zinc-900" : "text-zinc-600"
                                    )}>
                                        {option}
                                    </span>
                                </button>
                            ))}
                        </motion.div>
                    </>
                )}
            </AnimatePresence>
        </div>
    );
};
