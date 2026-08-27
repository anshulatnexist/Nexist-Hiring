import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Nexist Hire",
  description: "AI-powered hiring, assessments & onboarding for Nexist",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
