export async function ordersCommand(_args: string[]): Promise<void> {
  // Shopify account pages are server-rendered HTML — no public JSON API for order history.
  // Would need to scrape /account/orders with an authenticated session.
  console.log("\x1b[33mOrders require a logged-in Shopify session.\x1b[0m");
  console.log("Visit: https://www.dinnerladies.com.au/account/orders");
  console.log("\nNote: Shopify doesn't expose order history via a public JSON API.");
  console.log("A future version could scrape the account page with session cookies.");
}
