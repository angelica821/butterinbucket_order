import { NextRequest, NextResponse } from "next/server";
import { setCustomPrice, clearCustomPrice } from "@/lib/kv";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const password = req.headers.get("x-admin-password");
  if (!process.env.ADMIN_PASSWORD || password !== process.env.ADMIN_PASSWORD) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  if (!body || body.id === undefined) {
    return NextResponse.json({ error: "thiếu id sản phẩm" }, { status: 400 });
  }

  const { id, price } = body;

  if (price === null || price === "" || price === undefined) {
    await clearCustomPrice(String(id));
  } else {
    const num = Number(price);
    if (Number.isNaN(num) || num < 0) {
      return NextResponse.json({ error: "giá không hợp lệ" }, { status: 400 });
    }
    await setCustomPrice(String(id), num);
  }

  return NextResponse.json({ ok: true });
}
