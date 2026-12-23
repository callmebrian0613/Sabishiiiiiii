import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import { BottomNav } from "@/components/bottom-nav";
import "./globals.css";

// Font phải có subset `vietnamese`. Google Fonts tách ế ộ ữ ẳ ợ… ra subset riêng;
// thiếu nó thì chữ có dấu không được tải và trình duyệt lấy font hệ thống thay thế —
// chữ có dấu và không dấu thành hai font khác nhau, lẫn lộn ngay giữa từ.
//
// Poppins (dùng trước đây) KHÔNG có subset vietnamese — nó chỉ có devanagari/latin/latin-ext,
// nên mọi chữ có dấu trong app chưa bao giờ là Poppins. Đừng quay lại dùng nó.
// Đổi sang font khác thì chỉ cần sửa ở đây; tên biến `--font-app` giữ nguyên.
const appFont = Be_Vietnam_Pro({
  subsets: ["latin", "latin-ext", "vietnamese"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-app",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Gym Tracker",
  description: "Theo dõi lịch tập gym cá nhân",
  appleWebApp: { capable: true, title: "Gym Tracker", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover", // để dùng safe-area trên iPhone (notch / home indicator)
  themeColor: "#2771e7",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi" className={`${appFont.variable} h-full`}>
      {/* pb chừa chỗ cho bottom nav (56px) + home indicator iPhone */}
      <body className="min-h-full pb-[calc(72px+env(safe-area-inset-bottom))] font-sans antialiased">
        {children}
        <BottomNav />
      </body>
    </html>
  );
}
