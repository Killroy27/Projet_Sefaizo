import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Toaster } from "sonner";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "SEFAIZO — Réservez vos soins beauté à Abidjan",
  description:
    "Marketplace de réservation instantanée pour coiffure, maquillage et soins beauté à Abidjan, Côte d'Ivoire. Salon ou domicile.",
  keywords: [
    "coiffure Abidjan",
    "beauté Côte d'Ivoire",
    "réservation salon",
    "domicile coiffure",
    "SEFAIZO",
  ],
  openGraph: {
    title: "SEFAIZO — Réservez vos soins beauté à Abidjan",
    description:
      "Trouvez et réservez instantanément les meilleurs professionnels de la beauté à Abidjan.",
    type: "website",
    locale: "fr_CI",
    siteName: "SEFAIZO",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" className={`${inter.variable} h-full`}>
      <body className="min-h-screen flex flex-col font-[family-name:var(--font-inter)] bg-white text-foreground antialiased">
        {/* ---- Sticky Header ---- */}
        <Header />

        {/* ---- Main Content ---- */}
        <main className="flex-1">
          {children}
        </main>

        {/* ---- Footer ---- */}
        <Footer />
        <Toaster position="top-right" richColors closeButton />
      </body>
    </html>
  );
}
