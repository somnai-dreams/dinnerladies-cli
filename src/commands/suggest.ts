import { fetchProducts } from "../client.ts";
import type { Product, ProductVariant } from "../types.ts";

const DEFAULT_SERVINGS = 7;
const DEFAULT_MIN_CAL = 1000;

type CalorieRule = { keywords: string[]; calories: number };

const CALORIE_RULES: CalorieRule[] = [
  { keywords: ["curry", "butter chicken", "biryani", "pad thai", "noodles"], calories: 650 },
  { keywords: ["lasagne", "pasta", "ragu", "meatballs"], calories: 600 },
  { keywords: ["pie", "tart", "pizza", "quesadilla", "flatbread"], calories: 550 },
  { keywords: ["kofta", "sausage roll", "fritter", "bites", "bao"], calories: 500 },
  { keywords: ["fish", "barramundi", "salmon", "prawn"], calories: 450 },
  { keywords: ["soup"], calories: 350 },
];

const DEFAULT_CALORIES = 550;

function estimateCalories(title: string): number {
  const lower = title.toLowerCase();
  for (const rule of CALORIE_RULES) {
    for (const keyword of rule.keywords) {
      if (lower.includes(keyword)) return rule.calories;
    }
  }
  return DEFAULT_CALORIES;
}

function isMeal(product: Product): boolean {
  const lower = product.title.toLowerCase();
  if (lower.includes("box for")) return false;
  if (lower.includes("gift card")) return false;
  if (lower.includes("voucher")) return false;
  const firstVariant = product.variants[0];
  if (firstVariant && parseFloat(firstVariant.price) < 8) return false;
  return true;
}

function parseServings(variant: ProductVariant): number {
  // Match "Serves N" or "Serves N-M" (use lower bound) or "Serves N (as a side)"
  const match = variant.title.match(/serves\s+(\d+)/i);
  if (match) return parseInt(match[1]!, 10);
  // "Individual" = 1 serving
  if (variant.title.toLowerCase() === "individual") return 1;
  // Default Title or unrecognized = 1 serving
  return 1;
}

function getAvailableVariant(product: Product): ProductVariant | undefined {
  return product.variants.find((v) => v.available);
}

function shuffle(arr: Product[]): Product[] {
  const shuffled = [...arr];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j]!, shuffled[i]!];
  }
  return shuffled;
}

type ScoredProduct = {
  product: Product;
  variant: ProductVariant;
  servings: number;
  weight: number;
  caloriesPerServing: number;
};

function scoreProducts(available: Product[]): ScoredProduct[] {
  const scored: ScoredProduct[] = [];
  for (const product of available) {
    const variant = getAvailableVariant(product);
    if (!variant) continue;
    const isBestSeller = product.tags.includes("Best Seller") || product.tags.includes("Best Sellers");
    const isNew = product.tags.includes("New");
    const weight = isBestSeller ? 3 : isNew ? 2 : 1;
    scored.push({
      product,
      variant,
      servings: parseServings(variant),
      weight,
      caloriesPerServing: estimateCalories(product.title),
    });
  }
  return scored;
}

function buildWeightedPool(scored: ScoredProduct[]): ScoredProduct[] {
  const pool: ScoredProduct[] = [];
  for (const item of scored) {
    for (let i = 0; i < item.weight; i++) {
      pool.push(item);
    }
  }
  return pool;
}

type PickedMeal = {
  product: Product;
  variant: ProductVariant;
  servings: number;
  caloriesPerServing: number;
};

function currentDailyCal(picked: PickedMeal[], days: number): number {
  let totalCal = 0;
  for (const meal of picked) {
    totalCal += meal.caloriesPerServing * meal.servings;
  }
  return totalCal / days;
}

