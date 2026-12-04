import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Brightside Coffee",
  description: "Demo page for the chat widget",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
