import type { NextRequest } from "next/server";
import { dbFail, fail, ok, parseBody, unauthorized } from "@/lib/api";
import { getAdmin } from "@/lib/auth";
import { COURSE_FIELDS, refreshCourses } from "@/lib/courses";
import { db } from "@/lib/db";
import { courseSchema } from "@/lib/validation";

/** The slug stays the same, so students, subjects and exams keep their course. */
export async function PATCH(req: NextRequest, ctx: RouteContext<"/api/admin/courses/[slug]">) {
  if (!(await getAdmin(req))) return unauthorized();
  const { slug } = await ctx.params;
  const { data, error } = await parseBody(req, courseSchema);
  if (error) return error;

  for (const table of ["subjects", "exam_sessions"]) {
    const { count, error: e } = await db.from(table).select("id", { count: "exact", head: true }).eq("course_slug", slug).gt("year_no", data.years);
    if (e) return dbFail("course years check", e);
    if (count) return fail("Subjects or exam sessions exist for the later years, so the course cannot be made shorter.", 409);
  }

  const { data: row, error: upErr } = await db.from("courses").update(data).eq("slug", slug).select(COURSE_FIELDS).maybeSingle();
  if (upErr?.code === "23505") return fail("A course with this name and duration already exists.", 409);
  if (upErr) return dbFail("course update", upErr);
  if (!row) return fail("Course not found.", 404);
  refreshCourses();
  return ok({ course: row });
}

/** Only while nothing uses the course. */
export async function DELETE(req: NextRequest, ctx: RouteContext<"/api/admin/courses/[slug]">) {
  if (!(await getAdmin(req))) return unauthorized();
  const { slug } = await ctx.params;
  for (const table of ["student_registrations", "exam_sessions", "subjects"]) {
    const { count, error: e } = await db.from(table).select("id", { count: "exact", head: true }).eq("course_slug", slug);
    if (e) return dbFail("course usage check", e);
    if (count) return fail("This course has students, exam sessions or subjects, so it cannot be deleted.", 409);
  }
  const { error } = await db.from("courses").delete().eq("slug", slug);
  if (error) return dbFail("course delete", error);
  refreshCourses();
  return ok();
}
