import type { Metadata } from "next";
import { Inter, Newsreader, Plus_Jakarta_Sans } from "next/font/google";
import "./kit.css";
import "./globals.css";

// Same families as flashpoint.ai: Newsreader for headlines, Inter for text, Plus Jakarta Sans for buttons.
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const newsreader = Newsreader({ subsets: ["latin"], style: ["normal", "italic"], variable: "--font-newsreader", display: "swap" });
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" });

export const metadata: Metadata = {
  title: "Concept Check: test event concepts before you pitch",
  description: "Show 2 to 4 concepts (events, ads, sponsored posts) to the people you are targeting and pick the winner with data, through the Flashpoint MCP.",
};

// Optional private theme for client demos: NEXT_PUBLIC_THEME=<name> loads
// public/themes/<name>/theme.css. That folder is git-ignored.
const theme = process.env.NEXT_PUBLIC_THEME?.replace(/[^a-z0-9-]/gi, "");

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme={theme || undefined} className={`${inter.variable} ${newsreader.variable} ${jakarta.variable}`}>
      <head>{theme && <link rel="stylesheet" href={`/themes/${theme}/theme.css`} />}</head>
      <body>{children}</body>
    </html>
  );
}
