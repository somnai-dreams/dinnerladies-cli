import { addToCart, fetchProducts } from "../client.ts";

function parseArgs(args: string[]): { productId: string | null; quantity: number } {
  const productId = args[0] ?? null;
  const quantity = args[1] ? parseInt(args[1], 10) : 1;
  return { productId, quantity };
}

export async function addCommand(args: string[]): Promise<void> {
  const { productId, quantity } = parseArgs(args);

  if (!productId) {
    console.error("Usage: dinnerladies add <product-id|search-term> [quantity]");
    process.exit(1);
  }

  if (isNaN(quantity) || quantity < 1) {
    console.error("Quantity must be a positive number.");
    process.exit(1);
  }

  let variantId = parseInt(productId, 10);

  // If not a numeric ID, search by name
  if (isNaN(variantId)) {
    const result = await fetchProducts();
    if (!result.ok) {
      console.error(`Failed to fetch products: ${result.error}`);
      process.exit(1);
    }

    const term = productId.toLowerCase();
    const matches = result.data.products.filter(
      (p) =>
        p.title.toLowerCase().includes(term) &&
        p.variants.some((v) => v.available),
    );

    if (matches.length === 0) {
      console.error(`No available product matching "${productId}".`);
      process.exit(1);
    }

    if (matches.length > 1) {
      console.error(`Multiple products match "${productId}":`);
      for (const m of matches) {
        console.error(`  ${m.title}  #${m.variants[0]?.id ?? m.id}`);
      }
      console.error("\nSpecify the variant ID directly.");
      process.exit(1);
    }

    const product = matches[0]!;
    const available = product.variants.find((v) => v.available);
    if (!available) {
      console.error(`"${product.title}" is sold out.`);
      process.exit(1);
    }

    variantId = available.id;
    console.log(`Adding: ${product.title} ($${available.price})`);
  }

  const result = await addToCart(variantId, quantity);
  if (!result.ok) {
    console.error(`Failed to add to cart: ${result.error}`);
    process.exit(1);
  }

  console.log(`Added ${quantity}x to cart (variant #${variantId}).`);
}
