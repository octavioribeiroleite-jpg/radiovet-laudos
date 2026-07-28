import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://radiovet-laudos.octavioribeiroleite.chatgpt.site"),
  title: "AtlasRad | Auxiliador de laudos radiográficos",
  description: "Biblioteca veterinária com 218 modelos completos, sinais radiográficos, diferenciais, limitações e roteiro de interpretação.",
  openGraph: {
    title: "AtlasRad | Entenda o sinal antes de concluir",
    description: "Modelos radiográficos completos para consulta e aprendizado.",
    type: "website",
    locale: "pt_BR",
  },
  twitter: {
    card: "summary_large_image",
    title: "AtlasRad | Entenda o sinal antes de concluir",
    description: "Modelos radiográficos completos para consulta e aprendizado.",
  },
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="pt-BR"><body>{children}</body></html>; }
