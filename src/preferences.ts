import { existsSync, readFileSync, writeFileSync, mkdirSync } from "fs";
import { join } from "path";
import { homedir } from "os";
import type { Preferences } from "./types.ts";

const PREFS_PATH = join(homedir(), ".config/dinnerladies-cli/preferences.json");

const DEFAULT_EXCLUDES = [
  "fish",
  "prawn",
  "salmon",
  "barramundi",
  "seafood",
  "bouillabaisse",
  "gratin",
];

function defaultPreferences(): Preferences {
  return {
    exclude: [...DEFAULT_EXCLUDES],
    prefer: [],
    maxBudget: null,
  };
}

export function loadPreferences(): Preferences {
  try {
    const raw = readFileSync(PREFS_PATH, "utf-8");
    const parsed = JSON.parse(raw) as Preferences;
    return {
      exclude: parsed.exclude ?? [...DEFAULT_EXCLUDES],
      prefer: parsed.prefer ?? [],
      maxBudget: parsed.maxBudget ?? null,
    };
  } catch {
    return defaultPreferences();
  }
}

export function savePreferences(prefs: Preferences): void {
  const dir = join(homedir(), ".config/dinnerladies-cli");
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }
  writeFileSync(PREFS_PATH, JSON.stringify(prefs, null, 2));
}

export function resetPreferences(): Preferences {
  const prefs = defaultPreferences();
  savePreferences(prefs);
  return prefs;
}
