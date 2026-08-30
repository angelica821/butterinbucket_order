"use client";

import { useEffect, useMemo, useState } from "react";

type Variant = {
  id: number;
  title: string;
  available: boolean;
  price: string;
};

type Product = {
  id: number;
  handle: string;
  title: string;
  productType: string;
  image: string | null;
  url: string;
  price: string;
  available: boolean;
  variants: Variant[];
  customPrice: number | null;
};

const REFRESH_MS = 30_000; // tự làm mới mỗi 30 giây

function formatVnd(n: number) {
  return n.toLocaleString("vi-VN") + "đ";
}

export default function HomePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [lastSync, setLastSync] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [hideSoldOut, setHideSoldOut] = useState(false);
  const [loaded, setLoaded] = useState(false);

  async function load() {
    try {
      const res = await fetch("/api/products", { cache: "no-store" });
      const data = await res.json();
      setProducts(data.products || []);
      setLastSync(data.lastSync || null);
    } finally {
      setLoaded(true);
    }
  }

  useEffect(() => {
    load();
    const id = setInterval(load, REFRESH_MS);
    return () => clearInterval(id);
  }, []);

  const filtered = useMemo(() => {
    let list = products;
    if (hideSoldOut) list = list.filter((p) => p.available);
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.productType.toLowerCase().includes(q)
      );
    }
    return list;
  }, [products, query, hideSoldOut]);

  const inStockCount = products.filter((p) => p.available).length;

  return (
    <div className="wrap">
      <header className="signboard">
        <div>
          <h1>BM Stock Watch</h1>
          <div className="sub">Brandy Melville — hàng còn / hết theo thời gian thực</div>
        </div>
        <div className="sync-pill">
          <span className="dot" />
          {lastSync
            ? `Cập nhật lúc ${new Date(lastSync).toLocaleString("vi-VN")}`
            : loaded
            ? "Chưa có dữ liệu — chờ lần đồng bộ đầu tiên"
            : "Đang tải..."}
        </div>
      </header>

      <div className="controls">
        <input
          className="search"
          placeholder="Tìm theo tên sản phẩm..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button
          className="toggle"
          data-active={hideSoldOut}
          onClick={() => setHideSoldOut((v) => !v)}
        >
          {hideSoldOut ? "Đang ẩn hàng hết" : "Ẩn hàng hết"}
        </button>
      </div>

      <div className="count-strip">
        {products.length} mẫu tổng — {inStockCount} còn hàng —{" "}
        {products.length - inStockCount} hết hàng
        {query || hideSoldOut ? ` — đang hiển thị ${filtered.length}` : ""}
      </div>

      {loaded && products.length === 0 && (
        <div className="empty">
          Chưa có dữ liệu sản phẩm. Cron đồng bộ có thể chưa chạy lần nào —
          xem hướng dẫn trong README để kiểm tra.
        </div>
      )}

      <div className="grid">
        {filtered.map((p) => (
          <article key={p.id} className={`tag ${p.available ? "" : "sold-out"}`}>
            <span className="hole" />
            {!p.available && <span className="stamp">Hết hàng</span>}
            {p.image ? (
              <img className="thumb" src={p.image} alt={p.title} loading="lazy" />
            ) : (
              <div className="thumb placeholder">Không có ảnh</div>
            )}
            <div className="type">{p.productType || "Brandy Melville"}</div>
            <h3>{p.title}</h3>
            <div className="prices">
              {p.customPrice !== null ? (
                <>
                  <span className="price-orig">${p.price}</span>
                  <span className="price-custom">{formatVnd(p.customPrice)}</span>
                </>
              ) : (
                <span className="price-only">${p.price}</span>
              )}
            </div>
            <div className="variants">
              {p.variants.map((v) => (
                <span key={v.id} className={`vchip ${v.available ? "" : "out"}`}>
                  {v.title}
                </span>
              ))}
            </div>
            <a className="view" href={p.url} target="_blank" rel="noreferrer">
              Xem gốc ↗
            </a>
          </article>
        ))}
      </div>
    </div>
  );
}
