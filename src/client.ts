import type { ProductsResponse, Cart, AddToCartResponse } from "./types.ts";
import { getCookies } from "./cookies.ts";

const BASE_URL = "https://www.dinnerladies.com.au";

type FetchResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

function getHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    "Accept": "application/json",
    "Content-Type": "application/json",
    "User-Agent": "dinnerladies-cli/1.0",
  };

  const cookies = getCookies();
  if (cookies) {
    headers["Cookie"] = cookies;
  }

  return headers;
}

async function fetchJSON<T>(url: string, options?: RequestInit): Promise<FetchResult<T>> {
  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        ...getHeaders(),
        ...options?.headers,
      },
    });

    if (!response.ok) {
      return { ok: false, error: `HTTP ${response.status}: ${response.statusText}` };
    }

    const data = (await response.json()) as T;
    return { ok: true, data };
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return { ok: false, error: message };
  }
}

export async function fetchProducts(): Promise<FetchResult<ProductsResponse>> {
  return fetchJSON<ProductsResponse>(`${BASE_URL}/products.json?limit=250`);
}

export async function fetchCart(): Promise<FetchResult<Cart>> {
  return fetchJSON<Cart>(`${BASE_URL}/cart.json`);
}

export async function addToCart(variantId: number, quantity: number): Promise<FetchResult<AddToCartResponse>> {
  return fetchJSON<AddToCartResponse>(`${BASE_URL}/cart/add.js`, {
    method: "POST",
    body: JSON.stringify({ id: variantId, quantity }),
  });
}

export async function updateCartItem(variantId: number, quantity: number): Promise<FetchResult<Cart>> {
  return fetchJSON<Cart>(`${BASE_URL}/cart/change.js`, {
    method: "POST",
    body: JSON.stringify({ id: variantId, quantity }),
  });
}

export async function clearCart(): Promise<FetchResult<Cart>> {
  return fetchJSON<Cart>(`${BASE_URL}/cart/clear.js`, {
    method: "POST",
  });
}
