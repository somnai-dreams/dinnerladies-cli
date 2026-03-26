import { existsSync, readFileSync, writeFileSync, mkdirSync } from "fs";
import { join } from "path";
import { homedir } from "os";
import type { NutritionData, NutritionCache } from "./types.ts";

const CACHE_PATH = join(homedir(), ".config/dinnerladies-cli/nutrition-cache.json");
const BASE_URL = "https://www.dinnerladies.com.au";

export function loadNutritionCache(): NutritionCache {
  try {
    const raw = readFileSync(CACHE_PATH, "utf-8");
    return JSON.parse(raw) as NutritionCache;
  } catch {
    return {};
  }
}

export function saveNutritionCache(cache: NutritionCache): void {
  const dir = join(homedir(), ".config/dinnerladies-cli");
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }
  writeFileSync(CACHE_PATH, JSON.stringify(cache, null, 2));
}

function parseNumber(text: string): number {
  const match = text.match(/([\d.]+)/);
  if (!match) return 0;
  return parseFloat(match[1]!);
}

function parseNutritionTable(html: string): NutritionData | null {
  // Find the nutrition table
  const tableMatch = html.match(/<table[^>]*class="[^"]*nutrition_table[^"]*"[^>]*>([\s\S]*?)<\/table>/i);
  if (!tableMatch) return null;

  const tableContent = tableMatch[1]!;

  // Extract serving size from header row
  const servingMatch = tableContent.match(/Serving\s*Size:\s*([\d.]+)\s*g/i);
  const servingSizeG = servingMatch ? parseFloat(servingMatch[1]!) : 0;

  // Extract rows - each <tr> has <td>LABEL</td><td>PER SERVING</td><td>PER 100g</td>
  const rows = tableContent.match(/<tr[^>]*>([\s\S]*?)<\/tr>/gi);
  if (!rows) return null;

  let energyKj = 0;
  let proteinG = 0;
  let fatG = 0;
  let carbG = 0;
  let sodiumMg = 0;

  for (const row of rows) {
    const cells = row.match(/<td[^>]*>([\s\S]*?)<\/td>/gi);
    if (!cells || cells.length < 2) continue;

    const labelRaw = cells[0]!.replace(/<[^>]*>/g, "").trim().toUpperCase();
    const perServingRaw = cells[1]!.replace(/<[^>]*>/g, "").trim();

    if (labelRaw.includes("ENERGY")) {
      energyKj = parseNumber(perServingRaw);
    } else if (labelRaw === "PROTEIN") {
      proteinG = parseNumber(perServingRaw);
    } else if (labelRaw.includes("FAT") && !labelRaw.includes("SATURATED")) {
      fatG = parseNumber(perServingRaw);
    } else if (labelRaw.includes("CARBOHYDRATE")) {
      carbG = parseNumber(perServingRaw);
    } else if (labelRaw.includes("SODIUM")) {
      sodiumMg = parseNumber(perServingRaw);
    }
  }

  if (energyKj === 0) return null;

  return {
    energyKj,
    calories: Math.round(energyKj / 4.184),
    proteinG,
    fatG,
    carbG,
    sodiumMg,
    servingSizeG,
  };
}

export async function scrapeNutrition(handle: string): Promise<NutritionData | null> {
  try {
    const response = await fetch(`${BASE_URL}/products/${handle}`, {
      headers: {
        "User-Agent": "dinnerladies-cli/1.0",
      },
    });

    if (!response.ok) return null;

    const html = await response.text();
    return parseNutritionTable(html);
  } catch {
    return null;
  }
}
