import { fetchProducts } from "../client.ts";
import { scrapeNutrition, loadNutritionCache, saveNutritionCache } from "../nutrition.ts";

const DELAY_MS = 300;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function syncCommand(_args: string[]): Promise<void> {
  const result = await fetchProducts();
  if (!result.ok) {
    console.error(`Failed to fetch menu: ${result.error}`);
    process.exit(1);
  }

  const products = result.data.products;
  const cache = loadNutritionCache();
  let scraped = 0;
  let cached = 0;
  let failed = 0;

  console.log(`\nSyncing nutrition data for ${products.length} products...\n`);

  for (let i = 0; i < products.length; i++) {
    const product = products[i]!;
    const handle = product.handle;

    if (handle in cache) {
      cached++;
      continue;
    }

    process.stdout.write(`  [${i + 1}/${products.length}] ${product.title}... `);

    const data = await scrapeNutrition(handle);
    cache[handle] = data;

    if (data) {
      console.log(`${data.calories} cal (${data.energyKj} kJ)`);
      scraped++;
    } else {
      console.log("no nutrition data");
      failed++;
    }

    if (i < products.length - 1) {
      await sleep(DELAY_MS);
    }
  }

  saveNutritionCache(cache);

  console.log(`\nDone: ${scraped} scraped, ${cached} already cached, ${failed} no data`);
  console.log(`Total cached: ${Object.keys(cache).length} products\n`);
}
