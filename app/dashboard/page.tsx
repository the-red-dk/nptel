import type { Metadata } from "next";
import { Dashboard } from "@/components/dashboard";

export const metadata: Metadata = { title: "Personal dashboard | NPTELBoard" };

export default function DashboardPage() {
  return <Dashboard />;
}
