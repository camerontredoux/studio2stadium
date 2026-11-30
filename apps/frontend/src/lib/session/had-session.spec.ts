import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  forgetSession,
  consumeLostSessionReason,
  rememberSession,
} from "./had-session";

describe("consumeLostSessionReason", () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, value),
      removeItem: (key: string) => store.delete(key),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("shows no banner to a visitor who never had a session", () => {
    expect(consumeLostSessionReason()).toBeUndefined();
  });

  it("shows no banner after the user logs out", () => {
    rememberSession();
    forgetSession();

    expect(consumeLostSessionReason()).toBeUndefined();
  });

  it("shows the banner once when a session ends without a log out", () => {
    rememberSession();

    expect(consumeLostSessionReason()).toBe("access_denied");
    expect(consumeLostSessionReason()).toBeUndefined();
  });
});
