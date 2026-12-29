import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Gujju Toons | Creator Analytics Dashboard",
  description: "YouTube Shorts, Instagram Reels & Facebook Page analytics dashboard for Gujju Toons",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
