import type { Metadata } from "next";
import { SavedCourses } from "@/components/saved-courses";

export const metadata: Metadata = { title: "Saved courses | NPTELBoard" };

export default function SavedPage() {
  return <SavedCourses />;
}
