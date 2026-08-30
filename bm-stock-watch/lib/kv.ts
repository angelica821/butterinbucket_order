import { Redis } from "@upstash/redis";
import type { ShopifyProduct } from "./shopify";

// Redis.fromEnv() tự đọc biến môi trường do tích hợp "Upstash for Redis"
// trên Vercel Marketplace tạo ra (KV_REST_API_URL / KV_REST_API_TOKEN
// hoặc UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN).
const kv = Redis.fromEnv();

const PRODUCTS_KEY = "bm:products";
const META_KEY = "bm:last_sync";
const PRICES_KEY = "bm:custom_prices";

export async function saveProducts(products: ShopifyProduct[]) {
  await kv.set(PRODUCTS_KEY, products);
  await kv.set(META_KEY, new Date().toISOString());
}

export async function loadProducts(): Promise<ShopifyProduct[]> {
  const data = await kv.get<ShopifyProduct[]>(PRODUCTS_KEY);
  return data || [];
}

export async function loadLastSync(): Promise<string | null> {
  return (await kv.get<string>(META_KEY)) || null;
}

export type CustomPrices = Record<string, number>;

export async function loadCustomPrices(): Promise<CustomPrices> {
  const data = await kv.get<CustomPrices>(PRICES_KEY);
  return data || {};
}

export async function setCustomPrice(productId: string, price: number) {
  const prices = await loadCustomPrices();
  prices[productId] = price;
  await kv.set(PRICES_KEY, prices);
}

export async function clearCustomPrice(productId: string) {
  const prices = await loadCustomPrices();
  delete prices[productId];
  await kv.set(PRICES_KEY, prices);
}
