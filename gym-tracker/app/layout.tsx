import type { Metadata, Viewport } from "next";
import { Poppins } from "next/font/google";
import { BottomNav } from "@/components/bottom-nav";
import "./globals.css";

const poppins = Poppins({
  subsets: ["latin", "latin-ext"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-poppins",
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
    <html lang="vi" className={`${poppins.variable} h-full`}>
      {/* pb chừa chỗ cho bottom nav (56px) + home indicator iPhone */}
      <body className="min-h-full pb-[calc(72px+env(safe-area-inset-bottom))] font-sans antialiased">
        {children}
        <BottomNav />
      </body>
    </html>
  );
}
