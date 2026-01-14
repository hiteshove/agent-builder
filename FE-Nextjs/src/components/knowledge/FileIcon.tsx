"use client";

import Image from "next/image";

interface FileIconProps {
    type: string;
    thumbnailUrl?: string;
    size?: 'sm' | 'md' | 'lg';
}

// Standard colors for file extensions
const colorMap: Record<string, { bg: string; text: string; border: string }> = {
    folder: { bg: 'bg-amber-50', text: 'text-amber-600', border: 'border-amber-200' },
    pdf: { bg: 'bg-red-50', text: 'text-red-600', border: 'border-red-200' },
    doc: { bg: 'bg-blue-50', text: 'text-blue-600', border: 'border-blue-200' },
    docx: { bg: 'bg-blue-50', text: 'text-blue-600', border: 'border-blue-200' },
    xls: { bg: 'bg-green-50', text: 'text-green-600', border: 'border-green-200' },
    xlsx: { bg: 'bg-green-50', text: 'text-green-600', border: 'border-green-200' },
    csv: { bg: 'bg-green-50', text: 'text-green-600', border: 'border-green-200' },
    txt: { bg: 'bg-slate-50', text: 'text-slate-600', border: 'border-slate-200' },
    md: { bg: 'bg-slate-50', text: 'text-slate-600', border: 'border-slate-200' },
    png: { bg: 'bg-purple-50', text: 'text-purple-600', border: 'border-purple-200' },
    jpg: { bg: 'bg-purple-50', text: 'text-purple-600', border: 'border-purple-200' },
    jpeg: { bg: 'bg-purple-50', text: 'text-purple-600', border: 'border-purple-200' },
    gif: { bg: 'bg-purple-50', text: 'text-purple-600', border: 'border-purple-200' },
    webp: { bg: 'bg-purple-50', text: 'text-purple-600', border: 'border-purple-200' },
    svg: { bg: 'bg-orange-50', text: 'text-orange-600', border: 'border-orange-200' },
    json: { bg: 'bg-yellow-50', text: 'text-yellow-700', border: 'border-yellow-200' },
    js: { bg: 'bg-yellow-50', text: 'text-yellow-700', border: 'border-yellow-200' },
    ts: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' },
    tsx: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' },
    jsx: { bg: 'bg-cyan-50', text: 'text-cyan-700', border: 'border-cyan-200' },
    html: { bg: 'bg-orange-50', text: 'text-orange-600', border: 'border-orange-200' },
    css: { bg: 'bg-blue-50', text: 'text-blue-500', border: 'border-blue-200' },
    py: { bg: 'bg-green-50', text: 'text-green-700', border: 'border-green-200' },
    zip: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' },
    rar: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' },
    mp3: { bg: 'bg-pink-50', text: 'text-pink-600', border: 'border-pink-200' },
    mp4: { bg: 'bg-pink-50', text: 'text-pink-600', border: 'border-pink-200' },
    default: { bg: 'bg-zinc-50', text: 'text-zinc-600', border: 'border-zinc-200' },
};

const sizeClasses = {
    sm: { container: 'w-8 h-8', text: 'text-[9px]' },
    md: { container: 'w-10 h-10', text: 'text-[11px]' },
    lg: { container: 'w-12 h-12', text: 'text-xs' },
};

export const FileIcon: React.FC<FileIconProps> = ({ type, thumbnailUrl, size = 'md' }) => {
    const lowerType = type?.toLowerCase() || '';
    const sizeClass = sizeClasses[size];

    // Special case for folders - use folder icon
    if (lowerType === 'folder') {
        return (
            <Image
                src="/folder.svg"
                alt="folder"
                width={40}
                height={40}
                className={sizeClass.container}
            />
        );
    }

    // Check if it's an image type and has thumbnail
    const isImageType = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'].includes(lowerType);
    if (isImageType && thumbnailUrl) {
        return (
            <div className={`${sizeClass.container} rounded-lg overflow-hidden border border-zinc-200`}>
                <Image
                    src={thumbnailUrl}
                    alt="thumbnail"
                    width={48}
                    height={48}
                    className="w-full h-full object-cover"
                />
            </div>
        );
    }

    const colors = colorMap[lowerType] || colorMap.default;
    const displayExt = lowerType.toUpperCase().slice(0, 4); // Max 4 chars

    return (
        <div className={`${sizeClass.container} rounded-lg ${colors.bg} border ${colors.border} flex items-center justify-center shadow-sm`}>
            <span className={`${sizeClass.text} font-bold ${colors.text} tracking-tight`}>{displayExt}</span>
        </div>
    );
};

export default FileIcon;
