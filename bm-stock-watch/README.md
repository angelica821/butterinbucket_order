# BM Stock Watch

Web theo dõi hàng còn/hết của Brandy Melville (lấy dữ liệu công khai từ
us.brandymelville.com), cho phép bạn tự đặt giá order riêng cho từng mẫu.

Không cần biết code để triển khai — làm theo đúng các bước dưới đây.

## Cách hoạt động (tóm tắt)

1. Một route `/api/sync` sẽ gọi tới endpoint JSON công khai của Shopify
   (`us.brandymelville.com/products.json`) để lấy toàn bộ sản phẩm + tình
   trạng còn/hết của từng size/màu, rồi lưu vào một database nhỏ (Upstash
   Redis, miễn phí).
2. Route này được một dịch vụ hẹn giờ miễn phí bên ngoài (cron-job.org) gọi
   lặp lại mỗi 10-15 phút — đó là "thời gian thực" mà bạn muốn.
3. Trang chủ (`/`) đọc dữ liệu đã lưu và hiển thị dạng lưới, tự làm mới mỗi
   30 giây trên trình duyệt.
4. Trang `/admin` (có mật khẩu riêng) cho bạn nhập giá order VNĐ cho từng
   sản phẩm.

---

## BƯỚC 1 — Đưa code lên GitHub (không cần cài gì)

1. Vào https://github.com , tạo tài khoản nếu chưa có.
2. Bấm **New repository**, đặt tên (vd `bm-stock-watch`), để **Public** hoặc
   **Private** đều được, không tick gì thêm, bấm **Create repository**.
3. Trong repo vừa tạo, bấm **uploading an existing file** (hoặc **Add file →
   Upload files**).
4. Kéo thả **toàn bộ nội dung bên trong thư mục này** (không kéo cả thư mục
   cha) vào ô upload — trừ hai thư mục `node_modules` và `.next` nếu có (đã
   bị `.gitignore` loại sẵn, nhưng nếu bạn upload thủ công qua web thì cứ bỏ
   qua 2 thư mục đó, không cần chúng).
5. Bấm **Commit changes**.

## BƯỚC 2 — Deploy lên Vercel

1. Vào https://vercel.com , đăng nhập bằng chính tài khoản GitHub ở trên.
2. Bấm **Add New → Project**, chọn repo `bm-stock-watch` vừa tạo, bấm
   **Import**.
3. Ở màn hình cấu hình, cứ để mặc định (Framework Preset sẽ tự nhận là
   Next.js), bấm **Deploy**.
4. Lần deploy đầu sẽ chạy được nhưng web sẽ **chưa có dữ liệu** vì chưa có
   database và chưa đồng bộ — làm tiếp các bước dưới.

## BƯỚC 3 — Thêm database miễn phí (Upstash Redis)

1. Trong project vừa deploy trên Vercel, vào tab **Storage**.
2. Bấm **Create Database** (hoặc **Browse Marketplace**), chọn
   **Upstash — Redis**, chọn gói miễn phí, bấm **Continue/Create**.
3. Khi được hỏi **Connect to Project**, chọn đúng project `bm-stock-watch`,
   xác nhận. Vercel sẽ tự thêm các biến môi trường cần thiết
   (`UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`) — bạn không cần tự
   nhập.

## BƯỚC 4 — Thêm 2 mã bí mật của riêng bạn

1. Vào **Settings → Environment Variables** của project trên Vercel.
2. Thêm biến `SYNC_SECRET` — giá trị là một chuỗi bất kỳ do bạn tự nghĩ ra
   (vd `bm2026sync8x`), đây là "mật khẩu" để cron gọi đồng bộ dữ liệu.
3. Thêm biến `ADMIN_PASSWORD` — mật khẩu bạn sẽ dùng để đăng nhập trang
   `/admin` và đặt giá order.
4. Sau khi thêm xong, vào tab **Deployments**, bấm vào bản deploy mới nhất →
   nút **...** → **Redeploy** để các biến môi trường có hiệu lực.

## BƯỚC 5 — Chạy thử đồng bộ lần đầu

Mở trình duyệt, truy cập:

```
https://ten-du-an-cua-ban.vercel.app/api/sync?secret=GIA-TRI-SYNC_SECRET-BAN-DAT
```

(Thay `ten-du-an-cua-ban` và `GIA-TRI-SYNC_SECRET-BAN-DAT` bằng đúng của
bạn.) Nếu thấy kết quả JSON dạng `{"ok":true,"totalProducts":...}` là đã
đồng bộ thành công. Việc lấy dữ liệu toàn bộ site có thể mất 15-30 giây tuỳ
số lượng sản phẩm.

Sau đó mở trang chủ `https://ten-du-an-cua-ban.vercel.app` — sản phẩm sẽ
hiện ra, mẫu nào hết sẽ có dấu "Hết hàng".

## BƯỚC 6 — Cho web tự cập nhật định kỳ (không cần Vercel Pro)

Gói Vercel miễn phí chỉ cho lịch chạy tự động 1 lần/ngày, nên mình dùng một
dịch vụ hẹn giờ miễn phí bên ngoài để gọi URL đồng bộ mỗi 10-15 phút:

1. Vào https://cron-job.org , tạo tài khoản miễn phí.
2. Bấm **Create cronjob**.
3. Ở ô URL, dán đúng URL đồng bộ ở Bước 5:
   `https://ten-du-an-cua-ban.vercel.app/api/sync?secret=...`
4. Đặt lịch chạy mỗi 10 hoặc 15 phút.
5. Lưu lại. Từ giờ dữ liệu sẽ tự cập nhật đều đặn mà bạn không cần làm gì
   thêm.

## BƯỚC 7 — Đặt giá order

Truy cập `https://ten-du-an-cua-ban.vercel.app/admin`, nhập
`ADMIN_PASSWORD` đã đặt ở Bước 4, sau đó nhập giá VNĐ cho từng sản phẩm và
bấm **Lưu**. Giá này sẽ hiện ngay trên trang chủ, thay cho giá gốc USD.

---

## Lưu ý

- Dữ liệu lấy từ endpoint JSON công khai của chính trang bán hàng
  (`/products.json`), không xâm nhập hệ thống, không cần tài khoản — đây là
  dữ liệu Shopify cho phép truy cập công khai để hiển thị sản phẩm.
- Nếu Brandy Melville thay đổi cấu trúc website trong tương lai, route
  `/api/sync` có thể cần chỉnh lại — lúc đó quay lại nhờ hỗ trợ chỉnh tiếp.
- Giữ kín `SYNC_SECRET` và `ADMIN_PASSWORD`, không chia sẻ URL đồng bộ hay
  trang admin công khai.
