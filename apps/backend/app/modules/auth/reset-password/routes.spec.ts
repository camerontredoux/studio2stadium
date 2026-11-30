import { db } from "#database/connection";
import { users } from "#database/schema/users";
import { mintPasswordToken } from "#modules/auth/password-tokens";
import { createDancer, login } from "#tests/helpers/premium";
import { test } from "@japa/runner";
import { eq } from "drizzle-orm";

test.group("POST /auth/password/reset", (group) => {
  let userId: string | undefined;

  group.each.teardown(async () => {
    if (userId) await db.delete(users).where(eq(users.id, userId));
  });

  test("signs out every session of the user", async ({ client }) => {
    const dancer = await createDancer();
    userId = dancer.id;
    const sessions = [
      await login(client, dancer.email),
      await login(client, dancer.email),
    ];

    const reset = await client.post("/auth/password/reset").json({
      userId: dancer.id,
      token: await mintPasswordToken("reset", dancer.id),
      password: "a-brand-new-password",
    });
    reset.assertStatus(200);

    for (const token of sessions) {
      const session = await client.get("/auth/session").bearerToken(token);
      session.assertStatus(401);
    }
  });
});
