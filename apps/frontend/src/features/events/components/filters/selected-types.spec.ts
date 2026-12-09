import { describe, expect, it } from "vitest";
import { selectedTypes } from "./selected-types";

describe("selectedTypes", () => {
  it("is empty when no type is selected", () => {
    expect(selectedTypes(undefined)).toEqual([]);
    expect(selectedTypes("")).toEqual([]);
    expect(selectedTypes([])).toEqual([]);
  });

  it("reads the array the router keeps in memory", () => {
    expect(selectedTypes(["audition", "clinic"])).toEqual([
      "audition",
      "clinic",
    ]);
  });

  it("reads the comma-separated string from a reloaded URL", () => {
    expect(selectedTypes("audition,clinic")).toEqual(["audition", "clinic"]);
  });
});
