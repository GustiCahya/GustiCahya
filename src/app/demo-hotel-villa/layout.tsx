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
  title: "AERIS Sky Homes | Direct Booking Hotel & Villa Demo by Gusti Cahya",
  description:
    "Interactive 33-photo continuous zoom residence showcase for luxury hotels and villas with zero-commission direct WhatsApp booking.",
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
