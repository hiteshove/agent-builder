export const formatFileSize = (bytes: number | null | undefined): string => {
  if (!bytes || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, exponent);
  const precision = value >= 10 || exponent === 0 ? 0 : 1;
  return `${value.toFixed(precision)} ${units[exponent]}`;
};

export const inferFileTypeLabel = (mimeType?: string | null, filename?: string | null): string => {
  if (mimeType && mimeType !== 'application/octet-stream') {
    return mimeType.split('/').pop() || mimeType;
  }

  if (filename?.includes('.')) {
    const extension = filename.split('.').pop();
    return extension ? extension.toUpperCase() : 'FILE';
  }

  return 'FILE';
};
