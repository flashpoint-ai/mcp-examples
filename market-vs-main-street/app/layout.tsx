import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Market vs Main Street: what traders bet vs what people expect",
  description: "Pull prediction-market odds from Polymarket or Kalshi, then ask real people the same question through the Flashpoint MCP and see the gap.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
