"use client";

import React from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, Upload, Loader2, Folder, FolderPlus, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { KnowledgeBaseFile } from "@/types/api";
import { FileIcon } from "./FileIcon";

// Rename Dialog
interface RenameDialogProps {
    isOpen: boolean;
    onClose: () => void;
    newName: string;
    setNewName: (value: string) => void;
    onConfirm: () => void;
}

export const RenameDialog: React.FC<RenameDialogProps> = ({
    isOpen,
    onClose,
    newName,
    setNewName,
    onConfirm,
}) => {
    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6"
                    >
                        <h3 className="text-lg font-semibold mb-4 text-zinc-900">Rename</h3>
                        <input
                            autoFocus
                            value={newName}
                            onChange={(e) => setNewName(e.target.value)}
                            placeholder="Enter new name"
                            className="w-full px-4 py-2 border rounded-lg mb-4 focus:ring-2 focus:ring-blue-500 outline-none text-zinc-900"
                            onKeyDown={(e) => e.key === 'Enter' && onConfirm()}
                        />
                        <div className="flex justify-end gap-2">
                            <button onClick={onClose} className="px-4 py-2 text-zinc-600 hover:bg-zinc-100 rounded-lg transition-colors">Cancel</button>
                            <button onClick={onConfirm} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">Rename</button>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
};

// Create Folder Dialog
interface CreateFolderDialogProps {
    isOpen: boolean;
    onClose: () => void;
    folderName: string;
    setFolderName: (value: string) => void;
    onCreate: () => void;
    isCreating?: boolean;
}

export const CreateFolderDialog: React.FC<CreateFolderDialogProps> = ({
    isOpen,
    onClose,
    folderName,
    setFolderName,
    onCreate,
    isCreating = false,
}) => {
    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6"
                    >
                        <h3 className="text-lg font-semibold mb-4 text-zinc-900">New Folder</h3>
                        <input
                            autoFocus
                            value={folderName}
                            onChange={(e) => setFolderName(e.target.value)}
                            placeholder="Folder Name"
                            className="w-full px-4 py-2 border rounded-lg mb-4 focus:ring-2 focus:ring-blue-500 outline-none text-zinc-900"
                            onKeyDown={(e) => e.key === 'Enter' && !isCreating && onCreate()}
                            disabled={isCreating}
                        />
                        <div className="flex justify-end gap-2">
                            <button onClick={onClose} disabled={isCreating} className="px-4 py-2 text-zinc-600 hover:bg-zinc-100 rounded-lg transition-colors disabled:opacity-50">Cancel</button>
                            <button onClick={onCreate} disabled={isCreating || !folderName.trim()} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center gap-2">
                                {isCreating ? 'Creating...' : 'Create'}
                            </button>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
};

// Upload Dialog
interface UploadDialogProps {
    isOpen: boolean;
    onClose: () => void;
    dragActive: boolean;
    setDragActive: (value: boolean) => void;
    uploadProgress: boolean;
    /** Optional detail text shown during upload, e.g. "3/10" */
    uploadDetail?: string;
    onFiles: (files: FileList) => void;
    onFileInputChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    fileInputRef: React.RefObject<HTMLInputElement | null>;
    folderInputRef: React.RefObject<HTMLInputElement | null>;
}

export const UploadDialog: React.FC<UploadDialogProps> = ({
    isOpen,
    onClose,
    dragActive,
    setDragActive,
    uploadProgress,
    uploadDetail,
    onFiles,
    onFileInputChange,
    fileInputRef,
    folderInputRef,
}) => {
    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        className="bg-white rounded-3xl shadow-xl w-full max-w-lg overflow-hidden"
                    >
                        <div className="flex items-center justify-between px-6 py-4 border-b">
                            <h3 className="text-lg font-semibold text-zinc-900">Upload Files</h3>
                            <button onClick={onClose}><X className="w-5 h-5 text-zinc-500 hover:text-zinc-900" /></button>
                        </div>
                        <div className="p-8 text-center bg-zinc-50">
                            <div
                                className={cn("border-2 border-dashed rounded-2xl p-10 transition-all duration-200 bg-white", dragActive ? "border-blue-500 bg-blue-50" : "border-zinc-300 hover:border-zinc-400")}
                                onDragEnter={(e) => { e.preventDefault(); setDragActive(true); }}
                                onDragLeave={(e) => { e.preventDefault(); setDragActive(false); }}
                                onDrop={(e) => { e.preventDefault(); setDragActive(false); if (e.dataTransfer.files) onFiles(e.dataTransfer.files); }}
                                onDragOver={(e) => e.preventDefault()}
                            >
                                <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                                    {uploadProgress ? <Loader2 className="w-8 h-8 text-blue-500 animate-spin" /> : <Upload className="w-8 h-8 text-blue-500" />}
                                </div>
                                <p className="text-zinc-900 font-medium mb-2">
                                    {uploadProgress
                                        ? uploadDetail
                                            ? `Processing ${uploadDetail} files...`
                                            : "Uploading..."
                                        : "Drag & drop files here"}
                                </p>
                                <p className="text-sm text-zinc-500 mb-6">or click below to browse</p>
                                <p className="text-xs text-zinc-400 mb-4">Allowed: PDF, DOC, DOCX, TXT, JPG, JPEG, PNG, CSV</p>
                                <div className="flex gap-3 justify-center">
                                    <input ref={fileInputRef as any} type="file" multiple accept=".pdf,.doc,.docx,.txt,.jpg,.jpeg,.png,.csv" className="hidden" onChange={onFileInputChange} />
                                    <button
                                        onClick={() => fileInputRef.current?.click()}
                                        className="px-6 py-2.5 bg-blue-600 text-white rounded-full font-medium hover:bg-blue-700 transition-colors"
                                        disabled={uploadProgress}
                                    >
                                        Upload Files
                                    </button>
                                    <input ref={folderInputRef as any} type="file" multiple {...{ webkitdirectory: "", directory: "" } as any} className="hidden" onChange={onFileInputChange} />
                                    <button
                                        onClick={() => folderInputRef.current?.click()}
                                        className="px-6 py-2.5 bg-zinc-200 text-zinc-700 rounded-full font-medium hover:bg-zinc-300 transition-colors flex items-center gap-2"
                                        disabled={uploadProgress}
                                    >
                                        <FolderPlus className="w-4 h-4" /> Upload Folder
                                    </button>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
};

