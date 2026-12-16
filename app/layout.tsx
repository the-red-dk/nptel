import type { Metadata } from "next";
import "./globals.css";
import { SiteSearchProvider } from "@/components/site-search";
export const metadata: Metadata = { title: "NPTELBoard — Course insights, together", description: "See how students experienced NPTEL courses. Explore the numbers and add your result." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body><SiteSearchProvider>{children}</SiteSearchProvider></body></html>; }
