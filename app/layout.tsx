import type { Metadata } from "next";
import "./globals.css";
import { SiteSearchProvider } from "@/components/site-search";
import { themeBootstrap } from "@/lib/theme";
import { PersonalCoursesProvider } from "@/components/personal-courses";
export const metadata: Metadata = { title: "NPTELBoard — Course insights, together", description: "See how students experienced NPTEL courses. Explore the numbers and add your result." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: themeBootstrap }} /></head><body><PersonalCoursesProvider><SiteSearchProvider>{children}</SiteSearchProvider></PersonalCoursesProvider></body></html>; }
