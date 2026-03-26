#!/usr/bin/env bun

import { menuCommand } from "./commands/menu.ts";
import { cartCommand } from "./commands/cart.ts";
import { addCommand } from "./commands/add.ts";
import { removeCommand } from "./commands/remove.ts";
import { ordersCommand } from "./commands/orders.ts";
import { suggestCommand } from "./commands/suggest.ts";
import { authCommand } from "./commands/auth.ts";
import { syncCommand } from "./commands/sync.ts";
import { prefsCommand } from "./commands/prefs.ts";

const HELP = `
dinnerladies — Dinner Ladies meal delivery CLI

Commands:
  menu       Show current menu with prices and tags
  cart       View current cart
  add        Add item to cart
  remove     Remove item from cart
  orders     Show past orders
  suggest    Generate a weekly meal suggestion
  sync       Scrape and cache nutrition data for all products
  prefs      Manage meal preferences (excludes, prefers, budget)
  auth       Set up authentication cookies

Options:
  menu --new           Filter to new items only
  menu --veg           Filter to vegetarian items only
  menu --search <term> Search menu by name
  add <id|name> [qty]  Add by variant ID or search term
  remove <id|name>     Remove by variant ID or search term
  suggest [--servings N] Fill N dinner slots based on serving sizes (default: 7)
  suggest [--min-cal N]  Minimum daily calories target (default: 1000)
  sync                 Fetch nutrition data from product pages
  prefs                Show current preferences
  prefs exclude <kw>   Add keyword to exclude list
  prefs prefer <kw>    Add keyword to prefer list
  prefs budget <amt>   Set max weekly budget
  prefs reset          Reset preferences to defaults
  auth                 Auto-extract cookies from Chrome
  auth --cookies "..." Manually provide cookie string

Examples:
  dinnerladies menu
  dinnerladies menu --new
  dinnerladies menu lasagne
  dinnerladies add "butter chicken"
  dinnerladies add 52606566269292 2
  dinnerladies cart
  dinnerladies remove "butter chicken"
  dinnerladies suggest --servings 10
  dinnerladies sync
  dinnerladies prefs exclude "fish"
  dinnerladies prefs budget 80
  dinnerladies auth
`.trim();

const commands: Record<string, (args: string[]) => Promise<void>> = {
  menu: menuCommand,
  cart: cartCommand,
  add: addCommand,
  remove: removeCommand,
  orders: ordersCommand,
  suggest: suggestCommand,
  sync: syncCommand,
  prefs: prefsCommand,
  auth: authCommand,
};

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const command = args[0];

  if (!command || command === "--help" || command === "-h" || command === "help") {
    console.log(HELP);
    process.exit(0);
  }

  const handler = commands[command];
  if (!handler) {
    console.error(`Unknown command: ${command}\n`);
    console.log(HELP);
    process.exit(1);
  }

  try {
    await handler(args.slice(1));
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`Error: ${message}`);
    process.exit(1);
  }
}

main();
