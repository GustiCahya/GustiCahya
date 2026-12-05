import type { Metadata } from "next";
import { Newsreader, Plus_Jakarta_Sans } from "next/font/google";

const newsreader = Newsreader({
  variable: "--font-legal-serif",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-legal-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title:
    "Pradana & Rekan | Demo Website Kantor Notaris & Konsultan Hukum oleh Gusti Cahya",
  description:
    "Contoh website kantor notaris, PPAT, dan konsultan hukum dengan daftar cek kelengkapan berkas, kredibilitas praktik terstruktur, dan penjadwalan konsultasi via WhatsApp.",
};

export default function DemoNotarisHukumLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className={`${newsreader.variable} ${plusJakartaSans.variable}`}>
      {children}
    </div>
  );
}
