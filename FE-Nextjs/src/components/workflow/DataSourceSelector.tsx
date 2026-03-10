'use client';

import React, { useState } from 'react';
import {
    ChevronDown,
    Link2,
    Check,
    Database,
    HardDrive,
    Github,
    FileText,
    BookOpen,
    Folder,
    Box,
    Cloud,
    type LucideIcon
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '@/lib/utils';
import { dataSourceOptions } from './constants';

// Map icon string to Lucide component
const iconMap: Record<string, LucideIcon> = {
    'database': Database,
    'hard-drive': HardDrive,
    'github': Github,
    'file-text': FileText,
    'book-open': BookOpen,
    'folder': Folder,
    'box': Box,
    'cloud': Cloud,
};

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

    // Only show connected data sources
    const connectedSources = dataSourceOptions.filter(s => s.connected);
    const selectedSource = connectedSources.find(s => s.id === value);

    const renderIcon = (iconName: string, className?: string) => {
        const IconComponent = iconMap[iconName];
        if (!IconComponent) return null;
        return <IconComponent className={className || "w-5 h-5"} />;
    };

    return (
        <div className="relative w-full">
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className={cn(
                    "w-full bg-[var(--bg-tertiary)] rounded-[12px] border border-[var(--border-primary)] flex items-center justify-between h-[48px] px-6 transition-all duration-300",
                    "hover:bg-[var(--bg-card)] hover:border-[var(--border-secondary)] hover:shadow-[0_10px_30px_var(--shadow-color)]",
                    isOpen && "bg-[var(--bg-card)] border-[var(--border-secondary)] shadow-[0_10px_30px_var(--shadow-color)]"
                )}
            >
                {selectedSource ? (
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--accent-primary)]">
                            {renderIcon(selectedSource.icon)}
                        </div>
                        <span className="text-[var(--text-primary)] font-medium text-[15px]">{selectedSource.name}</span>
                        <span className="px-2 py-0.5 bg-[var(--color-success)]/10 text-[var(--color-success)] text-xs font-medium rounded-full">Connected</span>
                    </div>
                ) : (
                    <span className="text-[var(--text-muted)] font-normal text-[14px]">Select data source</span>
                )}
                <ChevronDown className={cn("w-4 h-4 text-[var(--text-muted)] transition-transform", isOpen && "rotate-180")} />
            </button>

            <AnimatePresence>
                {isOpen && (
                    <>
                        <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
                        <motion.div
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            className="absolute top-full left-0 right-0 mt-2 bg-[var(--bg-card)] rounded-xl shadow-xl border border-[var(--border-primary)] overflow-hidden z-50 max-h-[280px] overflow-y-auto"
                        >
                            {connectedSources.length === 0 ? (
                                <div className="p-4 text-center text-[var(--text-muted)] text-sm">
                                    No connected sources. Connect sources in Settings.
                                </div>
                            ) : (
                                connectedSources.map((source) => (
                                    <button
                                        key={source.id}
                                        type="button"
                                        onClick={() => {
                                            onChange(source.id);
                                            setIsOpen(false);
                                        }}
                                        className={cn(
                                            "w-full px-4 py-3 flex items-center justify-between hover:bg-[var(--bg-tertiary)] transition-colors",
                                            value === source.id && "bg-[var(--bg-tertiary)]"
                                        )}
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className={cn(
                                                "w-8 h-8 rounded-lg flex items-center justify-center",
                                                value === source.id
                                                    ? " text-[var(--accent-primary)]"
                                                    : " text-[var(--text-muted)]"
                                            )}>
                                                {renderIcon(source.icon)}
                                            </div>
                                            <span className="text-sm text-[var(--text-primary)] font-medium">
                                                {source.name}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            {value === source.id && (
                                                <Check className="w-4 h-4 text-[var(--accent-primary)]" />
                                            )}
                                            <Link2 className="w-4 h-4 text-[var(--color-success)]" />
                                        </div>
                                    </button>
                                ))
                            )}
                        </motion.div>
                    </>
                )}
            </AnimatePresence>
        </div>
    );
};
