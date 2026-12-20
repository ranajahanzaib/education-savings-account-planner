import type { Metadata } from "next";
import "./style.css";
export const metadata: Metadata = {
  title: "Ledger · ESA Wallet Planner",
  description: "Local education funding planning workspace",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
