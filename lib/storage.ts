import AsyncStorage from "@react-native-async-storage/async-storage";
import type { AppState } from "./types";
import { DEFAULT_STATE } from "./types";

const STORAGE_KEY = "@ecosplit_data";

export async function loadState(): Promise<AppState> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    // Merge with defaults to handle missing fields after updates
    return {
      settings: { ...DEFAULT_STATE.settings, ...parsed.settings },
      transactions: parsed.transactions ?? [],
      categories: parsed.categories ?? DEFAULT_STATE.categories,
      stores: parsed.stores ?? DEFAULT_STATE.stores,
      fixedCosts: parsed.fixedCosts ?? [],
      settlements: parsed.settlements ?? [],
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export async function saveState(state: AppState): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.error("Failed to save state:", e);
  }
}

export async function clearState(): Promise<void> {
  try {
    await AsyncStorage.removeItem(STORAGE_KEY);
  } catch (e) {
    console.error("Failed to clear state:", e);
  }
}

export async function exportData(): Promise<string> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    return raw ?? JSON.stringify(DEFAULT_STATE);
  } catch {
    return JSON.stringify(DEFAULT_STATE);
  }
}

export async function importData(json: string): Promise<AppState> {
  const parsed = JSON.parse(json) as AppState;
  await saveState(parsed);
  return parsed;
}
