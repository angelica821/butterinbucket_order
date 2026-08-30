import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "BM Stock Watch",
  description: "Theo dõi hàng còn / hết của Brandy Melville theo thời gian thực",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
