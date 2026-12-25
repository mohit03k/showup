import type { Metadata, Viewport } from "next";
import { Manrope } from "next/font/google";
import { ShowUpProvider } from "@/components/ShowUpProvider";
import "./globals.css";

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-manrope",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ShowUp — No pressure, just progress",
  description:
    "A supportive social fitness companion for beginners and friends building consistent habits together. Every rep moves you forward.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#050706",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={manrope.variable}>
      <body className="font-sans antialiased bg-[#020302] text-[#F4F7F2]">
        <ShowUpProvider>{children}</ShowUpProvider>
      </body>
    </html>
  );
}
