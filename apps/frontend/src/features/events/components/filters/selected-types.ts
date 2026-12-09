import type { FilterValue } from "@/components/shared/filters/types";

/**
 * The event types in the `types` search param. The router keeps an array
 * while the app runs, but a reloaded URL (`?types=audition,clinic`) parses
 * back as one comma-separated string, so accept both.
 */
export function selectedTypes(value: FilterValue): string[] {
  if (!value) return [];
  const parts = Array.isArray(value) ? value : [value];
  return parts
    .flatMap((part) => part.split(","))
    .map((part) => part.trim())
    .filter(Boolean);
}
