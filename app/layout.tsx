import type { Metadata, Viewport } from "next";
import { DataTools } from "@/components/DataTools";
import { Nav } from "@/components/Nav";
import { StoreProvider } from "@/components/StoreProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "Exam Week, Without the Crash",
  description: "A simple, flexible daily routine checklist for hostel students during exam weeks.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#fbf8f1" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-cream">
        <StoreProvider>
          <Nav />
          <main className="mx-auto max-w-5xl px-4 py-6 sm:py-8">{children}</main>
          <DataTools />
        </StoreProvider>
      </body>
    </html>
  );
}