function pickMeals(scored: ScoredProduct[], target: number, minCalPerDay: number): PickedMeal[] {
  const pool = buildWeightedPool(scored);
  const picked: PickedMeal[] = [];
  const seenIds = new Set<number>();
  let totalServings = 0;

  // Shuffle to randomize picks
  const shuffledPool: ScoredProduct[] = [];
  for (let i = pool.length - 1; i >= 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    shuffledPool.push(pool[j]!);
    pool[j] = pool[i]!;
  }

  // Deduplicate by product id, preserving shuffle order
  const candidates: ScoredProduct[] = [];
  for (const item of shuffledPool) {
    if (seenIds.has(item.product.id)) continue;
    seenIds.add(item.product.id);
    candidates.push(item);
  }

  const remaining = [...candidates];
  seenIds.clear();

  while (totalServings < target && remaining.length > 0) {
    const gap = target - totalServings;
    const needsMoreCal = currentDailyCal(picked, 7) < minCalPerDay && picked.length > 0;

    // Find best candidate: exact fit > smaller than gap > smallest overshoot
    let bestIdx = -1;
    let bestScore = Infinity;

    for (let i = 0; i < remaining.length; i++) {
      const item = remaining[i]!;
      if (seenIds.has(item.product.id)) continue;
      const overshoot = item.servings - gap;
      // Prefer exact fit (0), then undershoot (negative), then small overshoot
      let score = overshoot <= 0 ? overshoot : overshoot * 2;
      // When below min-cal target, boost higher-calorie meals
      if (needsMoreCal) {
        score -= item.caloriesPerServing / 100;
      }
      if (score < bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }

    if (bestIdx === -1) break;

    const chosen = remaining[bestIdx]!;
    seenIds.add(chosen.product.id);
    picked.push({
      product: chosen.product,
      variant: chosen.variant,
      servings: chosen.servings,
      caloriesPerServing: chosen.caloriesPerServing,
    });
    totalServings += chosen.servings;
    remaining.splice(bestIdx, 1);
  }

  return picked;
}

function ensureNewItem(picked: PickedMeal[], scored: ScoredProduct[]): PickedMeal[] {
  const hasNew = picked.some((m) => m.product.tags.includes("New"));
  if (hasNew || picked.length === 0) return picked;

  const pickedIds = new Set(picked.map((m) => m.product.id));
  const newItems = scored.filter((s) => s.product.tags.includes("New") && !pickedIds.has(s.product.id));
  if (newItems.length === 0) return picked;

  const randomNew = newItems[Math.floor(Math.random() * newItems.length)]!;
  // Replace the last item
  const result = [...picked];
  result[result.length - 1] = {
    product: randomNew.product,
    variant: randomNew.variant,
    servings: randomNew.servings,
    caloriesPerServing: randomNew.caloriesPerServing,
  };
  return result;
}

function parseFlag(args: string[], flag: string, fallback: number): number {
  const idx = args.indexOf(flag);
  if (idx !== -1 && args[idx + 1]) {
    return parseInt(args[idx + 1]!, 10);
  }
  return fallback;
}

export async function suggestCommand(args: string[]): Promise<void> {
  let target = parseFlag(args, "--servings", DEFAULT_SERVINGS);
  const minCalPerDay = parseFlag(args, "--min-cal", DEFAULT_MIN_CAL);

  // Positional arg fallback for servings
  if (!args.includes("--servings") && args[0] && !args[0].startsWith("--")) {
    target = parseInt(args[0], 10);
  }

  if (isNaN(target) || target < 1) {
    console.error("Invalid servings target.");
    process.exit(1);
  }

  if (isNaN(minCalPerDay) || minCalPerDay < 0) {
    console.error("Invalid --min-cal value.");
    process.exit(1);
  }

  const result = await fetchProducts();
  if (!result.ok) {
    console.error(`Failed to fetch menu: ${result.error}`);
    process.exit(1);
  }

  const available = result.data.products.filter(
    (p) => p.variants.some((v) => v.available) && isMeal(p),
  );

  if (available.length === 0) {
    console.log("No meals available.");
    return;
  }

  const scored = scoreProducts(available);
  let picked = pickMeals(scored, target, minCalPerDay);
  picked = ensureNewItem(picked, scored);

  let totalServings = 0;
  let totalPrice = 0;
  let totalCalories = 0;

  for (const meal of picked) {
    totalServings += meal.servings;
    totalPrice += parseFloat(meal.variant.price);
    totalCalories += meal.caloriesPerServing * meal.servings;
  }

  console.log(`\n\x1b[1mWeekly Suggestion\x1b[0m (${target} servings target)\n`);

  for (const meal of picked) {
    const price = parseFloat(meal.variant.price);
    const tags: string[] = [];
    if (meal.product.tags.includes("New")) tags.push("\x1b[32mNEW\x1b[0m");
    if (meal.product.tags.includes("Best Seller") || meal.product.tags.includes("Best Sellers")) tags.push("\x1b[33mBEST SELLER\x1b[0m");
    if (meal.product.tags.includes("Vegetarian")) tags.push("\x1b[36mVEG\x1b[0m");
    const tagStr = tags.length > 0 ? ` [${tags.join(", ")}]` : "";
    const titleHasServing = /serves\s+\d+/i.test(meal.product.title);
    const servingStr = meal.servings > 1 && !titleHasServing ? ` (serves ${meal.servings})` : "";
    const calStr = `\x1b[2m~${meal.caloriesPerServing} cal/serve\x1b[0m`;

    console.log(`  ${meal.product.title}${servingStr}  $${price.toFixed(2)}  ${calStr}${tagStr}  \x1b[2m#${meal.variant.id}\x1b[0m`);
  }

  const dailyCal = Math.round(totalCalories / 7);
  console.log(`\n  \x1b[1mTotal: ${totalServings} servings across ${picked.length} meals — $${totalPrice.toFixed(2)}\x1b[0m`);
  console.log(`  \x1b[1mEst. ${totalCalories} cal total — ~${dailyCal} cal/day\x1b[0m\n`);
}
