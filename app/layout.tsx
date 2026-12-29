import type { Metadata } from "next";
import { NavBar } from "@/components/NavBar";
import { Providers } from "./providers";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Nook: campus study rooms", template: "%s | Nook" },
  description: "Find a study room on campus and book a time slot.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="flex min-h-dvh flex-col">
        <Providers>
          <NavBar />
          <main className="flex flex-1 flex-col">{children}</main>
        </Providers>
        <footer className="border-t border-rule px-4 py-6 text-center text-sm text-slate">Malik Saad Hayat, FA23-BCS-046</footer>
      </body>
    </html>
  );
}
