import { test } from "@japa/runner";
import { validator } from "./validator.ts";

test.group("Explore dancers validator: gradYear", () => {
  test("parses a four-digit year from the query string", async ({ assert }) => {
    const payload = await validator.validate({ gradYear: "2027" });
    assert.strictEqual(payload.gradYear, 2027);
  });

  test("treats an empty value (All years) as no filter", async ({ assert }) => {
    const payload = await validator.validate({ gradYear: "" });
    assert.isUndefined(payload.gradYear);
  });

  test("rejects a value that is not a year", async ({ assert }) => {
    for (const gradYear of ["abc", "27", "2027.5", "20270"]) {
      await assert.rejects(() => validator.validate({ gradYear }));
    }
  });
});

test.group("Explore dancers validator: teamLevels", () => {
  test("splits a comma-separated list of TEAM_LEVELS", async ({ assert }) => {
    const payload = await validator.validate({
      teamLevels: "Competitive,All Star",
    });
    assert.deepEqual(payload.teamLevels, ["Competitive", "All Star"]);
  });

  test("leaves the filter off when omitted", async ({ assert }) => {
    const payload = await validator.validate({});
    assert.isUndefined(payload.teamLevels);
  });

  test("rejects a value outside TEAM_LEVELS", async ({ assert }) => {
    for (const teamLevels of ["Expert", "Club,Expert", "club"]) {
      await assert.rejects(() => validator.validate({ teamLevels }));
    }
  });
});
