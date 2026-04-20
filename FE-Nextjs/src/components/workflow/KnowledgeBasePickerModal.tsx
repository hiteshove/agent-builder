'use client';

import React, { useState, useMemo } from 'react';
import { X, Search, Grid, List, ChevronRight, Check, FolderOpen } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '@/lib/utils';
import { FileIcon } from '@/components/knowledge/FileIcon';
import { KnowledgeBaseFile } from '@/types/api';

interface KnowledgeBasePickerModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSelect: (files: KnowledgeBaseFile[]) => void;
    files: KnowledgeBaseFile[];
    initialSelected?: KnowledgeBaseFile[];
}

export const KnowledgeBasePickerModal: React.FC<KnowledgeBasePickerModalProps> = ({
    isOpen,
    onClose,
    onSelect,
    files,
    initialSelected = [],
}) => {
    const [searchQuery, setSearchQuery] = useState('');
    const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
    const [currentFolder, setCurrentFolder] = useState<KnowledgeBaseFile | null>(null);
    const [folderPath, setFolderPath] = useState<KnowledgeBaseFile[]>([]);
    const [selectedIds, setSelectedIds] = useState<Set<string>>(
        new Set(initialSelected.map(f => f.id))
    );

    // Sync selected tools when the panel opens or initial selection changes
    React.useEffect(() => {
        if (isOpen) {
            setSelectedIds(new Set(initialSelected.map(f => f.id)));
        }
    }, [isOpen, initialSelected]);

    // Filter documents based on current folder and search
    const currentDocuments = useMemo(() => {
        if (searchQuery) {
            return files.filter((doc) =>
                (doc.name || '').toLowerCase().includes(searchQuery.toLowerCase())
            );
        }
        return files.filter((doc) =>
            (doc.parentId || null) === (currentFolder?.id || null)
        );
    }, [files, currentFolder, searchQuery]);

    const toggleSelection = (id: string, e?: React.MouseEvent) => {
        e?.stopPropagation();
        setSelectedIds(prev => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    };

    const navigateToFolder = (folder: KnowledgeBaseFile) => {
        setFolderPath([...folderPath, folder]);
        setCurrentFolder(folder);
        setSearchQuery('');
    };

    const navigateUp = (index: number) => {
        if (index === -1) {
            setFolderPath([]);
            setCurrentFolder(null);
        } else {
            setFolderPath(folderPath.slice(0, index + 1));
            setCurrentFolder(folderPath[index]);
        }
    };

    const handleItemClick = (doc: KnowledgeBaseFile) => {
        // Single click toggles selection for all items
        toggleSelection(doc.id);
    };

    const handleItemDoubleClick = (doc: KnowledgeBaseFile) => {
        // Double click navigates into folder
        if (doc.type === 'folder') {
            navigateToFolder(doc);
        }
    };

    const handleDone = () => {
        const selectedFiles = files.filter(f => selectedIds.has(f.id));
        onSelect(selectedFiles);
        onClose();
    };

    const getFolderCount = (folderId: string) => {
        const folder = files.find(f => f.id === folderId);
        if (folder?.type === 'folder' && typeof folder.childCount === 'number') {
            return folder.childCount;
        }
        return files.filter(f => f.parentId === folderId).length;
    };

    const formatFileSize = (bytes: number): string => {
        if (!bytes || bytes === 0) return '--';
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
        return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
    };

    const handleClose = () => {
        onSelect([]);
        onClose();
    };

    if (!isOpen) return null;

    return (
        <AnimatePresence>
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="bg-[var(--bg-primary)] rounded-2xl shadow-2xl w-full max-w-4xl h-[80vh] flex flex-col overflow-hidden border border-[var(--border-primary)]"
                >
                    {/* Header */}
                    <div className="flex items-center justify-between p-6 border-b border-[var(--border-primary)]">
                        <div>
                            <h3 className="text-xl font-bold text-[var(--text-primary)]">Select Knowledge Base Files</h3>
                            <p className="text-sm text-[var(--text-muted)] mt-1">Choose files to train your agent on</p>
                        </div>
                        <button
                            onClick={handleClose}
                            className="p-2 hover:bg-[var(--bg-tertiary)] rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    {/* Toolbar */}
                    <div className="flex items-center gap-4 px-6 py-3 border-b border-[var(--border-primary)]">
                        {/* Breadcrumb */}
                        <div className="flex items-center gap-1 text-sm flex-1 min-w-0">
                            <button
                                onClick={() => navigateUp(-1)}
                                className={cn(
                                    "px-2 py-1 rounded-md hover:bg-[var(--bg-tertiary)] transition-colors font-medium truncate",
                                    !currentFolder ? "text-[var(--text-primary)]" : "text-[var(--text-muted)]"
                                )}
                            >
                                Home
                            </button>
                            {folderPath.map((folder, index) => (
                                <React.Fragment key={folder.id}>
                                    <ChevronRight className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                                    <button
                                        onClick={() => navigateUp(index)}
                                        className={cn(
                                            "px-2 py-1 rounded-md hover:bg-[var(--bg-tertiary)] transition-colors font-medium truncate max-w-[120px]",
                                            index === folderPath.length - 1 ? "text-[var(--text-primary)]" : "text-[var(--text-muted)]"
                                        )}
                                    >
                                        {folder.name}
                                    </button>
                                </React.Fragment>
                            ))}
                        </div>

                        {/* Search */}
                        <div className="relative w-64">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
                            <input
                                type="text"
                                placeholder="Search files..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full pl-9 pr-4 py-2 bg-[var(--bg-tertiary)] border border-[var(--border-primary)] rounded-lg text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
                            />
                        </div>

                        {/* View Toggle */}
                        <div className="flex items-center gap-1 bg-[var(--bg-tertiary)] rounded-lg p-1">
                            <button
                                onClick={() => setViewMode('grid')}
                                className={cn(
                                    "p-2 rounded-md transition-colors",
                                    viewMode === 'grid' ? "bg-[var(--bg-card)] text-[var(--text-primary)]" : "text-[var(--text-muted)]"
                                )}
                            >
                                <Grid className="w-4 h-4" />
                            </button>
                            <button
                                onClick={() => setViewMode('list')}
                                className={cn(
                                    "p-2 rounded-md transition-colors",
                                    viewMode === 'list' ? "bg-[var(--bg-card)] text-[var(--text-primary)]" : "text-[var(--text-muted)]"
                                )}
                            >
                                <List className="w-4 h-4" />
                            </button>
                        </div>
                    </div>

                    {/* Content */}
                    <div className="flex-1 overflow-y-auto p-6">
                        {currentDocuments.length === 0 ? (
                            <div className="flex flex-col items-center justify-center h-full text-[var(--text-muted)]">
                                <FolderOpen className="w-16 h-16 mb-4 opacity-30" />
                                <p className="text-lg font-medium">
                                    {searchQuery ? 'No files found' : 'This folder is empty'}
                                </p>
                            </div>
                        ) : viewMode === 'grid' ? (
                            <div className="grid grid-cols-4 gap-4">
                                {currentDocuments.map(doc => {
                                    const isSelected = selectedIds.has(doc.id);
                                    const isFolder = doc.type === 'folder';
                                    return (
                                        <div
                                            key={doc.id}
                                            onClick={() => handleItemClick(doc)}
                                            onDoubleClick={() => handleItemDoubleClick(doc)}
                                            className={cn(
                                                "relative p-4 rounded-xl border cursor-pointer transition-all hover:shadow-lg group",
                                                isSelected
                                                    ? "border-[var(--accent-primary)] bg-[var(--accent-primary)]/5"
                                                    : "border-[var(--border-primary)] bg-[var(--bg-card)] hover:border-[var(--border-secondary)]"
                                            )}
                                        >
                                            {/* Checkbox for all items */}
                                            <div
                                                onClick={(e) => toggleSelection(doc.id, e)}
                                                className={cn(
                                                    "absolute top-3 right-3 w-5 h-5 rounded-md border-2 flex items-center justify-center transition-colors",
                                                    isSelected
                                                        ? "bg-[var(--accent-primary)] border-[var(--accent-primary)]"
                                                        : "border-[var(--border-secondary)] group-hover:border-[var(--text-muted)]"
                                                )}
                                            >
                                                {isSelected && <Check className="w-3 h-3 text-[var(--text-inverse)]" />}
                                            </div>
                                            <div className="flex flex-col items-center text-center">
                                                <div className="w-12 h-12 mb-3">
                                                    <FileIcon type={isFolder ? 'folder' : doc.type} size="lg" />
                                                </div>
                                                <p className="text-sm font-medium text-[var(--text-primary)] truncate w-full">
                                                    {doc.name || 'Untitled'}
                                                </p>
                                                <p className="text-xs text-[var(--text-muted)] mt-1">
                                                    {isFolder
                                                        ? `${getFolderCount(doc.id)} items`
                                                        : formatFileSize(doc.size || 0)}
                                                </p>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className="space-y-2">
                                {currentDocuments.map(doc => {
                                    const isSelected = selectedIds.has(doc.id);
                                    const isFolder = doc.type === 'folder';
                                    return (
                                        <div
                                            key={doc.id}
                                            onClick={() => handleItemClick(doc)}
                                            onDoubleClick={() => handleItemDoubleClick(doc)}
                                            className={cn(
                                                "flex items-center gap-4 p-3 rounded-xl border cursor-pointer transition-all group",
                                                isSelected
                                                    ? "border-[var(--accent-primary)] bg-[var(--accent-primary)]/5"
                                                    : "border-[var(--border-primary)] bg-[var(--bg-card)] hover:border-[var(--border-secondary)]"
                                            )}
                                        >
                                            {/* Checkbox for all items */}
                                            <div
                                                onClick={(e) => toggleSelection(doc.id, e)}
                                                className={cn(
                                                    "w-5 h-5 rounded-md border-2 flex items-center justify-center transition-colors shrink-0",
                                                    isSelected
                                                        ? "bg-[var(--accent-primary)] border-[var(--accent-primary)]"
                                                        : "border-[var(--border-secondary)] group-hover:border-[var(--text-muted)]"
                                                )}
                                            >
                                                {isSelected && <Check className="w-3 h-3 text-[var(--text-inverse)]" />}
                                            </div>
                                            <div className="w-10 h-10 shrink-0">
                                                <FileIcon type={isFolder ? 'folder' : doc.type} />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <p className="text-sm font-medium text-[var(--text-primary)] truncate">
                                                    {doc.name || 'Untitled'}
                                                </p>
                                                <p className="text-xs text-[var(--text-muted)]">
                                                    {isFolder
                                                        ? `${getFolderCount(doc.id)} items`
                                                        : formatFileSize(doc.size || 0)}
                                                </p>
                                            </div>
                                            {isFolder && (
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); navigateToFolder(doc); }}
                                                    className="p-1.5 hover:bg-[var(--bg-tertiary)] rounded-lg transition-colors"
                                                    title="Open folder"
                                                >
                                                    <ChevronRight className="w-5 h-5 text-[var(--text-muted)]" />
                                                </button>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    {/* Footer */}
                    <div className="flex items-center justify-between px-6 py-4 border-t border-[var(--border-primary)] bg-[var(--bg-card)]">
                        <p className="text-sm text-[var(--text-muted)]">
                            {selectedIds.size} item{selectedIds.size !== 1 ? 's' : ''} selected
                        </p>
                        <div className="flex gap-3">
                            <button
                                onClick={handleClose}
                                className="px-4 py-2 text-[var(--text-muted)] hover:bg-[var(--bg-tertiary)] rounded-lg transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleDone}
                                disabled={selectedIds.size === 0}
                                className="px-6 py-2 bg-[var(--accent-primary)] text-[var(--text-inverse)] rounded-lg font-medium hover:opacity-90 disabled:opacity-50 transition-all"
                            >
                                Done
                            </button>
                        </div>
                    </div>
                </motion.div>
            </div>
        </AnimatePresence>
    );
};

export default KnowledgeBasePickerModal;
