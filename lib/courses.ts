// Server only: the built-in courses (data/courses.ts) joined with the ones the superadmin added.
import { cacheLife, cacheTag, revalidateTag } from "next/cache";
import { connection } from "next/server";
import { courses as builtIn, durationLabel, getCourse, type CategoryId, type Course } from "@/data/courses";
import { db } from "./db";

export const COURSE_FIELDS = "slug, abbr, name_en, name_hi, category, years, eligibility_en, eligibility_hi, summary_en, summary_hi";
const TAG = "courses";

export type CourseRow = {
  slug: string;
  abbr: string;
  name_en: string;
  name_hi: string;
  category: CategoryId;
  years: number;
  eligibility_en: string;
  eligibility_hi: string;
  summary_en: string;
  summary_hi: string;
};

/** Hindi falls back to English, and a missing description to "name – duration". */
function toCourse(r: CourseRow): Course {
  const name = { en: r.name_en, hi: r.name_hi || r.name_en };
  return {
    slug: r.slug,
    abbr: r.abbr,
    category: r.category,
    years: r.years,
    name,
    eligibility: { en: r.eligibility_en, hi: r.eligibility_hi || r.eligibility_en },
    summary: {
      en: r.summary_en || `${name.en} – ${durationLabel(r, "en")}`,
      hi: r.summary_hi || r.summary_en || `${name.hi} – ${durationLabel(r, "hi")}`,
    },
    learn: { en: [], hi: [] },
    careers: { en: [], hi: [] },
  };
}

async function addedCourses(): Promise<Course[]> {
  "use cache";
  cacheTag(TAG);
  const { data, error } = await db.from("courses").select(COURSE_FIELDS).order("created_at");
  if (error) {
    // Keep the site up with the built-in courses, and try again soon.
    console.error("[db] courses:", error.message);
    cacheLife({ stale: 60, revalidate: 60, expire: 3600 });
    return [];
  }
  cacheLife("hours");
  return (data as CourseRow[]).map(toCourse);
}

/** Every course, for pages. Cached until refreshCourses(). */
export async function getCourses(): Promise<Course[]> {
  return [...builtIn, ...(await addedCourses())];
}

/** Call after any change to the courses table. */
export const refreshCourses = () => revalidateTag(TAG, { expire: 0 });

/** One course; an added one is read straight from the database. For route handlers, documents and its own page. */
export async function findCourse(slug: string): Promise<Course | undefined> {
  const known = getCourse(slug);
  if (known) return known;
  await connection(); // only for a real request, never while prerendering
  const { data, error } = await db.from("courses").select(COURSE_FIELDS).eq("slug", slug).maybeSingle();
  if (error) console.error("[db] course:", error.message);
  return data ? toCourse(data as CourseRow) : undefined;
}

/** Why this course (and year) can't be used, or null if it can. */
export async function courseProblem(slug: string, year = 1): Promise<string | null> {
  const course = await findCourse(slug);
  if (!course) return "Unknown course.";
  return year > course.years ? "This course has fewer years." : null;
}
