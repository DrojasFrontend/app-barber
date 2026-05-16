import "./globals.css";
import { Instrument_Serif, Work_Sans, JetBrains_Mono } from "next/font/google";

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
  variable: "--font-display",
  display: "swap",
});

const workSans = Work_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata = {
  title: "BarberApp — Gestión de citas",
  description: "Reserva tu próxima cita en segundos.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="es" className={`${instrumentSerif.variable} ${workSans.variable} ${jetbrainsMono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
