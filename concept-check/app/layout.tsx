import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Concept Check: test event concepts before you pitch",
  description: "Show 2 or 3 event concepts to target shoppers and pick the winner with data, through the Flashpoint MCP.",
};

// Optional private theme for client demos: NEXT_PUBLIC_THEME=<name> loads
// public/themes/<name>/theme.css. That folder is git-ignored.
const theme = process.env.NEXT_PUBLIC_THEME?.replace(/[^a-z0-9-]/gi, "");

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme={theme || undefined}>
      <head>{theme && <link rel="stylesheet" href={`/themes/${theme}/theme.css`} />}</head>
      <body>{children}</body>
    </html>
  );
}