// Move Dialog
interface MoveDialogProps {
    isOpen: boolean;
    onClose: () => void;
    folders: KnowledgeBaseFile[];
    selectedTarget: string | null;
    setSelectedTarget: (value: string | null) => void;
    onMove: () => void;
    selectedCount: number;
    getFolderPath?: (folderId: string) => string;
    currentParentId?: string | null;
}

export const MoveDialog: React.FC<MoveDialogProps> = ({
    isOpen,
    onClose,
    folders,
    selectedTarget,
    setSelectedTarget,
    onMove,
    selectedCount,
    getFolderPath,
    currentParentId,
}) => {
    // Filter out current parent since moving to same location is pointless
    const availableFolders = folders.filter(f => f.id !== currentParentId);

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden"
                    >
                        <div className="px-6 py-4 border-b border-zinc-200">
                            <h3 className="text-lg font-semibold text-zinc-900">Move {selectedCount} item(s)</h3>
                            <p className="text-sm text-zinc-500 mt-1">Select destination folder</p>
                        </div>
                        <div className="max-h-72 overflow-y-auto p-4 space-y-2">
                            {/* Root option - only show if not already at root */}
                            {currentParentId !== null && (
                                <button
                                    onClick={() => setSelectedTarget(null)}
                                    className={cn(
                                        "w-full flex items-center gap-3 p-3 rounded-xl transition-all",
                                        selectedTarget === null
                                            ? "bg-blue-50 border-2 border-blue-500 ring-2 ring-blue-100"
                                            : "bg-zinc-50 hover:bg-zinc-100 border border-zinc-200"
                                    )}
                                >
                                    <div className="w-8 h-8 rounded-lg bg-zinc-200 flex items-center justify-center">
                                        <Folder className="w-4 h-4 text-zinc-600" />
                                    </div>
                                    <div className="flex-1 text-left">
                                        <span className="text-zinc-900 font-medium">Root (Home)</span>
                                        <p className="text-xs text-zinc-500">Top level folder</p>
                                    </div>
                                    {selectedTarget === null && (
                                        <div className="w-5 h-5 rounded-full bg-blue-500 flex items-center justify-center">
                                            <ChevronRight className="w-3 h-3 text-white" />
                                        </div>
                                    )}
                                </button>
                            )}

                            {availableFolders.length === 0 && currentParentId === null ? (
                                <div className="text-center py-8 text-zinc-500">
                                    <Folder className="w-10 h-10 mx-auto mb-2 opacity-30" />
                                    <p className="text-sm">No other folders available</p>
                                </div>
                            ) : (
                                availableFolders.map(folder => {
                                    const path = getFolderPath ? getFolderPath(folder.id) : '';
                                    return (
                                        <button
                                            key={folder.id}
                                            onClick={() => setSelectedTarget(folder.id)}
                                            className={cn(
                                                "w-full flex items-center gap-3 p-3 rounded-xl transition-all",
                                                selectedTarget === folder.id
                                                    ? "bg-blue-50 border-2 border-blue-500 ring-2 ring-blue-100"
                                                    : "bg-zinc-50 hover:bg-zinc-100 border border-zinc-200"
                                            )}
                                        >
                                            <div className="w-8 h-8 rounded-lg flex items-center justify-center">
                                                <FileIcon type="folder" size="sm" />
                                            </div>
                                            <div className="flex-1 text-left min-w-0">
                                                <span className="text-zinc-900 font-medium block truncate">{folder.name}</span>
                                                {path && (
                                                    <p className="text-xs text-zinc-500 truncate">📁 {path}</p>
                                                )}
                                            </div>
                                            {selectedTarget === folder.id && (
                                                <div className="w-5 h-5 rounded-full bg-blue-500 flex items-center justify-center shrink-0">
                                                    <ChevronRight className="w-3 h-3 text-white" />
                                                </div>
                                            )}
                                        </button>
                                    );
                                })
                            )}
                        </div>
                        <div className="flex justify-end gap-2 px-6 py-4 bg-zinc-50 border-t border-zinc-200">
                            <button onClick={onClose} className="px-4 py-2 text-zinc-600 hover:bg-zinc-200 rounded-lg transition-colors">Cancel</button>
                            <button
                                onClick={onMove}
                                disabled={selectedTarget === undefined}
                                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
                            >
                                Move Here
                            </button>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
};

export default { RenameDialog, CreateFolderDialog, UploadDialog, MoveDialog };

