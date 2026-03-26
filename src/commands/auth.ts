import { extractChromeCookies, saveCookies, loadCookies } from "../cookies.ts";

function parseArgs(args: string[]): { cookies: string | null } {
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === "--cookies" && args[i + 1]) {
      return { cookies: args[i + 1]! };
    }
  }
  return { cookies: null };
}

export async function authCommand(args: string[]): Promise<void> {
  const { cookies } = parseArgs(args);

  if (cookies) {
    saveCookies(cookies);
    console.log("Cookies saved.");
    return;
  }

  // Auto-extract from Chrome
  console.log("Extracting cookies from Chrome...");
  const extracted = extractChromeCookies();

  if (!extracted) {
    console.error("No cookies found for dinnerladies.com.au in Chrome.");
    console.error("\nManual alternative:");
    console.error('  dinnerladies auth --cookies "cookie_string_here"');
    process.exit(1);
  }

  saveCookies(extracted);
  const cookieCount = extracted.split(";").length;
  console.log(`Saved ${cookieCount} cookies for dinnerladies.com.au.`);

  // Verify stored
  const loaded = loadCookies();
  if (loaded) {
    console.log("Cookies stored and verified.");
  }
}
