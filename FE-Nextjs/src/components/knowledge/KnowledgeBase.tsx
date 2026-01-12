import React, { useState, useEffect } from "react";
import {
  FileText,
  MoreVertical,
  Upload,
  Trash2,
  Download,
  Edit3,
  X,
  Loader2,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { api } from "@/lib/api-client";
import { MockApi } from "@/app/api/mock";
import { useSelector } from "react-redux";
import { RootState } from "@/store";

interface KnowledgeDocument {
  id: string;
  name: string;
  size: string;
  type: string;
  uploadedAt: string;
}

export const KnowledgeBase: React.FC = () => {
  const [documents, setDocuments] = useState<KnowledgeDocument[]>([]);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [isUploadDialogOpen, setIsUploadDialogOpen] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);

  const currentWorkspace = useSelector(
    (state: RootState) => state.workspace.currentWorkspace
  );

  // Fetch documents from API
  useEffect(() => {
    const fetchDocuments = async () => {
      // Default to a mock workspace ID if none exists, just to show data
      const workspaceId = currentWorkspace.id;

      try {
        setIsLoading(true);
        // Try API first
        const response = await api.getKnowledgeBaseFiles(workspaceId);
        if (response.data) {
          const mappedDocs: KnowledgeDocument[] = response.data.map(
            (file: any) => ({
              id: file.id || file._id,
              name: file.name || file.filename,
              size: formatFileSize(file.size || 0),
              type: file.type || file.name?.split(".").pop() || "file",
              uploadedAt:
                file.uploadedAt ||
                file.createdAt ||
                new Date().toISOString().split("T")[0],
            })
          );
          setDocuments(mappedDocs);
        } else {
          throw new Error("No data");
        }
      } catch (e) {
        console.warn("API failed, falling back to mock", e);
      } finally {
        setIsLoading(false);
      }
    };
    fetchDocuments();
  }, [currentWorkspace?.id]);

  const handleDelete = async (id: string, name: string) => {
    try {
      await api.deleteKnowledgeBaseFile(id);
      setDocuments((prev) => prev.filter((doc) => doc.id !== id));
      setOpenMenuId(null);
      toast.success(`"${name}" deleted`);
    } catch (e) {
      console.warn("API delete failed, using mock", e);
      await MockApi.deleteKnowledgeBaseFile(id);
      setDocuments((prev) => prev.filter((doc) => doc.id !== id));
      setOpenMenuId(null);
      toast.success(`"${name}" deleted (Mock)`);
    }
  };

  const handleDownload = (name: string) => {
    setOpenMenuId(null);
    toast.success(`Downloading "${name}"`);
  };

  const handleRename = (name: string) => {
    setOpenMenuId(null);
    toast.info(`Rename "${name}" (feature coming soon)`);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFiles(e.dataTransfer.files);
    }
  };

  const handleFiles = async (files: FileList) => {
    // If no workspace, just use a dummy one for mock purposes
    const workspaceId = currentWorkspace?.id || "default-mock-workspace";

    try {
      setIsUploading(true);
      const fileArray = Array.from(files);

      // Try API upload
      // Note: This might fail if backend isn't ready, so we catch and use mock
      try {
        const response = await api.uploadKnowledgeBaseFiles(
          workspaceId,
          fileArray
        );
        if (response.data) {
          // ... handle success ...
          throw new Error("Trigger mock for now if API not ready"); // Optional force mock
        }
        throw new Error("API not ready");
      } catch (apiError) {
        // Mock Upload
        const newDocs: KnowledgeDocument[] = [];
        for (const file of fileArray) {
          const mockFile = await MockApi.uploadKnowledgeBaseFile(
            workspaceId,
            file
          );
          newDocs.push({
            id: mockFile.id,
            name: mockFile.name,
            size: formatFileSize(mockFile.size),
            type: mockFile.type,
            uploadedAt: mockFile.uploadedAt,
          });
        }
        setDocuments((prev) => [...newDocs, ...prev]);
        setIsUploadDialogOpen(false);
        toast.success(`${newDocs.length} file(s) uploaded (Mock)`);
      }
    } catch (e) {
      console.error("Failed to upload files", e);
      toast.error("Failed to upload files");
    } finally {
      setIsUploading(false);
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + " bytes";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + "kb";
    if (bytes < 1024 * 1024 * 1024)
      return (bytes / (1024 * 1024)).toFixed(1) + "mb";
    return (bytes / (1024 * 1024 * 1024)).toFixed(1) + "gb";
  };

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center bg-[var(--bg-primary)]">
        <Loader2 className="w-8 h-8 animate-spin text-[var(--text-muted)]" />
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-[var(--bg-primary)] overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-8 py-6 border-b border-[var(--border-primary)]">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--text-primary)]">
            Knowledge base
          </h1>
          {currentWorkspace && (
            <p className="text-sm text-[var(--text-muted)] mt-1">
              Workspace: {currentWorkspace.name}
            </p>
          )}
        </div>
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => setIsUploadDialogOpen(true)}
          className="px-6 py-2.5 bg-[var(--accent-secondary)] text-[var(--text-inverse)] text-sm font-semibold rounded-full hover:opacity-90 transition-colors shadow-lg shadow-[var(--accent-secondary)]/20"
        >
          Add KB
        </motion.button>
      </div>

      {/* Documents List */}
      <div className="flex-1 overflow-y-auto custom-scrollbar">
        <div className="max-w-5xl mx-auto px-8 py-6">
          {documents.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="w-16 h-16 rounded-2xl bg-[var(--bg-card)] shadow-sm border border-[var(--border-primary)] flex items-center justify-center mb-4">
                <FileText className="w-8 h-8 text-[var(--text-muted)]" />
              </div>
              <h3 className="text-lg font-medium text-[var(--text-primary)] mb-2">
                No documents yet
              </h3>
              <p className="text-sm text-[var(--text-muted)] mb-6 max-w-sm">
                Upload documents to build your knowledge base and enhance your
                AI agents' capabilities.
              </p>
              <button
                onClick={() => setIsUploadDialogOpen(true)}
                className="px-6 py-2.5 bg-[var(--accent-secondary)] text-[var(--text-inverse)] text-sm font-semibold rounded-full hover:opacity-90 transition-colors"
              >
                Upload first document
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <AnimatePresence>
                {documents.map((doc, index) => (
                  <motion.div
                    key={doc.id}
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ delay: index * 0.03 }}
                    className="group relative bg-[var(--bg-card)] rounded-2xl px-5 py-4 border border-[var(--border-primary)] hover:border-[var(--border-secondary)] hover:shadow-sm transition-all duration-200"
                  >
                    <div className="flex items-center gap-4">
                      {/* Document Icon */}
                      <div className="w-10 h-10 rounded-xl bg-[var(--bg-tertiary)] flex items-center justify-center shrink-0">
                        <FileText className="w-5 h-5 text-[var(--text-muted)]" />
                      </div>

                      {/* Document Info */}
                      <div className="flex-1 min-w-0">
                        <h3 className="text-sm font-medium text-[var(--text-primary)] truncate">
                          {doc.name}
                        </h3>
                        <p className="text-xs text-[var(--text-muted)] mt-0.5">
                          {doc.size} • {doc.type}
                        </p>
                      </div>

                      {/* Actions Menu */}
                      <div className="relative">
                        <button
                          onClick={() =>
                            setOpenMenuId(openMenuId === doc.id ? null : doc.id)
                          }
                          className="w-8 h-8 rounded-lg hover:bg-[var(--bg-tertiary)] flex items-center justify-center transition-colors opacity-0 group-hover:opacity-100"
                        >
                          <MoreVertical className="w-4 h-4 text-[var(--text-muted)]" />
                        </button>

                        <AnimatePresence>
                          {openMenuId === doc.id && (
                            <>
                              {/* Backdrop */}
                              <div
                                className="fixed inset-0 z-40"
                                onClick={() => setOpenMenuId(null)}
                              />

                              {/* Dropdown Menu */}
                              <motion.div
                                initial={{ opacity: 0, scale: 0.95, y: -10 }}
                                animate={{ opacity: 1, scale: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.95, y: -10 }}
                                transition={{
                                  type: "spring",
                                  stiffness: 300,
                                  damping: 30,
                                }}
                                className="absolute right-0 top-10 z-50 w-48 bg-white rounded-xl shadow-xl border border-black/10 overflow-hidden"
                              >
                                <button
                                  onClick={() => handleDownload(doc.name)}
                                  className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-zinc-700 hover:bg-zinc-50 transition-colors"
                                >
                                  <Download className="w-4 h-4" />
                                  Download
                                </button>
                                <button
                                  onClick={() => handleRename(doc.name)}
                                  className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-zinc-700 hover:bg-zinc-50 transition-colors"
                                >
                                  <Edit3 className="w-4 h-4" />
                                  Rename
                                </button>
                                <div className="border-t border-black/5" />
                                <button
                                  onClick={() => handleDelete(doc.id, doc.name)}
                                  className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors"
                                >
                                  <Trash2 className="w-4 h-4" />
                                  Delete
                                </button>
                              </motion.div>
                            </>
                          )}
                        </AnimatePresence>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>

      {/* Upload Dialog */}
      <AnimatePresence>
        {isUploadDialogOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsUploadDialogOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
            />

            {/* Dialog */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden">
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-5 border-b border-black/5">
                  <h2 className="text-xl font-semibold text-zinc-900">
                    Upload documents
                  </h2>
                  <button
                    onClick={() => setIsUploadDialogOpen(false)}
                    className="w-8 h-8 rounded-lg hover:bg-zinc-100 flex items-center justify-center transition-colors"
                  >
                    <X className="w-5 h-5 text-zinc-600" />
                  </button>
                </div>

                {/* Content */}
                <div className="p-6">
                  <div
                    onDragEnter={handleDrag}
                    onDragLeave={handleDrag}
                    onDragOver={handleDrag}
                    onDrop={handleDrop}
                    className={cn(
                      "relative border-2 border-dashed rounded-2xl p-12 text-center transition-all duration-200",
                      dragActive
                        ? "border-blue-500 bg-blue-50"
                        : "border-zinc-200 hover:border-zinc-300",
                      isUploading && "pointer-events-none opacity-50"
                    )}
                  >
                    <input
                      type="file"
                      multiple
                      onChange={(e) =>
                        e.target.files && handleFiles(e.target.files)
                      }
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      disabled={isUploading}
                    />

                    <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-zinc-100 flex items-center justify-center">
                      {isUploading ? (
                        <Loader2 className="w-8 h-8 text-zinc-600 animate-spin" />
                      ) : (
                        <Upload className="w-8 h-8 text-zinc-600" />
                      )}
                    </div>

                    <h3 className="text-base font-medium text-zinc-900 mb-2">
                      {isUploading
                        ? "Uploading..."
                        : dragActive
                        ? "Drop files here"
                        : "Choose files or drag & drop"}
                    </h3>
                    <p className="text-sm text-zinc-500 mb-4">
                      Supports PDF, DOCX, TXT, and more
                    </p>

                    <button
                      className="px-6 py-2.5 bg-zinc-900 text-white text-sm font-semibold rounded-full hover:bg-zinc-800 transition-colors"
                      disabled={isUploading}
                    >
                      Browse files
                    </button>
                  </div>

                  <p className="text-xs text-zinc-500 mt-4 text-center">
                    Maximum file size: 100MB per file
                  </p>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};
