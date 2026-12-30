import type { NextRequest } from "next/server";
import { courses as builtIn } from "@/data/courses";
import { dbFail, fail, ok, parseBody, unauthorized } from "@/lib/api";
import { getAdmin } from "@/lib/auth";
import { COURSE_FIELDS, refreshCourses } from "@/lib/courses";
import { db } from "@/lib/db";
import { courseSchema } from "@/lib/validation";

/** Only the courses added here; the built-in ones are in data/courses.ts. */
export async function GET(req: NextRequest) {
  if (!(await getAdmin(req))) return unauthorized();
  const { data, error } = await db.from("courses").select(COURSE_FIELDS).order("created_at", { ascending: false });
  if (error) return dbFail("courses list", error);
  return ok({ courses: data });
}

export async function POST(req: NextRequest) {
  if (!(await getAdmin(req))) return unauthorized();
  const { data, error } = await parseBody(req, courseSchema);
  if (error) return error;

  const exists = "A course with this name and duration already exists.";
  if (builtIn.some((c) => !c.months && c.years === data.years && c.name.en.toLowerCase() === data.name_en.toLowerCase())) return fail(exists, 409);

  // The slug is the course's permanent ID and web address: "diploma-in-yoga", else "diploma-in-yoga-2-year", ...
  const base = data.name_en.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 70) || "course";
  const { data: rows, error: listErr } = await db.from("courses").select("slug");
  if (listErr) return dbFail("course slugs", listErr);
  const taken = new Set([...builtIn, ...rows].map((c) => c.slug));
  let slug = base;
  if (taken.has(slug)) slug = `${base}-${data.years}-year`;
  for (let i = 2; taken.has(slug); i++) slug = `${base}-${data.years}-year-${i}`;

  const { data: row, error: insErr } = await db.from("courses").insert({ ...data, slug }).select(COURSE_FIELDS).single();
  if (insErr?.code === "23505") return fail(exists, 409);
  if (insErr) return dbFail("course insert", insErr);
  refreshCourses();
  return ok({ course: row });
}
