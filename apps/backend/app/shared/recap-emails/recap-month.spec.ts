import { test } from "@japa/runner";
import { DateTime } from "luxon";
import { previousMonth } from "./recap-month.ts";

const DENVER = "America/Denver";

function denver(iso: string): Date {
  return DateTime.fromISO(iso, { zone: DENVER }).toJSDate();
}

test.group("previousMonth", () => {
  test("a January 1 run covers December in Denver time", ({ assert }) => {
    const month = previousMonth(denver("2027-01-01T00:00:00"));

    assert.equal(month.label, "December 2026");
    assert.equal(month.start.toISOString(), "2026-12-01T07:00:00.000Z");
    assert.equal(month.end.toISOString(), "2027-01-01T07:00:00.000Z");
  });

  test("a tick just before midnight on the 1st still covers the month that ended", ({
    assert,
  }) => {
    const month = previousMonth(denver("2026-12-31T23:59:59.990"));

    assert.equal(month.label, "December 2026");
  });
});
