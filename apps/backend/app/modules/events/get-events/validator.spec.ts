import { test } from "@japa/runner";
import { validator } from "./validator.ts";

test.group("Get events validator: types", () => {
  test("splits a comma-separated list of event types", async ({ assert }) => {
    const payload = await validator.validate({ types: "audition,clinic" });
    assert.deepEqual(payload.types, ["audition", "clinic"]);
  });

  test("accepts repeated keys parsed into an array", async ({ assert }) => {
    const payload = await validator.validate({
      types: ["intensive", "convention"],
    });
    assert.deepEqual(payload.types, ["intensive", "convention"]);
  });

  test("leaves the filter off when omitted or empty", async ({ assert }) => {
    const omitted = await validator.validate({});
    const empty = await validator.validate({ types: "" });
    assert.isUndefined(omitted.types);
    assert.isUndefined(empty.types);
  });

  test("rejects a value outside the event type enum", async ({ assert }) => {
    for (const types of [
      "party",
      "audition,party",
      "Audition",
      ["clinic", 3],
    ]) {
      await assert.rejects(() => validator.validate({ types }));
    }
  });
});
