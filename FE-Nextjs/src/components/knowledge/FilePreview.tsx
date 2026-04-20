"use client";

import React, { useState, useEffect } from "react";
import { FileIcon } from "./FileIcon";
import { KnowledgeBaseFile } from "@/types/api";
import { Download, AlertCircle, FileText, Table } from "lucide-react";
import { formatRelativeTime } from "@/lib/utils";

interface FilePreviewProps {
    file: KnowledgeBaseFile;
    formatFileSize: (bytes: number) => string;
}

// ─── CSV Parser (no library needed) ─────────────────────────────────────────
function parseCsv(text: string): string[][] {
    const rows: string[][] = [];
    const lines = text.split(/\r?\n/);
    for (const line of lines) {
        if (!line.trim()) continue;
        // Simple CSV split — handles quoted fields
        const cells: string[] = [];
        let current = "";
        let inQuotes = false;
        for (let i = 0; i < line.length; i++) {
            const ch = line[i];
            if (ch === '"') {
                if (inQuotes && line[i + 1] === '"') { current += '"'; i++; }
                else { inQuotes = !inQuotes; }
            } else if (ch === ',' && !inQuotes) {
                cells.push(current);
                current = "";
            } else {
                current += ch;
            }
        }
        cells.push(current);
        rows.push(cells);
    }
    return rows;
}

