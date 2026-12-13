import "@/lib/polyfills";
import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import localFont from "next/font/local";
import { ToastProvider } from "@/components/ui/ToastProvider";
import "./globals.css";

const alkalineTest = localFont({
  src: [
    {
      path: "../../public/fonts/AlkalineTest-Regular-BF676e1b6ca889c.otf",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../public/fonts/AlkalineTest-Medium-BF676e1b6c9ed61.otf",
      weight: "500",
      style: "normal",
    },
    {
      path: "../../public/fonts/AlkalineTest-Demi-BF676e1b6c71ac3.otf",
      weight: "600",
      style: "normal",
    },
    {
      path: "../../public/fonts/AlkalineTest-Bold-BF676e1b6c6a873.otf",
      weight: "700",
      style: "normal",
    },
    {
      path: "../../public/fonts/AlkalineTest-Heavy-BF676e1b6c999cd.otf",
      weight: "800",
      style: "normal",
    },
  ],
  variable: "--font-alkaline-test",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Fidddle — Send, sign, and seal agreements in seconds",
  description:
    "Send, sign, and seal PDF agreements in seconds with archival-grade clarity and instant link sharing.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#F8F9FC",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${GeistSans.variable} ${GeistMono.variable} ${alkalineTest.variable} antialiased`}
    >
      <body className="min-h-dvh flex flex-col bg-[#F8F9FC] text-[#111318]">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
