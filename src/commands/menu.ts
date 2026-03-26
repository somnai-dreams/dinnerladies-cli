import { fetchProducts } from "../client.ts";
import type { Product } from "../types.ts";

function parseArgs(args: string[]): { newOnly: boolean; vegetarian: boolean; search: string | null } {
  let newOnly = false;
  let vegetarian = false;
  let search: string | null = null;

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === "--new") {
      newOnly = true;
    } else if (arg === "--veg" || arg === "--vegetarian") {
      vegetarian = true;
    } else if (arg === "--search" || arg === "-s") {
      search = args[i + 1] ?? null;
      i++;
    } else if (!arg?.startsWith("--")) {
      search = arg ?? null;
    }
  }

  return { newOnly, vegetarian, search };
}

function formatTags(product: Product): string {
  const tags: string[] = [];
  for (const tag of product.tags) {
    if (tag === "New") tags.push("\x1b[32mNEW\x1b[0m");
    else if (tag === "Best Seller" || tag === "Best Sellers") tags.push("\x1b[33mBEST SELLER\x1b[0m");
    else if (tag === "Vegetarian") tags.push("\x1b[36mVEG\x1b[0m");
    else if (tag === "Microwavable") tags.push("\x1b[35mMICROWAVE\x1b[0m");
  }
  return tags.length > 0 ? ` [${tags.join(", ")}]` : "";
}

function getVariantInfo(product: Product): string {
  const variants = product.variants.filter((v) => v.available);
  if (variants.length === 0) return "\x1b[31mSOLD OUT\x1b[0m";

  if (variants.length === 1) {
    const v = variants[0]!;
    const price = `$${v.price}`;
    const compare = v.compare_at_price && parseFloat(v.compare_at_price) > 0 ? ` \x1b[2m(was $${v.compare_at_price})\x1b[0m` : "";
    return `${price}${compare}`;
  }

  const prices = variants.map((v) => parseFloat(v.price));
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  if (min === max) return `$${min.toFixed(2)}`;
  return `$${min.toFixed(2)} - $${max.toFixed(2)}`;
}

function getServingSizes(product: Product): string {
  const variants = product.variants.filter(
    (v) => v.title !== "Default Title" && v.available,
  );
  if (variants.length <= 1) return "";
  return ` (${variants.map((v) => v.title).join(", ")})`;
}

export async function menuCommand(args: string[]): Promise<void> {
  const { newOnly, vegetarian, search } = parseArgs(args);

  const result = await fetchProducts();
  if (!result.ok) {
    console.error(`Failed to fetch menu: ${result.error}`);
    process.exit(1);
  }

  let products = result.data.products;

  if (newOnly) {
    products = products.filter((p) => p.tags.includes("New"));
  }

  if (vegetarian) {
    products = products.filter((p) => p.tags.includes("Vegetarian"));
  }

  if (search) {
    const term = search.toLowerCase();
    products = products.filter(
      (p) =>
        p.title.toLowerCase().includes(term) ||
        p.body_html.toLowerCase().includes(term) ||
        p.tags.some((t) => t.toLowerCase().includes(term)),
    );
  }

  if (products.length === 0) {
    console.log("No items found matching your criteria.");
    return;
  }

  console.log(`\n\x1b[1mDinner Ladies Menu\x1b[0m (${products.length} items)\n`);

  for (const product of products) {
    const available = product.variants.some((v) => v.available);
    const variantInfo = getVariantInfo(product);
    const tags = formatTags(product);
    const sizes = getServingSizes(product);
    const idStr = `\x1b[2m#${product.variants[0]?.id ?? product.id}\x1b[0m`;

    if (!available) {
      console.log(`  \x1b[2m${product.title}\x1b[0m  ${variantInfo}  ${idStr}`);
    } else {
      console.log(`  ${product.title}${sizes}  ${variantInfo}${tags}  ${idStr}`);
    }
  }

  console.log();
}
