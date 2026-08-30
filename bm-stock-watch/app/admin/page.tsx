"use client";

import { useEffect, useMemo, useState } from "react";

type Variant = { id: number; title: string; available: boolean; price: string };
type Product = {
  id: number;
  title: string;
  productType: string;
  image: string | null;
  price: string;
  available: boolean;
  variants: Variant[];
  customPrice: number | null;
};

export default function AdminPage() {
  const [password, setPassword] = useState("");
  const [authed, setAuthed] = useState(false);
  const [err, setErr] = useState("");
  const [products, setProducts] = useState<Product[]>([]);
  const [query, setQuery] = useState("");
  const [drafts, setDrafts] = useState<Record<number, string>>({});
  const [savedId, setSavedId] = useState<number | null>(null);

  useEffect(() => {
    const saved = sessionStorage.getItem("bm_admin_pw");
    if (saved) {
      setPassword(saved);
      setAuthed(true);
    }
  }, []);

  useEffect(() => {
    if (authed) loadProducts();
  }, [authed]);

  async function loadProducts() {
    const res = await fetch("/api/products", { cache: "no-store" });
    const data = await res.json();
    setProducts(data.products || []);
  }

  async function tryLogin(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    // Kiểm tra mật khẩu bằng cách thử lưu giá cho một id giả — nếu 401 thì sai
    const res = await fetch("/api/admin/price", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-admin-password": password },
      body: JSON.stringify({ id: "__ping__", price: null }),
    });
    if (res.status === 401) {
      setErr("Sai mật khẩu.");
      return;
    }
    if (!res.ok) {
      setErr("Có lỗi ở máy chủ (kiểm tra biến môi trường KV/ADMIN_PASSWORD).");
      return;
    }
    sessionStorage.setItem("bm_admin_pw", password);
    setAuthed(true);
  }

  async function savePrice(id: number) {
    const raw = drafts[id];
    const price = raw === "" || raw === undefined ? null : Number(raw);
    const res = await fetch("/api/admin/price", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-admin-password": password },
      body: JSON.stringify({ id, price }),
    });
    if (res.ok) {
      setSavedId(id);
      setTimeout(() => setSavedId((cur) => (cur === id ? null : cur)), 1200);
      loadProducts();
    }
  }

  const filtered = useMemo(() => {
    if (!query.trim()) return products;
    const q = query.trim().toLowerCase();
    return products.filter((p) => p.title.toLowerCase().includes(q));
  }, [products, query]);

  if (!authed) {
    return (
      <div className="admin-gate">
        <h1>Đăng nhập quản trị</h1>
        {err && <div className="err">{err}</div>}
        <form onSubmit={tryLogin}>
          <input
            type="password"
            placeholder="Mật khẩu admin"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button type="submit">Vào trang quản trị</button>
        </form>
      </div>
    );
  }

  return (
    <div className="wrap">
      <header className="signboard">
        <div>
          <h1>Quản trị giá</h1>
          <div className="sub">Đặt giá order riêng cho từng mẫu</div>
        </div>
      </header>

      <div className="controls">
        <input
          className="search"
          placeholder="Tìm sản phẩm..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      <table className="admin-table">
        <thead>
          <tr>
            <th></th>
            <th>Sản phẩm</th>
            <th>Trạng thái</th>
            <th>Giá gốc</th>
            <th>Giá order (VNĐ)</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {filtered.map((p) => (
            <tr key={p.id}>
              <td>{p.image && <img src={p.image} alt={p.title} />}</td>
              <td>{p.title}</td>
              <td>
                <span className={`status-badge ${p.available ? "in" : "out"}`}>
                  {p.available ? "Còn hàng" : "Hết hàng"}
                </span>
              </td>
              <td>${p.price}</td>
              <td>
                <input
                  type="number"
                  min={0}
                  placeholder={p.customPrice ? String(p.customPrice) : "chưa đặt"}
                  value={drafts[p.id] ?? (p.customPrice ?? "")}
                  onChange={(e) =>
                    setDrafts((d) => ({ ...d, [p.id]: e.target.value }))
                  }
                />
              </td>
              <td>
                <button
                  className={`save-btn ${savedId === p.id ? "saved" : ""}`}
                  onClick={() => savePrice(p.id)}
                >
                  {savedId === p.id ? "Đã lưu" : "Lưu"}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
