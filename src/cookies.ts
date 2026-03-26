import { Database } from "bun:sqlite";
import { pbkdf2Sync, createDecipheriv } from "crypto";
import { execSync } from "child_process";
import { join } from "path";
import { homedir } from "os";
import { existsSync, copyFileSync, unlinkSync, readFileSync, writeFileSync, mkdirSync } from "fs";
import type { CookieStore } from "./types.ts";

const CHROME_COOKIE_DB = join(
  homedir(),
  ".config/google-chrome/Default/Cookies",
);

const COOKIE_STORE_PATH = join(
  homedir(),
  ".config/dinnerladies-cli/cookies.json",
);

const DOMAIN = "dinnerladies.com.au";

function getChromePassword(): string {
  try {
    return execSync("secret-tool lookup application chrome", {
      encoding: "utf-8",
      stdio: ["pipe", "pipe", "pipe"],
    }).trim();
  } catch {
    return "peanuts";
  }
}

function decryptValue(encrypted: Buffer, key: Buffer): string | null {
  if (encrypted.length <= 3) return null;

  const prefix = encrypted.subarray(0, 3).toString("ascii");
  if (prefix !== "v10" && prefix !== "v11") return null;

  const data = encrypted.subarray(3);
  const iv = Buffer.alloc(16, 0x20);

  try {
    const decipher = createDecipheriv("aes-128-cbc", key, iv);
    const decrypted = Buffer.concat([
      decipher.update(data),
      decipher.final(),
    ]);
    return decrypted.toString("utf-8");
  } catch {
    return null;
  }
}

export function extractChromeCookies(): string | null {
  if (!existsSync(CHROME_COOKIE_DB)) {
    console.error("Chrome cookie database not found at:", CHROME_COOKIE_DB);
    return null;
  }

  const tmpDb = "/tmp/dinnerladies-cookies-tmp.sqlite";

  try {
    copyFileSync(CHROME_COOKIE_DB, tmpDb);
  } catch (e) {
    console.error("Failed to copy Chrome cookie database:", e);
    return null;
  }

  try {
    const password = getChromePassword();
    const key = pbkdf2Sync(password, "saltysalt", 1, 16, "sha1");

    const db = new Database(tmpDb, { readonly: true });
    const rows = db
      .query(
        `SELECT name, encrypted_value FROM cookies WHERE host_key LIKE '%${DOMAIN}%'`,
      )
      .all() as Array<{ name: string; encrypted_value: Buffer }>;
    db.close();

    const cookies: Record<string, string> = {};
    for (const row of rows) {
      if (row.encrypted_value && row.encrypted_value.length > 3) {
        const value = decryptValue(
          Buffer.from(row.encrypted_value),
          key,
        );
        if (value) {
          cookies[row.name] = value;
        }
      }
    }

    if (Object.keys(cookies).length === 0) return null;

    return Object.entries(cookies)
      .map(([name, value]) => `${name}=${value}`)
      .join("; ");
  } catch (e) {
    console.error("Failed to extract cookies:", e);
    return null;
  } finally {
    try {
      unlinkSync(tmpDb);
    } catch {}
  }
}

export function saveCookies(cookies: string): void {
  const dir = join(homedir(), ".config/dinnerladies-cli");
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }

  const store: CookieStore = {
    cookies,
    domain: DOMAIN,
    updated_at: new Date().toISOString(),
  };

  writeFileSync(COOKIE_STORE_PATH, JSON.stringify(store, null, 2));
}

export function loadCookies(): string | null {
  try {
    const raw = readFileSync(COOKIE_STORE_PATH, "utf-8");
    const store = JSON.parse(raw) as CookieStore;
    return store.cookies;
  } catch {
    return null;
  }
}

export function getCookies(): string | null {
  const stored = loadCookies();
  if (stored) return stored;

  const extracted = extractChromeCookies();
  if (extracted) {
    saveCookies(extracted);
    return extracted;
  }

  return null;
}
