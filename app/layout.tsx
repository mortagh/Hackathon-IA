import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TechCorp Financial Assistant",
  description:
    "Assistant IA spécialisé finance & business — TechCorp Hackathon",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr" className="dark h-full">
      <body className="h-full">{children}</body>
    </html>
  );
}
