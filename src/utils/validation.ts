export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

export function isValidMobile(mobile: string): boolean {
  const cleaned = mobile.replace(/[\s\-()]/g, '').trim();
  return /^\+?[0-9]{10,14}$/.test(cleaned);
}

export function validatePptFile(file: File, maxSizeMb: number): string | null {
  const name = file.name.toLowerCase();
  if (!name.endsWith('.ppt') && !name.endsWith('.pptx')) {
    return 'Only .ppt and .pptx PowerPoint files are allowed.';
  }
  if (file.size <= 0) {
    return 'Selected file is empty.';
  }
  const maxBytes = maxSizeMb * 1024 * 1024;
  if (file.size > maxBytes) {
    return `File size (${formatFileSize(file.size)}) exceeds the ${maxSizeMb} MB limit.`;
  }
  return null;
}

export function formatFileSize(bytes: number | null | undefined): string {
  if (!bytes || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
