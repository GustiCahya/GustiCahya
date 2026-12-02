import type { Metadata } from "next";
import { Lora, Plus_Jakarta_Sans } from "next/font/google";

const lora = Lora({
  variable: "--font-clinic-serif",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-clinic-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Klinik Sehat Bersama | Demo Website Klinik oleh Gusti Cahya",
  description:
    "Contoh tampilan website profil klinik dengan info layanan Poli Umum, Poli Gigi, Laboratorium, jadwal dokter, dan pendaftaran via WhatsApp.",
};

export default function DemoKlinikLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className={`${lora.variable} ${plusJakartaSans.variable}`}>
      {children}
    </div>
  );
}
