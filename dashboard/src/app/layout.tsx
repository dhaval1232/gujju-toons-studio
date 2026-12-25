import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Gujju Toons | Creator Analytics Dashboard",
  description: "YouTube Shorts & Instagram Reels analytics dashboard for @GujjuToons",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="gu">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
