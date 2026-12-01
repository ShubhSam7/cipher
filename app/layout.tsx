import type { Metadata, Viewport } from "next";
import { Instrument_Serif, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";
import { MotionProvider } from "@/components/motion/MotionProvider";

const instrumentSerif = Instrument_Serif({ variable: "--font-instrument-serif", subsets: ["latin"], weight: "400", style: ["normal", "italic"], display: "swap" });
const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], display: "swap" });
const jetbrainsMono = JetBrains_Mono({ variable: "--font-jetbrains-mono", subsets: ["latin"], weight: ["400", "500", "700"], display: "swap" });

export const metadata: Metadata = {
  title: { default: "Cipher", template: "%s · Cipher" },
  description: "Unfiltered campus conversations for IIIT Nagpur students.",
  openGraph: {
    title: "Cipher",
    description: "Unfiltered campus conversations for IIIT Nagpur students.",
    siteName: "Cipher",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#FFFFFF",
  colorScheme: "light",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // Font variables sit on <html> so the :root tokens in globals.css can resolve them.
    <html lang="en" className={`${instrumentSerif.variable} ${jakarta.variable} ${jetbrainsMono.variable}`}>
      <body className="font-sans antialiased">
        <MotionProvider>{children}<Toaster /></MotionProvider>
      </body>
    </html>
  );
}
