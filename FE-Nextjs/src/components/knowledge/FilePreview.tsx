"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import { FileIcon } from "./FileIcon";
import { KnowledgeBaseFile } from "@/types/api";

interface FilePreviewProps {
    file: KnowledgeBaseFile;
    formatFileSize: (bytes: number) => string;
}

export const FilePreview: React.FC<FilePreviewProps> = ({ file, formatFileSize }) => {
    const fileType = file.type?.toLowerCase() || '';
    const fileUrl = (file as any).url || '';
    const [textContent, setTextContent] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    // Load text content for text files
    useEffect(() => {
        const loadTextContent = async () => {
            if (!fileUrl) return;
            const textTypes = ['txt', 'md', 'json', 'csv', 'js', 'ts', 'jsx', 'tsx', 'html', 'css', 'py', 'xml', 'yaml', 'yml'];
            if (textTypes.includes(fileType)) {
                setIsLoading(true);
                try {
                    const response = await fetch(fileUrl);
                    const text = await response.text();
                    setTextContent(text);
                } catch (error) {
                    console.error('Failed to load text content:', error);
                    setTextContent(null);
                } finally {
                    setIsLoading(false);
                }
            }
        };
        loadTextContent();
    }, [fileUrl, fileType]);

    // Image files - show directly using blob URL or regular URL
    if (['png', 'jpg', 'jpeg', 'gif', 'webp'].includes(fileType)) {
        return (
            <div className="space-y-4">
                <div className="bg-zinc-100 rounded-xl overflow-hidden min-h-[300px] flex items-center justify-center">
                    {fileUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                            src={fileUrl}
                            alt={file.name || 'Preview'}
                            className="max-w-full max-h-[400px] object-contain"
                        />
                    ) : (
                        <div className="text-center p-8">
                            <FileIcon type={fileType} size="lg" />
                            <p className="text-zinc-500 mt-4">Image preview not available</p>
                            <p className="text-xs text-zinc-400 mt-1">Upload the file to see preview</p>
                        </div>
                    )}
                </div>
                <FileMetadata file={file} formatFileSize={formatFileSize} />
            </div>
        );
    }

    // PDF files - use iframe with blob URL directly (browsers can render PDFs)
    if (fileType === 'pdf') {
        return (
            <div className="space-y-4">
                <div className="rounded-xl overflow-hidden border border-zinc-200 bg-white">
                    {fileUrl ? (
                        <iframe
                            src={fileUrl}
                            className="w-full h-[500px] border-0"
                            title={file.name || 'PDF Viewer'}
                        />
                    ) : (
                        <div className="flex flex-col items-center justify-center p-8 min-h-[300px] bg-zinc-50">
                            <FileIcon type="pdf" size="lg" />
                            <p className="text-zinc-700 font-medium mt-4">{file.name}</p>
                            <p className="text-xs text-zinc-500 mt-1">PDF Document</p>
                            <p className="text-xs text-zinc-400 mt-4 text-center max-w-xs">
                                Upload the file to preview it here
                            </p>
                        </div>
                    )}
                </div>
                <FileMetadata file={file} formatFileSize={formatFileSize} />
            </div>
        );
    }

    // Office documents (DOC, DOCX, XLS, XLSX, PPT, PPTX) - show info (blob URLs don't work with Google Docs)
    if (['doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx'].includes(fileType)) {
        return (
            <div className="space-y-4">
                <div className="rounded-xl overflow-hidden border border-zinc-200 bg-white">
                    <div className="flex flex-col items-center justify-center p-8 min-h-[300px] bg-gradient-to-b from-zinc-50 to-white">
                        <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-blue-100 to-blue-50 flex items-center justify-center mb-4">
                            <FileIcon type={fileType} size="lg" />
                        </div>
                        <p className="text-zinc-900 font-semibold text-lg">{file.name}</p>
                        <p className="text-sm text-zinc-500 mt-1">
                            {fileType.toUpperCase()} Document • {formatFileSize(file.size || 0)}
                        </p>
                        {fileUrl && (
                            <a
                                href={fileUrl}
                                download={file.name}
                                className="mt-6 px-6 py-2.5 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
                            >
                                Open in Default App
                            </a>
                        )}
                        <p className="text-xs text-zinc-400 mt-4 text-center max-w-sm">
                            Office documents can be opened with your default application.
                            For browser preview, the backend needs to provide a public URL.
                        </p>
                    </div>
                </div>
                <FileMetadata file={file} formatFileSize={formatFileSize} />
            </div>
        );
    }

    // Text files - show actual content
    if (['txt', 'md', 'json', 'csv', 'js', 'ts', 'jsx', 'tsx', 'html', 'css', 'py', 'xml', 'yaml', 'yml'].includes(fileType)) {
        return (
            <div className="space-y-4">
                <div className="bg-zinc-900 rounded-xl overflow-hidden">
                    <div className="flex items-center justify-between px-4 py-2 bg-zinc-800 border-b border-zinc-700">
                        <div className="flex items-center gap-2">
                            <FileIcon type={fileType} size="sm" />
                            <span className="text-zinc-300 text-sm font-medium truncate">{file.name}</span>
                        </div>
                        <span className="text-xs text-zinc-500">{formatFileSize(file.size || 0)}</span>
                    </div>
                    <div className="p-4 max-h-[400px] overflow-auto">
                        {isLoading ? (
                            <div className="flex items-center justify-center py-10">
                                <div className="w-6 h-6 border-2 border-zinc-600 border-t-blue-500 rounded-full animate-spin" />
                            </div>
                        ) : textContent ? (
                            <pre className="text-zinc-300 text-sm font-mono whitespace-pre-wrap break-words">
                                {textContent}
                            </pre>
                        ) : fileUrl ? (
                            <pre className="text-zinc-300 text-sm font-mono">Loading content...</pre>
                        ) : (
                            <pre className="text-zinc-500 text-sm font-mono">
                                No content available. Upload the file to see its content.
                            </pre>
                        )}
                    </div>
                </div>
                <FileMetadata file={file} formatFileSize={formatFileSize} />
            </div>
        );
    }

    // SVG files - show inline
    if (fileType === 'svg') {
        return (
            <div className="space-y-4">
                <div className="bg-zinc-100 rounded-xl p-8 flex items-center justify-center min-h-[200px]">
                    {fileUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={fileUrl} alt="SVG Preview" className="max-w-full max-h-[300px]" />
                    ) : (
                        <div className="text-center">
                            <FileIcon type="svg" size="lg" />
                            <p className="text-zinc-500 mt-4">SVG preview not available</p>
                        </div>
                    )}
                </div>
                <FileMetadata file={file} formatFileSize={formatFileSize} />
            </div>
        );
    }

    // Audio files
    if (['mp3', 'wav', 'ogg', 'm4a'].includes(fileType)) {
        return (
            <div className="space-y-4">
                <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-xl p-8 flex flex-col items-center justify-center min-h-[200px]">
                    <FileIcon type={fileType} size="lg" />
                    <p className="text-zinc-900 font-medium mt-4">{file.name}</p>
                    {fileUrl && (
                        <audio controls className="mt-4 w-full max-w-md">
                            <source src={fileUrl} type={`audio/${fileType}`} />
                            Your browser does not support audio playback.
                        </audio>
                    )}
                </div>
                <FileMetadata file={file} formatFileSize={formatFileSize} />
            </div>
        );
    }

    // Video files
    if (['mp4', 'webm', 'mov'].includes(fileType)) {
        return (
            <div className="space-y-4">
                <div className="bg-black rounded-xl overflow-hidden">
                    {fileUrl ? (
                        <video controls className="w-full max-h-[400px]">
                            <source src={fileUrl} type={`video/${fileType}`} />
                            Your browser does not support video playback.
                        </video>
                    ) : (
                        <div className="flex flex-col items-center justify-center p-8 min-h-[200px]">
                            <FileIcon type={fileType} size="lg" />
                            <p className="text-white mt-4">{file.name}</p>
                        </div>
                    )}
                </div>
                <FileMetadata file={file} formatFileSize={formatFileSize} />
            </div>
        );
    }

    // Default fallback for unsupported types
    return (
        <div className="space-y-4">
            <div className="bg-zinc-100 rounded-xl p-8 flex flex-col items-center justify-center min-h-[250px]">
                <FileIcon type={fileType || 'default'} size="lg" />
                <p className="text-zinc-700 font-medium mt-4">{file.name}</p>
                <p className="text-zinc-500 text-sm mt-1 capitalize">{fileType || 'Unknown'} File</p>
                {fileUrl && (
                    <a
                        href={fileUrl}
                        download={file.name}
                        className="mt-4 px-4 py-2 bg-zinc-200 text-zinc-700 rounded-lg text-sm hover:bg-zinc-300 transition-colors"
                    >
                        Download File
                    </a>
                )}
            </div>
            <FileMetadata file={file} formatFileSize={formatFileSize} />
        </div>
    );
};

// File Metadata Component
interface FileMetadataProps {
    file: KnowledgeBaseFile;
    formatFileSize: (bytes: number) => string;
}

const FileMetadata: React.FC<FileMetadataProps> = ({ file, formatFileSize }) => {
    return (
        <div className="bg-white rounded-2xl border border-zinc-200 p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-zinc-900 mb-4">File Details</h3>
            <div className="space-y-3">
                <div className="flex justify-between py-2 border-b border-zinc-100">
                    <span className="text-zinc-500">Name</span>
                    <span className="text-zinc-900 font-medium truncate max-w-[200px]">{file.name}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-zinc-100">
                    <span className="text-zinc-500">Type</span>
                    <span className="text-zinc-900 font-medium capitalize">{file.type}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-zinc-100">
                    <span className="text-zinc-500">Size</span>
                    <span className="text-zinc-900 font-medium">{formatFileSize(file.size || 0)}</span>
                </div>
                <div className="flex justify-between py-2">
                    <span className="text-zinc-500">Uploaded</span>
                    <span className="text-zinc-900 font-medium">{file.uploadedAt || 'Unknown'}</span>
                </div>
            </div>
        </div>
    );
};

export default FilePreview;
