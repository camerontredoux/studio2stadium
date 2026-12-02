import { test } from "@japa/runner";
import { validator } from "./validator.ts";

test.group("Update portfolio validator: teamLevels", () => {
  test("accepts several team levels", async ({ assert }) => {
    const payload = await validator.validate({
      teamLevels: ["Competitive", "All Star"],
    });
    assert.deepEqual(payload.teamLevels, ["Competitive", "All Star"]);
  });

  test("accepts an empty array, null, or no value", async ({ assert }) => {
    const empty = await validator.validate({ teamLevels: [] });
    const cleared = await validator.validate({ teamLevels: null });
    const omitted = await validator.validate({});
    assert.deepEqual(empty.teamLevels, []);
    assert.isNull(cleared.teamLevels);
    assert.isUndefined(omitted.teamLevels);
  });

  test("rejects a value outside TEAM_LEVELS", async ({ assert }) => {
    await assert.rejects(() =>
      validator.validate({ teamLevels: ["Competitive", "Expert"] })
    );
  });

  test("rejects duplicates and a bare string", async ({ assert }) => {
    await assert.rejects(() =>
      validator.validate({ teamLevels: ["Club", "Club"] })
    );
    await assert.rejects(() => validator.validate({ teamLevels: "Club" }));
  });
});
