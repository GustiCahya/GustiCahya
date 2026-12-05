import type { Metadata } from "next";
import { Marcellus, Poppins } from "next/font/google";

const marcellus = Marcellus({
  variable: "--font-aeris-wordmark",
  subsets: ["latin"],
  weight: ["400"],
  display: "swap",
});

const poppins = Poppins({
  variable: "--font-aeris-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "AERIS Sky Homes | Demo Website Hotel & Villa Direct Booking oleh Gusti Cahya",
  description:
    "Contoh website hotel butik dan private villa dengan katalog kamar, perbandingan harga direct vs OTA, dan form cek ketersediaan langsung ke WhatsApp reservasi.",
};

export default function DemoHotelVillaLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className={`${marcellus.variable} ${poppins.variable}`}>
      {children}
    </div>
  );
}
