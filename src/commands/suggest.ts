import { fetchProducts } from "../client.ts";
import type { Product } from "../types.ts";

const MEALS_PER_WEEK = 7;

function isMeal(product: Product): boolean {
  // Exclude bundles/boxes and gift cards based on title patterns
  const lower = product.title.toLowerCase();
  if (lower.includes("box for")) return false;
  if (lower.includes("gift card")) return false;
  if (lower.includes("voucher")) return false;
  // Exclude sides/desserts that aren't main meals (heuristic: low price < $10)
  const firstVariant = product.variants[0];
  if (firstVariant && parseFloat(firstVariant.price) < 8) return false;
  return true;
}

function shuffle(arr: Product[]): Product[] {
  const shuffled = [...arr];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j]!, shuffled[i]!];
  }
  return shuffled;
}

export async function suggestCommand(args: string[]): Promise<void> {
  const count = args[0] ? parseInt(args[0], 10) : MEALS_PER_WEEK;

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

  // Score products: bestsellers get weight 3, new items get weight 2, others get 1
  const weighted: Product[] = [];
  for (const p of available) {
    const isBestSeller = p.tags.includes("Best Seller") || p.tags.includes("Best Sellers");
    const isNew = p.tags.includes("New");
    const weight = isBestSeller ? 3 : isNew ? 2 : 1;
    for (let i = 0; i < weight; i++) {
      weighted.push(p);
    }
  }

  // Shuffle and deduplicate to pick unique meals
  const shuffled = shuffle(weighted);
  const picked: Product[] = [];
  const seenIds = new Set<number>();

  for (const p of shuffled) {
    if (seenIds.has(p.id)) continue;
    seenIds.add(p.id);
    picked.push(p);
    if (picked.length >= count) break;
  }

  // Ensure at least one new item if available
  const hasNew = picked.some((p) => p.tags.includes("New"));
  if (!hasNew) {
    const newItems = available.filter((p) => p.tags.includes("New") && !seenIds.has(p.id));
    if (newItems.length > 0 && picked.length > 0) {
      const randomNew = newItems[Math.floor(Math.random() * newItems.length)]!;
      picked[picked.length - 1] = randomNew;
    }
  }

  console.log(`\n\x1b[1mWeekly Suggestion\x1b[0m (${picked.length} meals)\n`);

  let total = 0;
  for (const product of picked) {
    const variant = product.variants.find((v) => v.available);
    const price = variant ? parseFloat(variant.price) : 0;
    total += price;

    const tags: string[] = [];
    if (product.tags.includes("New")) tags.push("\x1b[32mNEW\x1b[0m");
    if (product.tags.includes("Best Seller") || product.tags.includes("Best Sellers")) tags.push("\x1b[33mBEST SELLER\x1b[0m");
    if (product.tags.includes("Vegetarian")) tags.push("\x1b[36mVEG\x1b[0m");
    const tagStr = tags.length > 0 ? ` [${tags.join(", ")}]` : "";

    console.log(`  ${product.title}  $${price.toFixed(2)}${tagStr}  \x1b[2m#${variant?.id ?? product.id}\x1b[0m`);
  }

  console.log(`\n  \x1b[1mEstimated total: $${total.toFixed(2)}\x1b[0m\n`);
}
