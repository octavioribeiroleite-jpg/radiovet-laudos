import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://radiovet-laudos.octavioribeiroleite.chatgpt.site"),
  title: "AtlasRad | Biblioteca de radiologia veterinária",
  description: "Biblioteca de radiologia veterinária com modelos completos, sinais radiográficos, diferenciais e guia de interpretação.",
  icons: { icon: "/atlasrad-mark.png", apple: "/atlasrad-mark.png" },
  openGraph: {
    title: "AtlasRad | Biblioteca de radiologia veterinária",
    description: "Reconheça os sinais radiográficos e consulte modelos completos para adaptar ao seu caso.",
    type: "website",
    locale: "pt_BR",
    images: [{ url: "/og.png", width: 1792, height: 1024, alt: "AtlasRad — Biblioteca de radiologia veterinária" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "AtlasRad | Biblioteca de radiologia veterinária",
    description: "Reconheça os sinais radiográficos e consulte modelos completos para adaptar ao seu caso.",
    images: ["/og.png"],
  },
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="pt-BR"><body>{children}</body></html>; }
