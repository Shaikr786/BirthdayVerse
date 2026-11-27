import type { Metadata } from "next";
import MagicEffects from "@/components/MagicEffects";
import "./globals.css";

export const metadata: Metadata = {
  title: "BirthdayVerse — A little world made just for them",
  description: "Create a private, magical birthday experience filled with memories, music and surprises."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <MagicEffects />
        {children}
      </body>
    </html>
  );
}
