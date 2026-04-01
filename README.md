# dinnerladies-cli

CLI for [Dinner Ladies](https://www.dinnerladies.com.au/), a Canberra meal delivery service. Browse the menu, manage your cart, get weekly meal suggestions with nutrition data, and set dietary preferences.

## Install

```bash
bun install
```

## Usage

```bash
# Set up auth (extracts cookies from Chrome)
bun run src/cli.ts auth

# Browse menu
bun run src/cli.ts menu
bun run src/cli.ts menu --new
bun run src/cli.ts menu --veg
bun run src/cli.ts menu --search lasagne

# Cart management
bun run src/cli.ts add "butter chicken"
bun run src/cli.ts cart
bun run src/cli.ts remove "butter chicken"

# Weekly meal suggestions (fills dinner slots by serving size)
bun run src/cli.ts suggest
bun run src/cli.ts suggest --servings 10

# Nutrition data
bun run src/cli.ts sync

# Preferences
bun run src/cli.ts prefs
bun run src/cli.ts prefs exclude "fish"
bun run src/cli.ts prefs prefer "chicken"
bun run src/cli.ts prefs budget 80

# Past orders
bun run src/cli.ts orders
```

## License

MIT
