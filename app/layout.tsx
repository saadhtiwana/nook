import type { Metadata } from "next";
import { Schibsted_Grotesk } from "next/font/google";
import { Footer } from "@/components/Footer";
import { NavBar } from "@/components/NavBar";
import { Providers } from "./providers";
import "./globals.css";

const grotesk = Schibsted_Grotesk({ subsets: ["latin"], variable: "--font-grotesk" });

export const metadata: Metadata = {
  title: { default: "Nook: campus study rooms", template: "%s | Nook" },
  description: "Find a study room on campus and book a time slot.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={grotesk.variable}>
      <body className="flex min-h-dvh flex-col">
        <Providers>
          <NavBar />
          <main className="flex flex-1 flex-col">{children}</main>
        </Providers>
        <Footer />
      </body>
    </html>
  );
}
