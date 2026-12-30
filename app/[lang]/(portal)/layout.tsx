import type { Metadata } from "next";
import { Suspense } from "react";
import { PortalProvider } from "@/components/portal/PortalProvider";
import { getLang } from "@/i18n";
import { getCourses } from "@/lib/courses";

export const metadata: Metadata = { robots: { index: false, follow: false } };

/** Admin portal, college portal and printable documents: no website chrome, client-rendered pages. */
export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  const courses = (await getCourses()).map(({ slug, abbr, name, years }) => ({ slug, abbr, name, years }));
  return (
    <PortalProvider lang={lang} courses={courses}>
      <Suspense fallback={<p className="p-10 text-center text-sm text-slate-500">…</p>}>{children}</Suspense>
    </PortalProvider>
  );
}