// ─── Table Viewer ────────────────────────────────────────────────────────────
interface TableViewerProps {
    rows: string[][];
    maxRows?: number;
}
const TableViewer: React.FC<TableViewerProps> = ({ rows, maxRows = 500 }) => {
    if (!rows.length) return <p className="text-[var(--text-muted)] text-sm p-4">Empty file.</p>;
    const [headers, ...dataRows] = rows;
    const visible = dataRows.slice(0, maxRows);
    const truncated = dataRows.length > maxRows;

    return (
        <div className="overflow-auto max-h-[500px] rounded-xl border border-[var(--border-primary)] text-sm">
            <table className="w-full border-collapse min-w-max">
                <thead className="sticky top-0 z-10 bg-[var(--bg-tertiary)]">
                    <tr>
                        {headers.map((h, i) => (
                            <th key={i} className="px-3 py-2 text-left text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider border-b border-[var(--border-primary)] whitespace-nowrap">
                                {h || `Col ${i + 1}`}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {visible.map((row, ri) => (
                        <tr key={ri} className={ri % 2 === 0 ? "bg-[var(--bg-primary)]" : "bg-[var(--bg-secondary)]/40"}>
                            {headers.map((_, ci) => (
                                <td key={ci} className="px-3 py-1.5 text-[var(--text-primary)] border-b border-[var(--border-primary)]/50 whitespace-nowrap max-w-[240px] truncate">
                                    {row[ci] ?? ""}
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
            {truncated && (
                <div className="px-4 py-3 text-xs text-[var(--text-muted)] bg-[var(--bg-tertiary)] border-t border-[var(--border-primary)]">
                    Showing first {maxRows} of {dataRows.length} rows.
                </div>
            )}
        </div>
    );
};

// ─── Main FilePreview ─────────────────────────────────────────────────────────
export const FilePreview: React.FC<FilePreviewProps> = ({ file, formatFileSize }) => {
    const fileUrl = file.url || "";
    const fileType = (file.type ?? "").toLowerCase();
    const ext = (file.name ?? "").split(".").pop()?.toLowerCase() ?? fileType;

    // ── State ──────────────────────────────────────────────────────────────────
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [textContent, setTextContent] = useState<string | null>(null);
    const [tableRows, setTableRows] = useState<string[][] | null>(null);

    // ── Load content from blob URL ─────────────────────────────────────────────
    useEffect(() => {
        if (!fileUrl) { setTextContent(null); setTableRows(null); return; }

        const TEXT_EXTS = ["txt", "md", "json", "js", "ts", "jsx", "tsx", "html", "htm", "css", "py", "xml", "yaml", "yml", "sh", "bash", "log", "ini", "toml", "env", "sql", "rb", "php", "c", "cpp", "h", "java", "kt", "rs", "go", "swift", "scala", "r"];
        const CSV_EXTS = ["csv", "tsv"];
        const XLSX_EXTS = ["xlsx", "xls", "xlsm", "ods"];

        if (TEXT_EXTS.includes(ext)) {
            setIsLoading(true);
            setError(null);
            fetch(fileUrl)
                .then(r => r.text())
                .then(t => setTextContent(t))
                .catch(() => setError("Could not load file content."))
                .finally(() => setIsLoading(false));
        } else if (CSV_EXTS.includes(ext)) {
            setIsLoading(true);
            setError(null);
            fetch(fileUrl)
                .then(r => r.text())
                .then(t => setTableRows(parseCsv(t)))
                .catch(() => setError("Could not parse CSV file."))
                .finally(() => setIsLoading(false));
        } else if (XLSX_EXTS.includes(ext)) {
            setIsLoading(true);
            setError(null);
            // Dynamically import xlsx (SheetJS) so it's only loaded when needed
            import("xlsx").then(XLSX => {
                fetch(fileUrl)
                    .then(r => r.arrayBuffer())
                    .then(buf => {
                        const wb = XLSX.read(new Uint8Array(buf), { type: "array" });
                        const ws = wb.Sheets[wb.SheetNames[0]];
                        const rows: string[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: "" }) as string[][];
                        setTableRows(rows);
                    })
                    .catch(() => setError("Could not parse Excel file."))
                    .finally(() => setIsLoading(false));
            });
        }
    }, [fileUrl, ext]);

    // ── Loading spinner ────────────────────────────────────────────────────────
    const Spinner = () => (
        <div className="flex items-center justify-center py-16">
            <div className="w-7 h-7 border-2 border-[var(--border-primary)] border-t-[var(--accent-primary)] rounded-full animate-spin" />
        </div>
    );

    // ── Error state ────────────────────────────────────────────────────────────
    const ErrorBox = ({ msg }: { msg: string }) => (
        <div className="flex items-center gap-2 text-red-500 bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-800 rounded-xl px-4 py-3 text-sm">
            <AlertCircle className="w-4 h-4 shrink-0" /> {msg}
        </div>
    );

    // ─── Images ────────────────────────────────────────────────────────────────
    if (["png", "jpg", "jpeg", "gif", "webp", "avif", "bmp", "tiff", "ico"].includes(ext)) {
        return (
            <div className="space-y-4">
                <div className="bg-[var(--bg-card)] rounded-xl overflow-hidden min-h-[200px] flex items-center justify-center border border-[var(--border-primary)]">
                    {fileUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={fileUrl} alt={file.name ?? "Preview"} className="max-w-full max-h-[460px] object-contain" />
                    ) : (
                        <NoPreview label="Image preview not available" ext={ext} />
                    )}
                </div>
                <FileMetadata file={file} formatFileSize={formatFileSize} fileUrl={fileUrl} />
            </div>
        );
    }

    // ─── SVG ──────────────────────────────────────────────────────────────────
    if (ext === "svg") {
        return (
            <div className="space-y-4">
                <div className="bg-[var(--bg-card)] rounded-xl p-8 flex items-center justify-center min-h-[160px] border border-[var(--border-primary)]">
                    {fileUrl
                        // eslint-disable-next-line @next/next/no-img-element
                        ? <img src={fileUrl} alt="SVG Preview" className="max-w-full max-h-[280px]" />
                        : <NoPreview label="SVG preview not available" ext={ext} />
                    }
                </div>
                <FileMetadata file={file} formatFileSize={formatFileSize} fileUrl={fileUrl} />
            </div>
        );
    }

    // ─── PDF ──────────────────────────────────────────────────────────────────
    if (ext === "pdf") {
        return (
            <div className="space-y-4">
                <div className="rounded-xl overflow-hidden border border-[var(--border-primary)] bg-[var(--bg-card)]">
                    {fileUrl ? (
                        <iframe src={fileUrl} className="w-full h-[520px] border-0" title={file.name ?? "PDF"} />
                    ) : (
                        <NoPreview label="PDF preview not available" ext={ext} className="min-h-[200px]" />
                    )}
                </div>
                <FileMetadata file={file} formatFileSize={formatFileSize} fileUrl={fileUrl} />
            </div>
        );
    }

    // ─── Audio ────────────────────────────────────────────────────────────────
    if (["mp3", "wav", "ogg", "m4a", "aac", "flac"].includes(ext)) {
        return (
            <div className="space-y-4">
                <div className="bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-900/10 dark:to-pink-900/10 rounded-xl p-8 flex flex-col items-center justify-center min-h-[140px] border border-[var(--border-primary)]">
                    <FileIcon type={ext} size="lg" />
                    <p className="text-[var(--text-primary)] font-medium mt-4 mb-3 text-sm">{file.name}</p>
                    {fileUrl && (
                        <audio controls className="w-full max-w-md mt-2">
                            <source src={fileUrl} />
                            Your browser does not support audio playback.
                        </audio>
                    )}
                </div>
                <FileMetadata file={file} formatFileSize={formatFileSize} fileUrl={fileUrl} />
            </div>
        );
    }

    // ─── Video ────────────────────────────────────────────────────────────────
    if (["mp4", "webm", "mov", "avi", "mkv", "ogv"].includes(ext)) {
        return (
            <div className="space-y-4">
                <div className="bg-black rounded-xl overflow-hidden border border-[var(--border-primary)]">
                    {fileUrl ? (
                        <video controls className="w-full max-h-[420px]">
                            <source src={fileUrl} />
                            Your browser does not support video playback.
                        </video>
                    ) : (
                        <NoPreview label="Video preview not available" ext={ext} className="min-h-[180px]" dark />
                    )}
                </div>
                <FileMetadata file={file} formatFileSize={formatFileSize} fileUrl={fileUrl} />
            </div>
        );
    }

    // ─── CSV / TSV ────────────────────────────────────────────────────────────
    if (["csv", "tsv"].includes(ext)) {
        return (
            <div className="space-y-4">
                <SectionHeader icon={<Table className="w-4 h-4" />} label={`${ext.toUpperCase()} Spreadsheet`} filename={file.name} />
                {isLoading && <Spinner />}
                {error && <ErrorBox msg={error} />}
                {!isLoading && !error && tableRows && <TableViewer rows={tableRows} />}
                {!isLoading && !error && !tableRows && !fileUrl && (
                    <NoPreview label="CSV preview not available" ext={ext} />
                )}
                <FileMetadata file={file} formatFileSize={formatFileSize} fileUrl={fileUrl} />
            </div>
        );
    }

    // ─── Excel / Spreadsheets ─────────────────────────────────────────────────
    if (["xlsx", "xls", "xlsm", "ods"].includes(ext)) {
        return (
            <div className="space-y-4">
                <SectionHeader icon={<Table className="w-4 h-4 text-green-600" />} label={`${ext.toUpperCase()} Spreadsheet`} filename={file.name} />
                {isLoading && <Spinner />}
                {error && <ErrorBox msg={error} />}
                {!isLoading && !error && tableRows && <TableViewer rows={tableRows} />}
                {!isLoading && !error && !tableRows && !fileUrl && (
                    <NoPreview label="Excel preview not available" ext={ext} />
                )}
                <FileMetadata file={file} formatFileSize={formatFileSize} fileUrl={fileUrl} />
            </div>
        );
    }

    // ─── Text / Code ──────────────────────────────────────────────────────────
    const TEXT_EXTS = ["txt", "md", "json", "js", "ts", "jsx", "tsx", "html", "htm", "css", "py", "xml", "yaml", "yml", "sh", "bash", "log", "ini", "toml", "env", "sql", "rb", "php", "c", "cpp", "h", "java", "kt", "rs", "go", "swift", "scala", "r", "text"];
    if (TEXT_EXTS.includes(ext)) {
        return (
            <div className="space-y-4">
                <div className="bg-[var(--bg-card)] rounded-xl overflow-hidden border border-[var(--border-primary)]">
                    <div className="flex items-center justify-between px-4 py-2.5 bg-[var(--bg-tertiary)] border-b border-[var(--border-primary)]">
                        <div className="flex items-center gap-2">
                            <FileText className="w-4 h-4 text-[var(--text-muted)]" />
                            <span className="text-[var(--text-primary)] text-sm font-medium truncate">{file.name}</span>
                        </div>
                        <span className="text-xs text-[var(--text-muted)]">{ext.toUpperCase()}</span>
                    </div>
                    <div className="p-4 max-h-[480px] overflow-auto">
                        {isLoading && <Spinner />}
                        {error && <ErrorBox msg={error} />}
                        {!isLoading && !error && textContent !== null && (
                            <pre className="text-[var(--text-primary)] text-[13px] font-mono whitespace-pre-wrap break-words leading-relaxed">{textContent}</pre>
                        )}
                        {!isLoading && !error && textContent === null && !fileUrl && (
                            <p className="text-[var(--text-muted)] text-sm font-mono">No content available.</p>
                        )}
                    </div>
                </div>
                <FileMetadata file={file} formatFileSize={formatFileSize} fileUrl={fileUrl} />
            </div>
        );
    }

    // ─── Fallback: any other type (Word, PPT, ZIP, etc.) ──────────────────────
    return (
        <div className="space-y-4">
            <div className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] overflow-hidden">
                <div className="flex flex-col items-center justify-center p-10 gap-4">
                    <div className="w-20 h-20 rounded-2xl bg-[var(--bg-tertiary)] flex items-center justify-center">
                        <FileIcon type={ext || "file"} size="lg" />
                    </div>
                    <div className="text-center">
                        <p className="text-[var(--text-primary)] font-semibold">{file.name}</p>
                        <p className="text-[var(--text-muted)] text-sm mt-1">{ext.toUpperCase()} · {formatFileSize(file.size || file.fileSize || 0)}</p>
                    </div>
                    {fileUrl && (
                        <a
                            href={fileUrl}
                            download={file.name}
                            className="flex items-center gap-2 px-5 py-2.5 bg-[var(--accent-primary)] text-[var(--text-inverse)] rounded-full text-sm font-semibold hover:opacity-90 transition-all active:scale-95"
                        >
                            <Download className="w-4 h-4" />
                            Download to view
                        </a>
                    )}
                </div>
            </div>
            <FileMetadata file={file} formatFileSize={formatFileSize} fileUrl={fileUrl} />
        </div>
    );
};

// ─── Section Header ───────────────────────────────────────────────────────────
const SectionHeader = ({ icon, label, filename }: { icon: React.ReactNode; label: string; filename?: string }) => (
    <div className="flex items-center gap-2 px-4 py-2.5 bg-[var(--bg-tertiary)] rounded-xl border border-[var(--border-primary)]">
        {icon}
        <span className="text-[var(--text-primary)] text-sm font-medium truncate">{filename}</span>
        <span className="ml-auto text-xs text-[var(--text-muted)] shrink-0">{label}</span>
    </div>
);

// ─── No Preview Placeholder ───────────────────────────────────────────────────
const NoPreview = ({ label, ext, className = "", dark = false }: { label: string; ext: string; className?: string; dark?: boolean }) => (
    <div className={`flex flex-col items-center justify-center p-8 gap-3 min-h-[140px] ${className}`}>
        <FileIcon type={ext || "file"} size="lg" />
        <p className={`text-sm ${dark ? "text-zinc-400" : "text-[var(--text-muted)]"}`}>{label}</p>
    </div>
);

// ─── File Metadata ─────────────────────────────────────────────────────────────
interface FileMetadataProps {
    file: KnowledgeBaseFile;
    formatFileSize: (bytes: number) => string;
    fileUrl?: string;
}

const FileMetadata: React.FC<FileMetadataProps> = ({ file, formatFileSize, fileUrl }) => {
    const rows = [
        { label: "Name", value: file.name },
        { label: "Type", value: (file.type ?? "—").toUpperCase() },
        { label: "Size", value: formatFileSize(file.size ?? file.fileSize ?? 0) },
        { label: "Uploaded", value: formatRelativeTime(file.uploadedAt) ?? "—" },
    ];
    return (
        <div className="bg-[var(--bg-card)] rounded-2xl border border-[var(--border-primary)] p-5">
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">File Details</h3>
                {fileUrl && (
                    <a
                        href={fileUrl}
                        download={file.name}
                        className="flex items-center gap-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors px-3 py-1.5 rounded-full bg-[var(--bg-tertiary)] border border-[var(--border-primary)] hover:bg-[var(--bg-secondary)]"
                    >
                        <Download className="w-3.5 h-3.5" /> Download
                    </a>
                )}
            </div>
            <div className="space-y-0">
                {rows.map(({ label, value }, i) => (
                    <div key={label} className={`flex justify-between py-2 ${i < rows.length - 1 ? "border-b border-[var(--border-primary)]/60" : ""}`}>
                        <span className="text-xs text-[var(--text-muted)]">{label}</span>
                        <span className="text-xs text-[var(--text-primary)] font-medium truncate max-w-[200px]">{value}</span>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default FilePreview;
