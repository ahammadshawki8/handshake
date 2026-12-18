// Shared formatting for every surface.
export const usd = (n) => `USD ${Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
export const hrs = (n) => `${Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 2 })} h`;

export function ago(iso) {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 90) return 'just now';
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

// "Can we add multilingual support?" -> "Multilingual support". A plain rule, no AI: the PM can edit it.
export function scopeName(summary) {
  const s = String(summary || '')
    .trim()
    .replace(/\?+$/, '')
    .replace(/^(please\s+)?((can|could|would)\s+(we|you)\s+(please\s+)?)?(add|have|get|build|include|make)\s+(a|an|the|some)?\s*/i, '');
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : String(summary || '');
}
