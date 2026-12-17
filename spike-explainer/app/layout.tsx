import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Spike Explainer: charts show the what, people tell you why",
  description: "Watch GitHub stars, Hacker News, news coverage and Wikipedia for spikes, then ask real people why through the Flashpoint MCP.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
