import { REPORT_CATEGORY_LABELS, REPORT_STATUS_LABELS } from '@clearpath/shared';

export const categoryLabel = (category: string) => REPORT_CATEGORY_LABELS[category] || category;
export const statusLabel = (status: string) => REPORT_STATUS_LABELS[status] || status;

export function relativeTime(value: string) {
  const elapsed = Date.now() - new Date(value).getTime();
  if (!Number.isFinite(elapsed)) return value;
  const minutes = Math.round(elapsed / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.round(hours / 24);
  return days === 1 ? 'yesterday' : `${days} days ago`;
}

export function localDateTimeValue(date = new Date()) {
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}
