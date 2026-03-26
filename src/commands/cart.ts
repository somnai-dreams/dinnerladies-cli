import { fetchCart } from "../client.ts";

export async function cartCommand(_args: string[]): Promise<void> {
  const result = await fetchCart();
  if (!result.ok) {
    console.error(`Failed to fetch cart: ${result.error}`);
    process.exit(1);
  }

  const cart = result.data;

  if (cart.item_count === 0) {
    console.log("\nCart is empty.\n");
    return;
  }

  console.log(`\n\x1b[1mCart\x1b[0m (${cart.item_count} items)\n`);

  for (const item of cart.items) {
    const price = `$${(item.final_price / 100).toFixed(2)}`;
    const linePrice = `$${(item.final_line_price / 100).toFixed(2)}`;
    const qty = item.quantity > 1 ? ` x${item.quantity}` : "";
    const variant = item.variant_title ? ` (${item.variant_title})` : "";

    console.log(`  ${item.product_title}${variant}${qty}  ${price}${qty ? ` = ${linePrice}` : ""}  \x1b[2m#${item.variant_id}\x1b[0m`);
  }

  console.log(`\n  \x1b[1mTotal: $${(cart.total_price / 100).toFixed(2)}\x1b[0m\n`);
}
