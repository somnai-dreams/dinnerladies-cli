import { loadPreferences, savePreferences, resetPreferences } from "../preferences.ts";

export async function prefsCommand(args: string[]): Promise<void> {
  const subcommand = args[0];

  if (!subcommand) {
    showPreferences();
    return;
  }

  if (subcommand === "exclude") {
    const keyword = args[1];
    if (!keyword) {
      console.error("Usage: dinnerladies prefs exclude <keyword>");
      process.exit(1);
    }
    const prefs = loadPreferences();
    const lower = keyword.toLowerCase();
    if (prefs.exclude.includes(lower)) {
      console.log(`"${lower}" is already in the exclude list.`);
      return;
    }
    prefs.exclude.push(lower);
    savePreferences(prefs);
    console.log(`Added "${lower}" to exclude list.`);
    return;
  }

  if (subcommand === "prefer") {
    const keyword = args[1];
    if (!keyword) {
      console.error("Usage: dinnerladies prefs prefer <keyword>");
      process.exit(1);
    }
    const prefs = loadPreferences();
    const lower = keyword.toLowerCase();
    if (prefs.prefer.includes(lower)) {
      console.log(`"${lower}" is already in the prefer list.`);
      return;
    }
    prefs.prefer.push(lower);
    savePreferences(prefs);
    console.log(`Added "${lower}" to prefer list.`);
    return;
  }

  if (subcommand === "budget") {
    const amount = args[1];
    if (!amount) {
      console.error("Usage: dinnerladies prefs budget <amount>");
      process.exit(1);
    }
    const prefs = loadPreferences();
    const value = parseFloat(amount);
    if (isNaN(value) || value <= 0) {
      console.error("Budget must be a positive number.");
      process.exit(1);
    }
    prefs.maxBudget = value;
    savePreferences(prefs);
    console.log(`Weekly budget set to $${value.toFixed(2)}.`);
    return;
  }

  if (subcommand === "reset") {
    resetPreferences();
    console.log("Preferences reset to defaults.");
    return;
  }

  console.error(`Unknown prefs subcommand: ${subcommand}`);
  console.error("Usage: dinnerladies prefs [exclude|prefer|budget|reset]");
  process.exit(1);
}

function showPreferences(): void {
  const prefs = loadPreferences();

  console.log("\n\x1b[1mPreferences\x1b[0m\n");

  console.log("  \x1b[1mExclude:\x1b[0m");
  if (prefs.exclude.length === 0) {
    console.log("    (none)");
  } else {
    for (const keyword of prefs.exclude) {
      console.log(`    - ${keyword}`);
    }
  }

  console.log("\n  \x1b[1mPrefer:\x1b[0m");
  if (prefs.prefer.length === 0) {
    console.log("    (none)");
  } else {
    for (const keyword of prefs.prefer) {
      console.log(`    - ${keyword}`);
    }
  }

  console.log("\n  \x1b[1mMax weekly budget:\x1b[0m");
  if (prefs.maxBudget === null) {
    console.log("    (no limit)");
  } else {
    console.log(`    $${prefs.maxBudget.toFixed(2)}`);
  }

  console.log();
}
