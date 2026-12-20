import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { DarkEdgeGlow } from "@/components/DarkEdgeGlow";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

const appUrl =
  process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: "TokenTrim by Meterline | Free LLM Cost Optimizer",
  description:
    "Audit your LLM API spend across OpenAI, Anthropic, Gemini, Mistral, DeepSeek, and open-weight models. Find real savings without sacrificing quality.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-screen font-sans antialiased">
        <DarkEdgeGlow />
        {children}
      </body>
    </html>
  );
}
