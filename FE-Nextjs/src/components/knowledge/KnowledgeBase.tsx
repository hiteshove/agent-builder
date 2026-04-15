"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  ChevronRight, FolderPlus, Search,
  Grid as GridIcon, List as ListIcon, CheckSquare, Move,
  Trash2, Loader2,
} from "lucide-react";
import { AnimatePresence } from "motion/react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { api } from "@/lib/api-client";
import { useSelector } from "react-redux";
import { RootState } from "@/store";
import { KnowledgeBaseFile } from "@/types/api";
import Image from "next/image";
import { ConfirmationDialog } from "@/components/ui/ConfirmationDialog";

// Extracted components
import { DocumentGrid } from "./DocumentGrid";
import { DocumentList } from "./DocumentList";
import { RightPane } from "./RightPane";
import { RenameDialog, CreateFolderDialog, UploadDialog, MoveDialog } from "./Dialogs";

export const KnowledgeBase: React.FC = () => {
  // Core State
  const [documents, setDocuments] = useState<KnowledgeBaseFile[]>([]);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [currentFolder, setCurrentFolder] = useState<KnowledgeBaseFile | null>(null);
  const [folderPath, setFolderPath] = useState<KnowledgeBaseFile[]>([]);
  const [selectedFile, setSelectedFile] = useState<KnowledgeBaseFile | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  // Selection
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isSelectionMode, setIsSelectionMode] = useState(false);

  // Dialogs
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [isUploadDialogOpen, setIsUploadDialogOpen] = useState(false);
  const [isCreateFolderOpen, setIsCreateFolderOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [dragActive, setDragActive] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(false);
  const [uploadDetail, setUploadDetail] = useState("");
  const uploadCancelledRef = useRef(false);
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);

  // Move & Rename
  const [isMoveDialogOpen, setIsMoveDialogOpen] = useState(false);
  const [moveTargetFolder, setMoveTargetFolder] = useState<string | null>(null);
  const [isRenameDialogOpen, setIsRenameDialogOpen] = useState(false);
  const [renameTarget, setRenameTarget] = useState<{ id: string; name: string } | null>(null);
  const [newName, setNewName] = useState("");

  // Confirm Dialog
  const [confirmDialog, setConfirmDialog] = useState<{ isOpen: boolean; title: string; message: string; confirmLabel?: string; action: () => void; }>({ isOpen: false, title: "", message: "", confirmLabel: "Confirm", action: () => { } });

  const currentWorkspace = useSelector((state: RootState) => state.workspace.currentWorkspace);
  const workspaceId = currentWorkspace?.id;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchQuery), 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Clear selection
  useEffect(() => {
    if (!isSelectionMode) setSelectedIds(new Set());
  }, [isSelectionMode]);

  // Filter documents
  const currentDocuments = documents.filter((doc) => {
    if (debouncedSearch) return (doc.name || "").toLowerCase().includes(debouncedSearch.toLowerCase());
    return (doc.parentId || null) === (currentFolder?.id || null);
  });

  const allFolders = documents.filter(d => d.type === 'folder');
  const getFolderCount = useCallback((folderId: string) => {
    const folder = documents.find(d => d.id === folderId);
    if (folder?.type === 'folder' && typeof folder.childCount === 'number') {
      return folder.childCount;
    }
    return documents.filter(d => d.parentId === folderId).length;
  }, [documents]);
  const getFolderContents = useCallback((folderId: string) => documents.filter(d => d.parentId === folderId), [documents]);
  const collectDescendantIds = useCallback((folderId: string): string[] => {
    const descendants: string[] = [];
    const stack = [folderId];

    while (stack.length > 0) {
      const currentId = stack.pop();
      if (!currentId) continue;

      const children = documents.filter((doc) => doc.parentId === currentId);
      for (const child of children) {
        descendants.push(child.id);
        if (child.type === 'folder') {
          stack.push(child.id);
        }
      }
    }

    return descendants;
  }, [documents]);

  // Get folder path for display (e.g., "Home > Parent > Current")
  const getFolderPath = useCallback((folderId: string): string => {
    const folder = documents.find(d => d.id === folderId);
    if (!folder) return '';
    const pathParts: string[] = [];
    let current = folder;
    while (current.parentId) {
      const parent = documents.find(d => d.id === current.parentId);
      if (parent) {
        pathParts.unshift(parent.name || 'Untitled');
        current = parent;
      } else break;
    }
    pathParts.unshift('Home');
    return pathParts.join(' › ');
  }, [documents]);

  // Get current parent ID of selected items (for move dialog)
  const getSelectedParentId = useCallback((): string | null => {
    if (selectedIds.size === 0) return null;
    const firstId = Array.from(selectedIds)[0];
    const firstDoc = documents.find(d => d.id === firstId);
    return firstDoc?.parentId || null;
  }, [documents, selectedIds]);

  const formatFileSize = (bytes: number): string => {
    if (!bytes || bytes === 0) return "--";
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  };

  const refreshDocuments = useCallback(async () => {
    if (!workspaceId) return;
    try {
      const response = await api.getKnowledgeBaseChildren(
        workspaceId,
        currentFolder?.id || null,
        50,
        0
      );
      if (response.data) {
        setDocuments(response.data);
      } else if (response.error) {
        console.error("Failed to fetch documents:", response.error);
      }
    } catch (error) {
      console.error("Failed to fetch documents:", error);
    }
  }, [workspaceId, currentFolder?.id]);

  // Track if we're currently fetching to prevent duplicate calls
  const isFetchingRef = useRef(false);

  useEffect(() => {
    if (!workspaceId) {
      setIsLoading(false);
      return;
    }
    
    // Prevent duplicate calls
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;
    
    const fetchDocuments = async () => {
      setIsLoading(true);
      try {
        const response = await api.getKnowledgeBaseChildren(
          workspaceId,
          currentFolder?.id || null,
          50,
          0
        );
        if (response.data) {
          setDocuments(response.data);
        } else if (response.error) {
          console.error("Failed to fetch documents:", response.error);
        }
      } catch (error) {
        console.error("Failed to fetch documents:", error);
      } finally {
        setIsLoading(false);
        isFetchingRef.current = false;
      }
    };
    fetchDocuments();
  }, [workspaceId, currentFolder?.id]);

  // Selection handlers
  const toggleSelection = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const newSelected = new Set(selectedIds);
    newSelected.has(id) ? newSelected.delete(id) : newSelected.add(id);
    setSelectedIds(newSelected);
  };

  const selectAll = () => setSelectedIds(selectedIds.size === currentDocuments.length ? new Set() : new Set(currentDocuments.map(d => d.id)));

  // Actions
  const handleBulkDelete = () => {
    if (selectedIds.size === 0) return;
    const idsToDelete = Array.from(selectedIds);
    setConfirmDialog({
      isOpen: true, title: `Delete ${selectedIds.size} items?`,
      message: `Are you sure you want to delete ${selectedIds.size} item${selectedIds.size > 1 ? 's' : ''}? This action cannot be undone.`,
      confirmLabel: "Yes",
      action: async () => {
        const idsToRemove = new Set(idsToDelete);
        setDocuments((previous) => previous.filter((doc) => !idsToRemove.has(doc.id)));
        const response = await api.deleteKnowledgeBaseItems(idsToDelete);
        if (response.error) {
          toast.error(`Failed to delete items: ${response.error}`);
          await refreshDocuments();
          return;
        }

        await refreshDocuments();
        setSelectedIds(new Set());
        setIsSelectionMode(false);
        const deletedCount = response.data?.deletedCount ?? idsToDelete.length;
        toast.success(`Deleted ${deletedCount} items`);
      }
    });
  };

  const handleBulkMove = async () => {
    if (selectedIds.size === 0) return;
    const response = await api.moveKnowledgeBaseItems(Array.from(selectedIds), moveTargetFolder);
    if (response.error) {
      toast.error(`Failed to move items: ${response.error}`);
      return;
    }
    await refreshDocuments();
    setSelectedIds(new Set());
    setIsSelectionMode(false);
    setIsMoveDialogOpen(false);
    toast.success(`Moved ${selectedIds.size} items`);
  };

  const handleDownload = async (fileId: string, filename: string) => {
    toast.info(`Downloading ${filename}...`);
    const result = await api.downloadKnowledgeBaseFile(fileId);
    if (result.success) {
      toast.success("Download complete");
    } else {
      toast.error(result.error || "Download failed");
    }
  };

  const handleConfirmAction = async () => {
    setIsProcessing(true);
    try { await confirmDialog.action(); }
    finally { setIsProcessing(false); setConfirmDialog(prev => ({ ...prev, isOpen: false })); }
  };

  const handleDelete = (doc: KnowledgeBaseFile) => {
    setOpenMenuId(null);
    const folderContents = doc.type === 'folder' ? getFolderContents(doc.id) : [];
    const itemCount = folderContents.length;
    setConfirmDialog({
      isOpen: true,
      title: `Delete ${doc.type === 'folder' ? 'Folder' : 'File'}?`,
      message: doc.type === 'folder'
        ? `Are you sure you want to delete "${doc.name}"?${itemCount > 0 ? ` This folder contains ${itemCount} item${itemCount > 1 ? 's' : ''} that will also be deleted.` : ' This folder is empty.'}`
        : `Are you sure you want to delete "${doc.name}"?`,
      confirmLabel: "Yes",
      action: async () => {
        const idsToRemove = new Set<string>([doc.id]);
        if (doc.type === 'folder') {
          for (const descendantId of collectDescendantIds(doc.id)) {
            idsToRemove.add(descendantId);
          }
        }
        setDocuments((previous) => previous.filter((item) => !idsToRemove.has(item.id)));

        const response = await api.deleteKnowledgeBaseFile(doc.id);
        if (response.error) {
          toast.error(`Failed to delete: ${response.error}`);
          await refreshDocuments();
          return;
        }
        if (selectedFile?.id === doc.id) setSelectedFile(null);
        setSelectedIds((previous) => {
          const next = new Set(previous);
          idsToRemove.forEach((id) => next.delete(id));
          return next;
        });
        await refreshDocuments();
        toast.success("Deleted successfully");
      }
    });
  };

  const openRenameDialog = (id: string, currentName: string) => {
    setOpenMenuId(null);
    setRenameTarget({ id, name: currentName });
    setNewName(currentName);
    setIsRenameDialogOpen(true);
  };

  const confirmRename = async () => {
    if (!renameTarget || !newName.trim() || newName === renameTarget.name) return setIsRenameDialogOpen(false);
    if (currentDocuments.find(d => (d.name || "").toLowerCase() === newName.toLowerCase() && d.id !== renameTarget.id)) {
      return toast.error(`"${newName}" already exists`);
    }
    const response = await api.renameKnowledgeBaseFile(renameTarget.id, newName);
    if (response.error) {
      toast.error(`Failed to rename: ${response.error}`);
      return;
    }
    await refreshDocuments();
    setIsRenameDialogOpen(false);
    setRenameTarget(null);
    setNewName("");
    toast.success("Renamed successfully");
  };

  // Create folder with duplicate prevention
  const handleCreateFolder = async () => {
    if (!workspaceId || !newFolderName.trim() || isCreatingFolder) return;
    if (currentDocuments.find(d => (d.name || "").toLowerCase() === newFolderName.toLowerCase())) {
      return toast.error(`"${newFolderName}" already exists`);
    }
    setIsCreatingFolder(true);
    try {
      const response = await api.createFolder(workspaceId, newFolderName, currentFolder?.id || undefined);
      if (response.error) {
        toast.error(`Failed to create folder: ${response.error}`);
        return;
      }
      await refreshDocuments();
      setIsCreateFolderOpen(false);
      setNewFolderName("");
      toast.success("Folder created");
    } finally {
      setIsCreatingFolder(false);
    }
  };

  // Get unique name for duplicates
  const getUniqueName = (name: string, parentId: string | undefined): string => {
    const siblings = documents.filter(d => d.parentId === (parentId || null));
    const existingNames = new Set(siblings.map(s => (s.name || "").toLowerCase()));
    if (!existingNames.has(name.toLowerCase())) return name;
    let uniqueName = `${name} (copy)`;
    let counter = 2;
    while (existingNames.has(uniqueName.toLowerCase())) {
      uniqueName = `${name} (copy ${counter})`;
      counter++;
    }
    return uniqueName;
  };

  // Allowed file types (matching backend)
  const ALLOWED_FILE_TYPES = ['pdf', 'doc', 'docx', 'txt', 'jpg', 'jpeg', 'png', 'csv'];

  const validateFileType = (file: File): boolean => {
    const extension = file.name.split('.').pop()?.toLowerCase() || '';
    return ALLOWED_FILE_TYPES.includes(extension);
  };

  /**
   * Polls a BullMQ upload batch until all jobs are done or cancelled.
   * Updates uploadDetail state with live progress.
   */
  const pollBatch = useCallback(async (batchId: string, totalFiles: number): Promise<void> => {
    const MAX_POLLS = 240; // up to 2 minutes at 500ms intervals
    let polls = 0;
    while (polls < MAX_POLLS && !uploadCancelledRef.current) {
      const status = await api.getUploadBatchStatus(batchId, totalFiles);
      if (!status.data) break;
      setUploadDetail(`${status.data.completed + status.data.active}/${totalFiles}`);
      if (status.data.isDone) {
        if (status.data.failed > 0) {
          status.data.errors.forEach(e => toast.error(e));
        }
        break;
      }
      await new Promise<void>(r => setTimeout(r, 500));
      polls++;
    }
  }, []);

  // Upload with full folder structure support
  const handleFiles = async (files: FileList) => {
    if (!workspaceId) {
      toast.error("No workspace selected");
      return;
    }
    setUploadProgress(true);
    setUploadDetail("");
    uploadCancelledRef.current = false;
    const fileArray = Array.from(files);
    const parentId = currentFolder?.id || undefined;

    // Filter out invalid file types
    const validFiles = fileArray.filter(validateFileType);
    const invalidFiles = fileArray.filter(f => !validateFileType(f));
    
    if (invalidFiles.length > 0) {
      const invalidNames = invalidFiles.map(f => f.name).join(', ');
      toast.error(`Invalid file type(s): ${invalidNames}. Allowed: PDF, DOC, DOCX, TXT, JPG, JPEG, PNG, CSV`);
    }

    if (validFiles.length === 0) {
      setUploadProgress(false);
      setIsUploadDialogOpen(false);
      return;
    }

    // Allow up to 20 files per request (backed by BullMQ queue on the server)
    const maxFiles = 20;
    const filesToUpload = validFiles.slice(0, maxFiles);
    if (validFiles.length > maxFiles) {
      toast.warning(`Only ${maxFiles} files can be uploaded at once. Uploading first ${maxFiles} files.`);
    }

    try {
      const hasFolderStructure = filesToUpload.some(f => f.webkitRelativePath && f.webkitRelativePath.includes('/'));

      if (hasFolderStructure) {
        // Group files by top-level folder
        const folderMap = new Map<string, File[]>();
        for (const file of filesToUpload) {
          const filePath = file.webkitRelativePath;
          if (filePath) {
            const topFolder = filePath.split('/')[0];
            if (!folderMap.has(topFolder)) folderMap.set(topFolder, []);
            folderMap.get(topFolder)!.push(file);
          }
        }

        // Process each top-level folder
        for (const [folderName, folderFiles] of folderMap) {
          if (uploadCancelledRef.current) break;
          const uniqueFolderName = getUniqueName(folderName, parentId);
          const response = await api.createFolder(workspaceId, uniqueFolderName, parentId);
          if (response.error) {
            toast.error(`Failed to create folder "${uniqueFolderName}": ${response.error}`);
            continue;
          }
          if (!response.data) continue;
          const newFolder = response.data;
          await refreshDocuments();
          await processFilesRecursively(folderFiles, newFolder.id, folderName);
        }
      } else {
        // Simple file upload — all files queued in a single API call
        setUploadDetail(`Queuing ${filesToUpload.length} file(s)...`);
        const response = await api.uploadKnowledgeBaseFiles(workspaceId, filesToUpload, parentId);
        if (response.error) {
          toast.error(`Upload failed: ${response.error}`);
        } else if (response.data) {
          await pollBatch(response.data.batchId, response.data.totalFiles);
          await refreshDocuments();
        }
      }

      await refreshDocuments();
      if (!uploadCancelledRef.current) toast.success(`${filesToUpload.length} file(s) queued for upload`);
      else toast.info("Upload cancelled");
    } catch (e) {
      console.error("Upload error:", e);
      if (!uploadCancelledRef.current) toast.error("Upload failed");
    } finally {
      setUploadProgress(false);
      setUploadDetail("");
      setIsUploadDialogOpen(false);
    }
  };

  // Recursive function to process folder structure
  const processFilesRecursively = async (files: File[], parentId: string, basePath: string) => {
    if (!workspaceId) return;
    const directFiles: File[] = [];
    const subfolderFiles = new Map<string, File[]>();

    for (const file of files) {
      const relativePath = file.webkitRelativePath;
      if (!relativePath.startsWith(basePath + '/')) continue;
      const remaining = relativePath.slice(basePath.length + 1);
      const parts = remaining.split('/');
      if (parts.length === 1) {
        if (validateFileType(file)) {
          directFiles.push(file);
        }
      } else {
        const subfolderPath = basePath + '/' + parts[0];
        if (!subfolderFiles.has(subfolderPath)) subfolderFiles.set(subfolderPath, []);
        subfolderFiles.get(subfolderPath)!.push(file);
      }
    }

    // Queue all direct files in one API call — BullMQ processes them one by one
    if (directFiles.length > 0 && !uploadCancelledRef.current) {
      setUploadDetail(`Queuing ${directFiles.length} file(s) in "${basePath.split('/').pop()}"...`);
      const response = await api.uploadKnowledgeBaseFiles(workspaceId, directFiles, parentId);
      if (response.error) {
        toast.error(`Failed to queue files: ${response.error}`);
      } else if (response.data) {
        await pollBatch(response.data.batchId, response.data.totalFiles);
      }
    }
    await refreshDocuments();

    // Process subfolders recursively
    for (const [subfolderPath, subFiles] of subfolderFiles) {
      if (uploadCancelledRef.current) break;
      const subfolderName = subfolderPath.split('/').pop()!;
      const uniqueSubfolderName = getUniqueName(subfolderName, parentId);
      const response = await api.createFolder(workspaceId, uniqueSubfolderName, parentId);
      if (response.error) {
        toast.error(`Failed to create folder "${uniqueSubfolderName}": ${response.error}`);
        continue;
      }
      if (!response.data) continue;
      const newFolder = response.data;
      await refreshDocuments();
      await processFilesRecursively(subFiles, newFolder.id, subfolderPath);
    }
  };

  const handleCloseUploadDialog = () => {
    if (uploadProgress) uploadCancelledRef.current = true;
    setIsUploadDialogOpen(false);
  };

  const onFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) handleFiles(e.target.files);
    e.target.value = "";
  };

  // Navigation
  const navigateToFolder = (folder: KnowledgeBaseFile) => {
    setFolderPath([...folderPath, folder]);
    setCurrentFolder(folder);
    setSearchQuery("");
  };

  const navigateUp = (index: number) => {
    if (index === -1) { setFolderPath([]); setCurrentFolder(null); }
    else { setFolderPath(folderPath.slice(0, index + 1)); setCurrentFolder(folderPath[index]); }
  };

  const handleItemClick = (doc: KnowledgeBaseFile) => {
    if (isSelectionMode) toggleSelection(doc.id, { stopPropagation: () => { } } as React.MouseEvent);
    else doc.type === 'folder' ? navigateToFolder(doc) : setSelectedFile(doc);
  };

  // Valid move targets
  const getValidMoveTargets = (): KnowledgeBaseFile[] => {
    const excludeIds = new Set<string>(selectedIds);
    for (const id of selectedIds) {
      const doc = documents.find(d => d.id === id);
      if (doc?.type === 'folder') {
        const getDescendants = (fId: string): string[] => {
          const children = documents.filter(d => d.parentId === fId && d.type === 'folder');
          return children.flatMap(c => [c.id, ...getDescendants(c.id)]);
        };
        getDescendants(id).forEach(d => excludeIds.add(d));
      }
    }
    return allFolders.filter(f => !excludeIds.has(f.id));
  };

  if (isLoading) {
    return <div className="flex-1 flex items-center justify-center bg-[var(--bg-primary)]"><Loader2 className="w-8 h-8 animate-spin text-[var(--text-muted)]" /></div>;
  }

  return (
    <div className="flex bg-[var(--bg-primary)] h-full overflow-hidden">
      {/* Left Pane */}
      <div className={cn("flex flex-col h-full transition-all duration-300", selectedFile ? "w-1/2 border-r border-[var(--border-primary)]" : "w-full")}>
        {/* Toolbar */}
        <div className="flex flex-col border-b border-[var(--border-primary)] bg-[var(--bg-primary)] px-6 py-4">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-2xl font-semibold text-[var(--text-primary)]">Knowledge Base</h1>
            <div className="flex items-center gap-2">
              <button onClick={() => setIsSelectionMode(!isSelectionMode)} className={cn("p-2.5 rounded-full border transition-colors", isSelectionMode ? "bg-blue-500 text-white border-blue-500" : "bg-[var(--bg-tertiary)] border-[var(--border-primary)] hover:bg-[var(--bg-secondary)]")} title={isSelectionMode ? "Exit Selection" : "Select Multiple"}>
                <CheckSquare className="w-5 h-5" />
              </button>
              {isSelectionMode && selectedIds.size > 0 && (
                <>
                  <button onClick={handleBulkDelete} className="px-4 py-2 bg-red-500 text-white text-sm font-medium rounded-full hover:bg-red-600 transition-colors flex items-center gap-2"><Trash2 className="w-4 h-4" /> Delete ({selectedIds.size})</button>
                  <button onClick={() => setIsMoveDialogOpen(true)} className="px-4 py-2 bg-zinc-700 text-white text-sm font-medium rounded-full hover:bg-zinc-800 transition-colors flex items-center gap-2"><Move className="w-4 h-4" /> Move ({selectedIds.size})</button>
                </>
              )}
              <div className="flex bg-[var(--bg-tertiary)] rounded-lg p-1 border border-[var(--border-primary)]">
                <button onClick={() => setViewMode("grid")} className={cn("p-1.5 rounded-md transition-all", viewMode === "grid" ? "bg-white shadow text-black" : "text-zinc-500 hover:text-zinc-900")}><GridIcon className="w-4 h-4" /></button>
                <button onClick={() => setViewMode("list")} className={cn("p-1.5 rounded-md transition-all", viewMode === "list" ? "bg-white shadow text-black" : "text-zinc-500 hover:text-zinc-900")}><ListIcon className="w-4 h-4" /></button>
              </div>
              <button onClick={() => setIsCreateFolderOpen(true)} className="p-2.5 bg-[var(--bg-tertiary)] border border-[var(--border-primary)] rounded-full hover:bg-[var(--bg-secondary)] transition-colors" title="New Folder"><FolderPlus className="w-5 h-5 text-[var(--text-primary)]" /></button>
              <button onClick={() => setIsUploadDialogOpen(true)} className="px-5 py-2.5 bg-[var(--accent-secondary)] text-[var(--text-inverse)] text-sm font-semibold rounded-full hover:opacity-90 shadow-lg shadow-[var(--accent-secondary)]/20 transition-all">Add KB</button>
            </div>
          </div>
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-sm text-[var(--text-muted)] overflow-hidden">
              <button onClick={() => navigateUp(-1)} className="hover:text-[var(--text-primary)] flex items-center px-2 py-1 rounded hover:bg-[var(--bg-tertiary)] transition-colors"><Image src="/home.svg" alt="Home" width={16} height={16} className="mr-2 opacity-60" /> Home</button>
              {folderPath.map((folder, index) => (
                <React.Fragment key={folder.id}>
                  <ChevronRight className="w-4 h-4 shrink-0 opacity-40" />
                  <button onClick={() => navigateUp(index)} className="hover:text-[var(--text-primary)] truncate max-w-[120px] px-2 py-1 rounded hover:bg-[var(--bg-tertiary)] transition-colors">{folder.name}</button>
                </React.Fragment>
              ))}
            </div>
            <div className="flex items-center gap-2">
              {isSelectionMode && <button onClick={selectAll} className="text-sm text-blue-500 hover:underline">{selectedIds.size === currentDocuments.length ? 'Deselect All' : 'Select All'}</button>}
              <div className="relative w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                <input type="text" placeholder="Search..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full pl-9 pr-4 py-1.5 bg-[var(--bg-tertiary)] border border-[var(--border-primary)] rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20 transition-all" />
              </div>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-6 bg-[var(--bg-secondary)]/30">
          {currentDocuments.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <div className="w-20 h-20 bg-[var(--bg-card)] rounded-2xl flex items-center justify-center mb-4 border border-[var(--border-primary)]"><Image src="/folder.svg" alt="Empty" width={40} height={40} className="opacity-50" /></div>
              <h3 className="text-lg font-medium text-[var(--text-primary)]">Folder is empty</h3>
              <p className="text-sm text-[var(--text-muted)] mb-6">Upload files or create folders</p>
              <button onClick={() => setIsUploadDialogOpen(true)} className="text-[var(--accent-primary)] font-medium hover:underline">Upload Files</button>
            </div>
          ) : viewMode === "grid" ? (
            <DocumentGrid documents={currentDocuments} selectedFile={selectedFile} isSelectionMode={isSelectionMode} selectedIds={selectedIds} openMenuId={openMenuId} onItemClick={handleItemClick} onToggleSelection={toggleSelection} onMenuToggle={setOpenMenuId} onNavigateFolder={navigateToFolder} onSelectFile={setSelectedFile} onDownload={handleDownload} onRename={openRenameDialog} onDelete={handleDelete} getFolderCount={getFolderCount} formatFileSize={formatFileSize} />
          ) : (
            <DocumentList documents={currentDocuments} selectedFile={selectedFile} isSelectionMode={isSelectionMode} selectedIds={selectedIds} openMenuId={openMenuId} onItemClick={handleItemClick} onToggleSelection={toggleSelection} onMenuToggle={setOpenMenuId} onNavigateFolder={navigateToFolder} onSelectFile={setSelectedFile} onDownload={handleDownload} onDelete={handleDelete} getFolderCount={getFolderCount} formatFileSize={formatFileSize} />
          )}
        </div>
      </div>

      {/* Right Pane */}
      <AnimatePresence>
        {selectedFile && (
          <RightPane selectedFile={selectedFile} onClose={() => setSelectedFile(null)} onNavigateFolder={navigateToFolder} onSelectFile={setSelectedFile} getFolderCount={getFolderCount} getFolderContents={getFolderContents} formatFileSize={formatFileSize} />
        )}
      </AnimatePresence>

      {/* Dialogs */}
      <CreateFolderDialog isOpen={isCreateFolderOpen} onClose={() => { setIsCreateFolderOpen(false); setNewFolderName(""); }} folderName={newFolderName} setFolderName={setNewFolderName} onCreate={handleCreateFolder} isCreating={isCreatingFolder} />
      <RenameDialog isOpen={isRenameDialogOpen} onClose={() => setIsRenameDialogOpen(false)} newName={newName} setNewName={setNewName} onConfirm={confirmRename} />
      <UploadDialog isOpen={isUploadDialogOpen} onClose={handleCloseUploadDialog} dragActive={dragActive} setDragActive={setDragActive} uploadProgress={uploadProgress} uploadDetail={uploadDetail} onFiles={handleFiles} onFileInputChange={onFileInputChange} fileInputRef={fileInputRef} folderInputRef={folderInputRef} />
      <MoveDialog isOpen={isMoveDialogOpen} onClose={() => setIsMoveDialogOpen(false)} folders={getValidMoveTargets()} selectedTarget={moveTargetFolder} setSelectedTarget={setMoveTargetFolder} onMove={handleBulkMove} selectedCount={selectedIds.size} getFolderPath={getFolderPath} currentParentId={getSelectedParentId()} />
      <ConfirmationDialog isOpen={confirmDialog.isOpen} title={confirmDialog.title} message={confirmDialog.message} confirmLabel={confirmDialog.confirmLabel} onConfirm={handleConfirmAction} onCancel={() => setConfirmDialog(prev => ({ ...prev, isOpen: false }))} isLoading={isProcessing} />
    </div>
  );
};

export default KnowledgeBase;
