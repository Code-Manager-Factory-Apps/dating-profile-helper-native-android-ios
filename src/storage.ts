import { invoke } from "@tauri-apps/api/core";
import { AppState, initialState } from "./model";

// StorageAdapter keeps the browser build usable without loading Tauri globals.
export interface StorageAdapter { load(): Promise<AppState>; save(state: AppState): Promise<void> }
const native = (): boolean => typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
function normalizeState(value: unknown): AppState {
  const defaults = initialState();
  if (!value || typeof value !== "object") return defaults;
  const candidate = value as Partial<AppState>;
  const profile = candidate.profile && typeof candidate.profile === "object" ? candidate.profile : defaults.profile;
  const prompts = Array.isArray(profile.prompts) ? profile.prompts.slice(0, 3) : defaults.profile.prompts;
  while (prompts.length < 3) prompts.push("");
  return {
    profile: { ...defaults.profile, ...profile, prompts: prompts as [string, string, string] },
    variants: Array.isArray(candidate.variants) ? candidate.variants.filter((item) => item && typeof item.id === "string" && typeof item.text === "string") : [],
    lastRefresh: typeof candidate.lastRefresh === "string" ? candidate.lastRefresh : null,
  };
}

export class LocalStorageAdapter implements StorageAdapter {
  constructor(private readonly key = "good-company-state") {}
  async load(): Promise<AppState> {
    try {
      const raw = window.localStorage.getItem(this.key);
      return raw ? normalizeState(JSON.parse(raw)) : initialState();
    } catch { return initialState(); }
  }
  async save(state: AppState): Promise<void> { window.localStorage.setItem(this.key, JSON.stringify(state)); }
}

export class TauriStorageAdapter implements StorageAdapter {
  async load(): Promise<AppState> {
    const value = await invoke<AppState | null>("load_state");
    return normalizeState(value);
  }
  async save(state: AppState): Promise<void> { await invoke("save_state", { data: state }); }
}

export class ResilientStorageAdapter implements StorageAdapter {
  private readonly browser = new LocalStorageAdapter();
  async load(): Promise<AppState> {
    if (!native()) return this.browser.load();
    try { return await new TauriStorageAdapter().load(); } catch { return this.browser.load(); }
  }
  async save(state: AppState): Promise<void> {
    if (!native()) return this.browser.save(state);
    try { await new TauriStorageAdapter().save(state); }
    catch { await this.browser.save(state); }
  }
}
