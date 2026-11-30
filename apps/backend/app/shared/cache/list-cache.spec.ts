import { test } from "@japa/runner";
import { filteredListKey } from "./list-cache.ts";

test.group("filteredListKey", () => {
  test("gives the same key for the same search however it is built", ({
    assert,
  }) => {
    assert.equal(
      filteredListKey("dancers:list", {
        styles: ["jazz", "ballet"],
        location: "CA",
        name: undefined,
      }),
      filteredListKey("dancers:list", {
        location: "CA",
        styles: ["ballet", "jazz"],
      })
    );
  });

  test("gives different keys for different searches and prefixes", ({
    assert,
  }) => {
    const base = filteredListKey("schools:list", { location: "CA", page: 0 });

    assert.notEqual(
      base,
      filteredListKey("schools:list", { location: "CA", page: 1 })
    );
    assert.notEqual(
      base,
      filteredListKey("schools:list", { location: "NY", page: 0 })
    );
    assert.notEqual(
      base,
      filteredListKey("dancers:list", { location: "CA", page: 0 })
    );
  });
});
