import { afterEach, describe, expect, it, vi } from "vitest";
import { LocalStorageAdapter } from "../src/storage";
import { initialState } from "../src/model";

describe("browser storage adapter", () => {
  afterEach(() => { vi.unstubAllGlobals(); });
  it("round trips the local app state", async () => {
    const values = new Map<string, string>();
    vi.stubGlobal("window", { localStorage: { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => values.set(key, value) } });
    const adapter = new LocalStorageAdapter("test-state");
    const state = initialState(); state.profile.interests = "pottery";
    await adapter.save(state);
    await expect(adapter.load()).resolves.toMatchObject({ profile: { interests: "pottery" } });
  });
  it("recovers from invalid persisted JSON", async () => {
    vi.stubGlobal("window", { localStorage: { getItem: () => "{broken", setItem: () => undefined } });
    await expect(new LocalStorageAdapter().load()).resolves.toMatchObject({ profile: { bio: "" } });
  });
});
