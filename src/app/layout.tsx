import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "EventLite · 活动报名",
  description: "轻量的活动报名、签到与数据统计系统",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN">
      <body className="min-h-screen bg-slate-950 font-sans text-slate-100 antialiased">
        {children}
      </body>
    </html>
  );
}
