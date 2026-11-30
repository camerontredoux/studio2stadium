import redis from "@adonisjs/redis/services/main";

const SESSION_AGE = 60 * 60 * 24 * 7; // 7 days

export function revokedAtKey(userId: string) {
  return `revoked:${userId}`;
}

/**
 * Marks every session of a user as stale, so each one reloads the user from
 * the database on its next request. The sessions stay signed in.
 */
export async function refreshUserSessions(userId: string): Promise<void> {
  const connection = redis.connection("session");
  const version = Date.now();
  await connection.setex(`version:${userId}`, SESSION_AGE, version);
}

/**
 * Signs out every session of a user issued before now. Returns the revocation
 * time; a session issued at or after it stays valid.
 */
export async function revokeUserSessions(userId: string): Promise<number> {
  const connection = redis.connection("session");
  const revokedAt = Date.now();
  await connection.setex(revokedAtKey(userId), SESSION_AGE, revokedAt);
  return revokedAt;
}
