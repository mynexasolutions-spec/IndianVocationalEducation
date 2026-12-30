"use client";

import { createContext, use } from "react";
import type { Course } from "@/data/courses";
import type { Locale } from "@/i18n/config";
import { portalDictionaries, type PortalDict } from "@/i18n/portal";

/** What the portals need of a course (the website texts stay on the server). */
export type PortalCourse = Pick<Course, "slug" | "abbr" | "name" | "years">;

const Ctx = createContext<{ lang: Locale; t: PortalDict; courses: PortalCourse[] } | null>(null);

export function PortalProvider({ lang, courses, children }: { lang: Locale; courses: PortalCourse[]; children: React.ReactNode }) {
  return <Ctx value={{ lang, t: portalDictionaries[lang], courses }}>{children}</Ctx>;
}

/** Current language, its portal text, the courses, and a helper that prefixes paths with the language. */
export function usePortal() {
  const v = use(Ctx);
  if (!v) throw new Error("usePortal outside PortalProvider");
  const getCourse = (slug: string) => v.courses.find((c) => c.slug === slug);
  return {
    ...v,
    to: (path: string) => `/${v.lang}${path}`,
    getCourse,
    courseName: (slug: string, short = false) => {
      const c = getCourse(slug);
      if (!c) return slug;
      return short ? c.abbr : `${c.abbr} — ${c.name[v.lang]}`;
    },
  };
}
