// Lấy toàn bộ sản phẩm từ endpoint JSON công khai của Shopify (Brandy Melville US).
// Không cần đăng nhập, không cần chặn traffic app.

const STORE_BASE = process.env.SHOPIFY_STORE_BASE || "https://us.brandymelville.com";

export type ShopifyVariant = {
  id: number;
  title: string; // vd: "Dark Denim / XS/S"
  available: boolean;
  price: string;
};

export type ShopifyProduct = {
  id: number;
  handle: string;
  title: string;
  productType: string;
  image: string | null;
  url: string;
  price: string;
  available: boolean; // true nếu còn ít nhất 1 biến thể (size/màu)
  variants: ShopifyVariant[];
  updatedAt: string;
};

async function fetchPage(page: number) {
  const res = await fetch(
    `${STORE_BASE}/products.json?limit=250&page=${page}`,
    {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
      },
      cache: "no-store",
    }
  );
  if (!res.ok) {
    throw new Error(`Shopify trả về lỗi ${res.status} ở trang ${page}`);
  }
  const data = await res.json();
  return (data.products || []) as any[];
}

export async function fetchAllProducts(): Promise<ShopifyProduct[]> {
  const products: ShopifyProduct[] = [];
  const nowIso = new Date().toISOString();
  const MAX_PAGES = 50; // an toàn, tránh lặp vô hạn (tối đa ~12,500 sản phẩm)

  for (let page = 1; page <= MAX_PAGES; page++) {
    const items = await fetchPage(page);
    if (items.length === 0) break;

    for (const p of items) {
      const variants: ShopifyVariant[] = (p.variants || []).map((v: any) => ({
        id: v.id,
        title: v.title,
        available: Boolean(v.available),
        price: v.price,
      }));

      products.push({
        id: p.id,
        handle: p.handle,
        title: p.title,
        productType: p.product_type || "",
        image: p.images && p.images[0] ? p.images[0].src : null,
        url: `${STORE_BASE}/products/${p.handle}`,
        price: variants[0]?.price || "0",
        available: variants.some((v) => v.available),
        variants,
        updatedAt: nowIso,
      });
    }

    // Shopify trả tối đa 250/trang; nếu ít hơn nghĩa là đã hết
    if (items.length < 250) break;
  }

  return products;
}
