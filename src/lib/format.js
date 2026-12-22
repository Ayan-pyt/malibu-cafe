export const taka = (n) => `৳${Number(n || 0).toLocaleString('en-US')}`;

export function timeAgo(date) {
  const s = Math.max(0, Math.round((Date.now() - date.getTime()) / 1000));
  if (s < 45) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  return `${h}h ${m % 60}m ago`;
}

export const clock = (date) =>
  date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

export const lineLabel = (l) =>
  [l.name, l.variant, l.flavor].filter(Boolean).join(' · ');

export const STATUS = {
  new: { label: 'New', customer: 'Order received' },
  preparing: { label: 'Preparing', customer: 'Being prepared' },
  ready: { label: 'Ready', customer: 'Ready! Collect at the counter' },
  done: { label: 'Completed', customer: 'Completed — enjoy!' },
  cancelled: { label: 'Cancelled', customer: 'Cancelled — please ask our staff' },
};
