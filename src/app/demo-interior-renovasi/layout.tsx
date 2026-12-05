import type { Metadata } from "next";
import { Bricolage_Grotesque, Plus_Jakarta_Sans } from "next/font/google";

const bricolage = Bricolage_Grotesque({
  variable: "--font-studio-display",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-studio-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title:
    "Karya Ruang Studio | Demo Website Kontraktor Interior & Renovasi oleh Gusti Cahya",
  description:
    "Contoh website jasa kontraktor bangun baru, renovasi rumah, dan interior desain dengan katalog tipologi proyek, spesifikasi material, serta pengajuan survei dan RAB via WhatsApp.",
};

export default function DemoInteriorRenovasiLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className={`${bricolage.variable} ${plusJakartaSans.variable}`}>
      {children}
    </div>
  );
}
