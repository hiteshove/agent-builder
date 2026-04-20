"use client";

import React, { useState, useEffect } from "react";
import { XCircle, Folder } from "lucide-react";
import { motion } from "motion/react";
import { KnowledgeBaseFile } from "@/types/api";
import { FileIcon } from "./FileIcon";
import { FilePreview } from "./FilePreview";
import { api } from "@/lib/api-client";
import { formatRelativeTime } from "@/lib/utils";

interface RightPaneProps {
    selectedFile: KnowledgeBaseFile;
    onClose: () => void;
    onNavigateFolder: (folder: KnowledgeBaseFile) => void;
    onSelectFile: (file: KnowledgeBaseFile) => void;
    getFolderCount: (id: string) => number;
    getFolderContents: (id: string) => KnowledgeBaseFile[];
    formatFileSize: (bytes: number) => string;
}

export const RightPane: React.FC<RightPaneProps> = ({
    selectedFile,
    onClose,
    onNavigateFolder,
    onSelectFile,
    getFolderCount,
    getFolderContents,
    formatFileSize,
}) => {
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);

    useEffect(() => {
        let isMounted = true;
        let currentBlobUrl: string | null = null;

        const fetchPreview = async () => {
            if (selectedFile.type === 'folder') {
                setPreviewUrl(null);
                return;
            }

            const url = await api.getKnowledgeBaseFileBlob(selectedFile.id);
            if (isMounted) {
                setPreviewUrl(url);
                currentBlobUrl = url;
            } else if (url) {
                window.URL.revokeObjectURL(url);
            }
        };

        fetchPreview();

        return () => {
            isMounted = false;
            if (currentBlobUrl) {
                window.URL.revokeObjectURL(currentBlobUrl);
            }
        };
    }, [selectedFile.id, selectedFile.type]);

    const fileWithUrl = { ...selectedFile, url: previewUrl || undefined };
    return (
        <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="w-1/2 h-full bg-[var(--bg-primary)] border-l border-[var(--border-primary)] flex flex-col shadow-2xl z-20"
        >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border-primary)] bg-[var(--bg-card)]">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[var(--bg-tertiary)] flex items-center justify-center border border-[var(--border-primary)]">
                        <FileIcon type={selectedFile.type === 'folder' ? 'folder' : selectedFile.type} />
                    </div>
                    <div className="min-w-0">
                        <h2 className="text-base font-semibold text-[var(--text-primary)] truncate max-w-[200px]">{selectedFile.name}</h2>
                        <p className="text-xs text-[var(--text-muted)]">
                            {selectedFile.type === 'folder' ? `${getFolderCount(selectedFile.id)} items` : formatFileSize(selectedFile.size || selectedFile.fileSize || 0)} • {formatRelativeTime(selectedFile.uploadedAt)}
                        </p>
                    </div>
                </div>
                <button onClick={onClose} className="p-2 hover:bg-[var(--bg-tertiary)] rounded-full transition-colors">
                    <XCircle className="w-5 h-5 text-[var(--text-muted)]" />
                </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6">
                {selectedFile.type === 'folder' ? (
                    <div className="space-y-4">
                        <h3 className="text-lg font-semibold text-[var(--text-primary)]">Folder Contents</h3>
                        {getFolderContents(selectedFile.id).length === 0 ? (
                            <div className="text-center py-10 text-[var(--text-muted)]">
                                <Folder className="w-12 h-12 mx-auto mb-3 opacity-30" />
                                <p>This folder is empty</p>
                            </div>
                        ) : (
                            <div className="space-y-2">
                                {getFolderContents(selectedFile.id).map(item => (
                                    <div key={item.id} className="flex items-center gap-3 p-3 bg-[var(--bg-card)] rounded-lg border border-[var(--border-primary)] hover:border-[var(--border-secondary)] cursor-pointer transition-colors" onClick={() => {
                                        if (item.type === 'folder') { onNavigateFolder(item); onClose(); }
                                        else { onSelectFile(item); }
                                    }}>
                                        <FileIcon type={item.type === 'folder' ? 'folder' : item.type} />
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-medium text-[var(--text-primary)] truncate">{item.name || "Untitled"}</p>
                                            <p className="text-xs text-[var(--text-muted)]">{item.type === 'folder' ? `${getFolderCount(item.id)} items` : formatFileSize(item.size || 0)}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="space-y-4">
                        <FilePreview file={fileWithUrl} formatFileSize={formatFileSize} />
                    </div>
                )}
            </div>
        </motion.div>
    );
};

export default RightPane;
