import { NextRequest, NextResponse } from "next/server";
import { fetchAllProducts } from "@/lib/shopify";
import { saveProducts } from "@/lib/kv";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

// Route này được gọi định kỳ bởi một dịch vụ cron bên ngoài (vd cron-job.org)
// để lấy dữ liệu mới nhất từ Brandy Melville và lưu vào KV.
// Bắt buộc phải có ?secret=... đúng với SYNC_SECRET, nếu không sẽ bị từ chối.
export async function GET(req: NextRequest) {
  const secret = req.nextUrl.searchParams.get("secret");
  if (!process.env.SYNC_SECRET || secret !== process.env.SYNC_SECRET) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  try {
    const products = await fetchAllProducts();
    await saveProducts(products);
    return NextResponse.json({
      ok: true,
      totalProducts: products.length,
      inStock: products.filter((p) => p.available).length,
      soldOut: products.filter((p) => !p.available).length,
      syncedAt: new Date().toISOString(),
    });
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err?.message || "unknown error" },
      { status: 500 }
    );
  }
}
