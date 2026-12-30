import type { Locale } from "@/i18n/config";
import { durationLabel, type Course } from "./courses";

/** Course choices for enquiry forms, plus a slug → label map for ?course= prefill. */
export function courseOptions(courses: Course[], lang: Locale) {
  const label = (c: Course) => `${c.name[lang]} (${c.abbr}) – ${durationLabel(c, lang)}`;
  return {
    options: courses.map(label),
    bySlug: Object.fromEntries(courses.map((c) => [c.slug, label(c)])),
  };
}
