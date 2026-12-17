import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ad Creative Loop: write, test, keep the winner, repeat",
  description: "An agent writes ad variants, tests them with your audience through the Flashpoint MCP, keeps the winner and tries again.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
