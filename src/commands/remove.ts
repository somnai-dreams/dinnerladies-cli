import { updateCartItem, fetchCart } from "../client.ts";

export async function removeCommand(args: string[]): Promise<void> {
  const idArg = args[0];

  if (!idArg) {
    console.error("Usage: dinnerladies remove <variant-id|search-term>");
    process.exit(1);
  }

  let variantId = parseInt(idArg, 10);

  // If not a numeric ID, search cart by name
  if (isNaN(variantId)) {
    const cartResult = await fetchCart();
    if (!cartResult.ok) {
      console.error(`Failed to fetch cart: ${cartResult.error}`);
      process.exit(1);
    }

    const term = idArg.toLowerCase();
    const matches = cartResult.data.items.filter((item) =>
      item.product_title.toLowerCase().includes(term),
    );

    if (matches.length === 0) {
      console.error(`No cart item matching "${idArg}".`);
      process.exit(1);
    }

    if (matches.length > 1) {
      console.error(`Multiple cart items match "${idArg}":`);
      for (const m of matches) {
        console.error(`  ${m.product_title}  #${m.variant_id}`);
      }
      console.error("\nSpecify the variant ID directly.");
      process.exit(1);
    }

    variantId = matches[0]!.variant_id;
    console.log(`Removing: ${matches[0]!.product_title}`);
  }

  const result = await updateCartItem(variantId, 0);
  if (!result.ok) {
    console.error(`Failed to remove from cart: ${result.error}`);
    process.exit(1);
  }

  console.log(`Removed variant #${variantId} from cart.`);
}
