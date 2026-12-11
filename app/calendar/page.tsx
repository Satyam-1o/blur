import type { Metadata } from "next";
import { Calendar } from "@/components/calendar/Calendar";

export const metadata: Metadata = {
  title: "Daily calendar — Blur",
  description:
    "Every ten-poster daily challenge reel since launch — browse past days, peek at the posters, and replay any reel.",
};

export default function CalendarPage() {
  return <Calendar />;
}
