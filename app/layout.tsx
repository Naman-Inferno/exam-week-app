import type { Metadata, Viewport } from "next";
import { DM_Sans, Nunito, Red_Hat_Mono } from "next/font/google";
import { DataTools } from "@/components/DataTools";
import { Nav } from "@/components/Nav";
import { OnboardingModal } from "@/components/OnboardingModal";
import { PwaRegister } from "@/components/PwaRegister";
import { ShortcutsDialog } from "@/components/ShortcutsDialog";
import { StoreProvider } from "@/components/StoreProvider";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import "./globals.css";

const nunito = Nunito({ subsets: ["latin"], weight: ["600", "700", "800"], variable: "--font-nunito" });
const dmSans = DM_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-dm-sans" });
const redHatMono = Red_Hat_Mono({ subsets: ["latin"], weight: ["500", "600"], variable: "--font-red-hat-mono" });

export const metadata: Metadata = {
  title: "Exam Week, Without the Crash",
  description: "A calm, realistic exam-week companion for hostel students.",
  manifest: "/manifest.json",
  icons: { icon: "/icon.svg" },
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbf6ec" },
    { media: "(prefers-color-scheme: dark)", color: "#121a16" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${nunito.variable} ${dmSans.variable} ${redHatMono.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=block"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-cream text-ink">
        <StoreProvider>
          <PwaRegister />
          <div className="flex min-h-screen flex-col md:flex-row">
            <Nav />
            <div className="flex min-w-0 flex-1 flex-col pb-24 md:pb-0">
              <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-6 sm:px-6 sm:py-8">{children}</main>
              <DataTools />
            </div>
          </div>
          <OnboardingModal />
          <ShortcutsDialog />
        </StoreProvider>
      </body>
    </html>
  );
}
