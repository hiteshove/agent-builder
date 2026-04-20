"use client";

import React from "react";
import { MoreVertical, Trash2, Download, FolderPlus, Eye, CheckSquare, Square } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { cn, formatDate, formatRelativeTime } from "@/lib/utils";
import { KnowledgeBaseFile } from "@/types/api";
import { FileIcon } from "./FileIcon";

interface DocumentListProps {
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
    onDelete: (doc: KnowledgeBaseFile) => void;
    getFolderCount: (id: string) => number;
    formatFileSize: (bytes: number) => string;
}

export const DocumentList: React.FC<DocumentListProps> = ({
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
    onDelete,
    getFolderCount,
    formatFileSize,
}) => {
    return (
        <div className="space-y-1">
            <AnimatePresence>
                {documents.map((doc) => (
                    <motion.div
                        key={doc.id}
                        initial={{ opacity: 0, y: 5 }}
                        animate={{ opacity: 1, y: 0 }}
                        onClick={() => onItemClick(doc)}
                        className={cn(
                            "group flex items-center gap-4 p-3 rounded-lg border transition-all cursor-pointer bg-[var(--bg-card)]",
                            selectedFile?.id === doc.id ? "border-[var(--accent-primary)] bg-[var(--accent-primary)]/5" : "border-[var(--border-primary)] hover:border-[var(--border-secondary)]",
                            selectedIds.has(doc.id) && "border-blue-500 ring-2 ring-blue-500 bg-blue-50"
                        )}
                    >
                        {/* Selection Checkbox */}
                        {isSelectionMode && (
                            <div onClick={(e) => onToggleSelection(doc.id, e)}>
                                {selectedIds.has(doc.id) ? (
                                    <CheckSquare className="w-5 h-5 text-blue-500" />
                                ) : (
                                    <Square className="w-5 h-5 text-zinc-400" />
                                )}
                            </div>
                        )}

                        <div className="w-8 h-8 shrink-0 flex items-center justify-center">
                            <FileIcon type={doc.type === 'folder' ? 'folder' : doc.type} />
                        </div>
                        <div className="flex-1 min-w-0">
                            <h4 className="text-sm font-medium text-[var(--text-primary)] truncate">{doc.name || "Untitled"}</h4>
                            <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                                {doc.uploadedAt && (
                                    <span
                                        title={formatDate(doc.uploadedAt)}
                                        className="cursor-default"
                                    >
                                        {formatRelativeTime(doc.uploadedAt)}
                                    </span>
                                )}
                                <span>•</span>
                                <span>{doc.type === 'folder' ? `${getFolderCount(doc.id)} items` : formatFileSize(doc.size || doc.fileSize || 0)}</span>
                            </div>
                        </div>

                        {!isSelectionMode && (
                            <div className="relative">
                                <button onClick={(e) => { e.stopPropagation(); onMenuToggle(openMenuId === doc.id ? null : doc.id); }} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-[var(--bg-tertiary)] opacity-0 group-hover:opacity-100 transition-opacity">
                                    <MoreVertical className="w-4 h-4 text-zinc-400" />
                                </button>
                                {openMenuId === doc.id && (
                                    <div className="absolute top-8 right-0 z-50 w-48 bg-white rounded-xl shadow-xl border border-black/10 text-left overflow-hidden" onClick={e => e.stopPropagation()}>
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
                                        <button onClick={() => onDelete(doc)} className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors">
                                            <Trash2 className="w-4 h-4" /> Delete
                                        </button>
                                    </div>
                                )}
                                {openMenuId === doc.id && (
                                    <div className="fixed inset-0 z-40" onClick={(e) => { e.stopPropagation(); onMenuToggle(null); }} />
                                )}
                            </div>
                        )}
                    </motion.div>
                ))}
            </AnimatePresence>
        </div>
    );
};

export default DocumentList;
