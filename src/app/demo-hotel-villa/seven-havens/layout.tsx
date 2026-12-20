import type { Metadata } from "next";
import {
  Archivo,
  Bodoni_Moda,
  Cormorant,
  Jost,
  Montserrat,
  Space_Grotesk,
} from "next/font/google";

const cormorant = Cormorant({
  variable: "--font-tropis-heading",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
});

const montserrat = Montserrat({
  variable: "--font-tropis-body",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-min-heading",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
});

const archivo = Archivo({
  variable: "--font-min-body",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const bodoniModa = Bodoni_Moda({
  variable: "--font-klasik-heading",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
});

const jost = Jost({
  variable: "--font-klasik-body",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Seven Havens Luxury Residence | Pilihan Tampilan Website Direct Booking",
  description:
    "Draft konsep tampilan website direct booking untuk Seven Havens Luxury Residence, Selong Belanak, Lombok Tengah.",
};

export default function DemoSevenHavensLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div
      className={`${cormorant.variable} ${montserrat.variable} ${spaceGrotesk.variable} ${archivo.variable} ${bodoniModa.variable} ${jost.variable}`}
    >
      {children}
    </div>
  );
}
