import cache from "@adonisjs/cache/services/main";
import { createHash } from "node:crypto";

export const SCHOOL_LISTS_TAG = "schools:lists";

/**
 * A cache key for one filtered list request. Key order and the order of
 * values in a multi-value filter do not change the key, so the same search
 * shares one entry however the client builds its query string.
 */
export function filteredListKey(
  prefix: string,
  filters: Record<string, unknown>
): string {
  const normalized = Object.keys(filters)
    .filter((key) => filters[key] !== undefined)
    .sort()
    .map((key) => {
      const value = filters[key];
      return [key, Array.isArray(value) ? [...value].sort() : value];
    });
  const hash = createHash("sha1")
    .update(JSON.stringify(normalized))
    .digest("hex");
  return `${prefix}:${hash}`;
}

export const PUBLIC_ORGS_KEY = "orgs:public-list";

/** Drops the cached public `GET /orgs` list after an Org is added, edited or removed. */
export async function forgetPublicOrgs() {
  await cache.delete({ key: PUBLIC_ORGS_KEY });
}

/** Drops every cached `GET /schools` response, filtered or not. */
export async function forgetSchoolLists() {
  await cache.deleteByTag({ tags: [SCHOOL_LISTS_TAG] });
}
