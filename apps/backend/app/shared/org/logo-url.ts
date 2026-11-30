import { imageUrl } from "#utils/image-url";

/** An Org logo key from the admin upload, e.g. `avatar/<user id>/<uuid>`. */
export const ORG_LOGO_KEY = /^avatar\/[0-9a-f-]{36}\/[0-9a-f-]{36}$/;

/**
 * The URL to show an Org's logo at. Logos are stored as uploaded image keys
 * and served at avatar size; Orgs whose logo was set before uploads keep the
 * full URL an admin pasted, which is returned as it is.
 */
export function orgLogoUrl(stored: string | null | undefined) {
  if (!stored) return null;
  if (/^https?:\/\//i.test(stored)) return stored;
  return imageUrl(stored, "avatar");
}
