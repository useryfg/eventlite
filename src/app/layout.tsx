import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "天津能源 · 文娱活动平台",
    template: "%s · 天津能源文娱",
  },
  description:
    "天津能源集团文娱部门职工活动平台：发现活动、在线报名、扫码签到、查看统计。",
};

export const viewport: Viewport = {
  themeColor: "#06211c",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN">
      <body className="min-h-screen bg-[#f5f6f2] font-sans text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
