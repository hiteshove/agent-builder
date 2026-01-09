'use client';

import React, { useState } from 'react';
import { ChevronDown, Link2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '@/lib/utils';
import { dataSourceOptions } from './constants';

interface DataSourceSelectorProps {
    value: string;
    onChange: (v: string) => void;
    onConnect: (source: string) => void;
}

export const DataSourceSelector: React.FC<DataSourceSelectorProps> = ({
    value,
    onChange,
    onConnect,
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const selectedSource = dataSourceOptions.find(s => s.id === value);

    return (
        <div className="relative w-full">
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className={cn(
                    "w-full bg-[#F9FAFB] rounded-[12px] border border-black/[0.02] flex items-center justify-between h-[48px] px-6 transition-all duration-300",
                    "hover:bg-white hover:border-black/5 hover:shadow-[0_10px_30px_rgba(0,0,0,0.04)]",
                    isOpen && "bg-white border-black/5 shadow-[0_10px_30px_rgba(0,0,0,0.04)]"
                )}
            >
                {selectedSource ? (
                    <div className="flex items-center gap-3">
                        <span className="text-lg">{selectedSource.icon}</span>
                        <span className="text-zinc-900 font-medium text-[15px]">{selectedSource.name}</span>
                        {selectedSource.connected && (
                            <span className="px-2 py-0.5 bg-emerald-50 text-emerald-600 text-xs font-medium rounded-full">Connected</span>
                        )}
                    </div>
                ) : (
                    <span className="text-zinc-400 font-normal text-[14px]">Select data source</span>
                )}
                <ChevronDown className={cn("w-4 h-4 text-zinc-400 transition-transform", isOpen && "rotate-180")} />
            </button>

            <AnimatePresence>
                {isOpen && (
                    <>
                        <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
                        <motion.div
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            className="absolute top-full left-0 right-0 mt-2 bg-white rounded-xl shadow-xl border border-black/10 overflow-hidden z-50 max-h-[280px] overflow-y-auto"
                        >
                            {dataSourceOptions.map((source) => (
                                <div
                                    key={source.id}
                                    className={cn(
                                        "w-full px-4 py-3 flex items-center justify-between hover:bg-zinc-50 transition-colors",
                                        value === source.id && "bg-zinc-50"
                                    )}
                                >
                                    <button
                                        type="button"
                                        onClick={() => {
                                            if (source.connected) {
                                                onChange(source.id);
                                                setIsOpen(false);
                                            }
                                        }}
                                        className="flex items-center gap-3 flex-1"
                                    >
                                        <span className="text-lg">{source.icon}</span>
                                        <span className={cn(
                                            "text-sm",
                                            source.connected ? "text-zinc-900 font-medium" : "text-zinc-500"
                                        )}>
                                            {source.name}
                                        </span>
                                    </button>

                                    {source.connected ? (
                                        <div className="flex items-center gap-2">
                                            <Link2 className="w-4 h-4 text-emerald-500" />
                                            <span className="text-xs text-emerald-600 font-medium">Connected</span>
                                        </div>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                onConnect(source.id);
                                            }}
                                            className="px-3 py-1.5 bg-zinc-900 text-white text-xs font-medium rounded-full hover:bg-zinc-800 transition-colors"
                                        >
                                            Connect
                                        </button>
                                    )}
                                </div>
                            ))}
                        </motion.div>
                    </>
                )}
            </AnimatePresence>
        </div>
    );
};
