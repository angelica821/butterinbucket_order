import { NextResponse } from "next/server";
import { loadProducts, loadCustomPrices, loadLastSync } from "@/lib/kv";

export const dynamic = "force-dynamic";

export async function GET() {
  const [products, prices, lastSync] = await Promise.all([
    loadProducts(),
    loadCustomPrices(),
    loadLastSync(),
  ]);

  const merged = products.map((p) => ({
    ...p,
    customPrice: prices[String(p.id)] ?? null,
  }));

  return NextResponse.json({ products: merged, lastSync });
}
