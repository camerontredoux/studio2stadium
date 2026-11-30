import { db } from "#database/connection";
import { users } from "#database/schema/users";
import { createDancer, login, PASSWORD } from "#tests/helpers/premium";
import { test } from "@japa/runner";
import { eq } from "drizzle-orm";

test.group("POST /auth/password/change", (group) => {
  let userId: string | undefined;

  group.each.teardown(async () => {
    if (userId) await db.delete(users).where(eq(users.id, userId));
  });

  test("signs out the user's other sessions and keeps the one that changed it", async ({
    client,
  }) => {
    const dancer = await createDancer();
    userId = dancer.id;
    const current = await login(client, dancer.email);
    const other = await login(client, dancer.email);

    const change = await client
      .post("/auth/password/change")
      .bearerToken(current)
      .json({ currentPassword: PASSWORD, newPassword: "a-brand-new-password" });
    change.assertStatus(204);

    const otherSession = await client.get("/auth/session").bearerToken(other);
    otherSession.assertStatus(401);
    const currentSession = await client
      .get("/auth/session")
      .bearerToken(current);
    currentSession.assertStatus(200);
  });
});
