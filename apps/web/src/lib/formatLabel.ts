/**
 * Formats a backend enum, status, or snake/kebab-case key into sentence case for display.
 */
export function formatLabel(value: string | null | undefined): string {
  if (!value) return "";
  const normalized = value.trim().replace(/[_-]+/g, " ").toLowerCase();
  if (!normalized) return "";
  return normalized.charAt(0).toUpperCase() + normalized.slice(1);
}
