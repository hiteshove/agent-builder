"use client";

import React from "react";
import { MoreVertical, Trash2, Download, Edit3, FolderPlus, Eye, CheckSquare, Square } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { cn, formatDate, formatRelativeTime } from "@/lib/utils";
import { KnowledgeBaseFile } from "@/types/api";
import { FileIcon } from "./FileIcon";

interface DocumentGridProps {
    documents: KnowledgeBaseFile[];
    selectedFile: KnowledgeBaseFile | null;
    isSelectionMode: boolean;
    selectedIds: Set<string>;
    openMenuId: string | null;
    onItemClick: (doc: KnowledgeBaseFile) => void;
    onToggleSelection: (id: string, e: React.MouseEvent) => void;
    onMenuToggle: (id: string | null) => void;
    onNavigateFolder: (folder: KnowledgeBaseFile) => void;
    onSelectFile: (file: KnowledgeBaseFile) => void;
    onDownload: (fileId: string, name: string) => void;
    onRename: (id: string, name: string) => void;
    onDelete: (doc: KnowledgeBaseFile) => void;
    getFolderCount: (id: string) => number;
    formatFileSize: (bytes: number) => string;
}

export const DocumentGrid: React.FC<DocumentGridProps> = ({
    documents,
    selectedFile,
    isSelectionMode,
    selectedIds,
    openMenuId,
    onItemClick,
    onToggleSelection,
    onMenuToggle,
    onNavigateFolder,
    onSelectFile,
    onDownload,
    onRename,
    onDelete,
    getFolderCount,
    formatFileSize,
}) => {
    return (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            <AnimatePresence>
                {documents.map((doc) => (
                    <motion.div
                        key={doc.id}
                        layoutId={doc.id}
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        onClick={() => onItemClick(doc)}
                        className={cn(
                            "group relative flex flex-col items-center p-4 rounded-xl border transition-all cursor-pointer bg-[var(--bg-card)]",
                            selectedFile?.id === doc.id ? "border-[var(--accent-primary)] ring-1 ring-[var(--accent-primary)]" : "border-[var(--border-primary)] hover:border-[var(--border-secondary)] hover:shadow-sm",
                            selectedIds.has(doc.id) && "border-blue-500 ring-2 ring-blue-500 bg-blue-50"
                        )}
                    >
                        {/* Selection Checkbox */}
                        {isSelectionMode && (
                            <div className="absolute top-2 left-2 z-10" onClick={(e) => onToggleSelection(doc.id, e)}>
                                {selectedIds.has(doc.id) ? (
                                    <CheckSquare className="w-5 h-5 text-blue-500" />
                                ) : (
                                    <Square className="w-5 h-5 text-zinc-400" />
                                )}
                            </div>
                        )}

                        <div className="w-14 h-14 mb-3 flex items-center justify-center">
                            <FileIcon type={doc.type === 'folder' ? 'folder' : doc.type} />
                        </div>
                        <h3 className="text-sm font-medium text-[var(--text-primary)] text-center w-full truncate px-2">{doc.name || "Untitled"}</h3>
                        <p className="text-xs text-[var(--text-muted)] mt-1">
                            {doc.type === 'folder' ? `${getFolderCount(doc.id)} items` : formatFileSize(doc.size || doc.fileSize || 0)}
                        </p>
                        {doc.uploadedAt && (
                            <p
                                className="text-xs text-[var(--text-muted)] mt-0.5 cursor-default"
                                title={formatDate(doc.uploadedAt)}
                            >
                                {formatRelativeTime(doc.uploadedAt)}
                            </p>
                        )}

                        {/* Action Menu */}
                        {!isSelectionMode && (
                            <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button onClick={(e) => { e.stopPropagation(); onMenuToggle(openMenuId === doc.id ? null : doc.id); }} className="p-1 hover:bg-[var(--bg-tertiary)] rounded-full">
                                    <MoreVertical className="w-4 h-4 text-zinc-500" />
                                </button>
                            </div>
                        )}

                        {/* Context Menu Dropdown */}
                        <AnimatePresence>
                            {openMenuId === doc.id && (
                                <div className="absolute top-8 right-2 z-50 w-48 bg-white rounded-xl shadow-xl border border-black/10 text-left overflow-hidden" onClick={e => e.stopPropagation()}>
                                    {doc.type === 'folder' && (
                                        <button onClick={() => { onNavigateFolder(doc); onMenuToggle(null); }} className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-zinc-700 hover:bg-zinc-50 transition-colors">
                                            <FolderPlus className="w-4 h-4" /> Open
                                        </button>
                                    )}
                                    <button onClick={() => { onSelectFile(doc); onMenuToggle(null); }} className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-zinc-700 hover:bg-zinc-50 transition-colors">
                                        <Eye className="w-4 h-4" /> Preview
                                    </button>
                                    {doc.type !== 'folder' && (
                                        <button onClick={() => onDownload(doc.id, doc.name || 'file')} className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-zinc-700 hover:bg-zinc-50 transition-colors">
                                            <Download className="w-4 h-4" /> Download
                                        </button>
                                    )}
                                    <button onClick={() => onRename(doc.id, doc.name || '')} className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-zinc-700 hover:bg-zinc-50 transition-colors">
                                        <Edit3 className="w-4 h-4" /> Rename
                                    </button>
                                    <div className="border-t border-black/5" />
                                    <button onClick={() => onDelete(doc)} className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors">
                                        <Trash2 className="w-4 h-4" /> Delete
                                    </button>
                                </div>
                            )}
                        </AnimatePresence>
                        {openMenuId === doc.id && (
                            <div className="fixed inset-0 z-40" onClick={(e) => { e.stopPropagation(); onMenuToggle(null); }} />
                        )}
                    </motion.div>
                ))}
            </AnimatePresence>
        </div>
    );
};

export default DocumentGrid;
