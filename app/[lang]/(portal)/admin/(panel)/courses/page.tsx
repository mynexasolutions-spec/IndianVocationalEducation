"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { categories, courses as builtIn, durationLabel, getCategory, type CategoryId } from "@/data/courses";
import { api } from "@/components/portal/api";
import { usePortal } from "@/components/portal/PortalProvider";
import { Alert, Button, Card, Field, Input, LinkButton, Loading, Modal, PageHeader, Pill, Select, Table, inputClass, td } from "@/components/portal/ui";
import type { CourseRow } from "@/lib/courses";
import { COURSE_YEARS } from "@/lib/validation";

type Form = Omit<CourseRow, "slug">;

const EMPTY: Form = {
  abbr: "",
  name_en: "",
  name_hi: "",
  category: "vocational",
  years: 1,
  eligibility_en: "10th pass",
  eligibility_hi: "10वीं उत्तीर्ण",
  summary_en: "",
  summary_hi: "",
};

export default function CoursesPage() {
  const { lang, t, to } = usePortal();
  const router = useRouter();
  const [added, setAdded] = useState<CourseRow[] | null>(null);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [form, setForm] = useState<Form>(EMPTY);
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = () => {
    api<{ courses: CourseRow[] }>("/api/admin/courses").then((r) => setAdded(r.courses)).catch((e) => setError(e.message));
  };
  useEffect(load, []);

  // The other pages take their course list from the layout, so refresh that too.
  function reload() {
    setError("");
    load();
    router.refresh();
  }

  function open(row?: CourseRow) {
    setFormError("");
    if (row) {
      const { slug, ...rest } = row;
      setForm(rest);
      setEditing(slug);
    } else {
      setForm(EMPTY);
      setEditing("new");
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFormError("");
    try {
      if (editing === "new") await api("/api/admin/courses", { body: form });
      else await api(`/api/admin/courses/${editing}`, { method: "PATCH", body: form });
      setEditing(null);
      reload();
    } catch (err) {
      setFormError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(c: CourseRow) {
    if (!confirm(`${t.common.delete}: ${c.name_en}?`)) return;
    try {
      await api(`/api/admin/courses/${c.slug}`, { method: "DELETE" });
      reload();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  const text = (k: Exclude<keyof Form, "years" | "category">, extra?: React.InputHTMLAttributes<HTMLInputElement>) => (
    <Input value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} {...extra} />
  );
  const area = (k: "summary_en" | "summary_hi") => (
    <textarea rows={3} maxLength={600} className={inputClass} value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
  );
  const subjectsLink = (slug: string) => (
    <LinkButton small tone="secondary" href={to(`/admin/subjects?course=${slug}`)}>{t.nav.subjects}</LinkButton>
  );

  return (
    <>
      <PageHeader title={t.nav.courses} subtitle={t.courses.intro} actions={<Button onClick={() => open()}>+ {t.courses.add}</Button>} />
      <Alert>{error}</Alert>
      <Card>
        {!added ? (
          <Loading />
        ) : (
          <Table head={[t.courses.abbr, t.fields.course, t.courses.category, t.courses.duration, t.common.actions]}>
            {added.map((c) => (
              <tr key={c.slug} className="hover:bg-slate-50">
                <td className={`${td} font-semibold`}>{c.abbr}</td>
                <td className={`${td} font-medium`}>
                  {(lang === "hi" && c.name_hi) || c.name_en} <Pill tone="green">{t.courses.addedHere}</Pill>
                </td>
                <td className={td}>{getCategory(c.category).name[lang]}</td>
                <td className={td}>{durationLabel(c, lang)}</td>
                <td className={td}>
                  <div className="flex gap-1.5">
                    {subjectsLink(c.slug)}
                    <Button small tone="secondary" onClick={() => open(c)}>{t.common.edit}</Button>
                    <Button small tone="danger" onClick={() => remove(c)}>{t.common.delete}</Button>
                  </div>
                </td>
              </tr>
            ))}
            {builtIn.map((c) => (
              <tr key={c.slug} className="hover:bg-slate-50">
                <td className={`${td} font-semibold`}>{c.abbr}</td>
                <td className={`${td} font-medium`}>{c.name[lang]}</td>
                <td className={td}>{getCategory(c.category).name[lang]}</td>
                <td className={td}>{durationLabel(c, lang)}</td>
                <td className={td}>{subjectsLink(c.slug)}</td>
              </tr>
            ))}
          </Table>
        )}
      </Card>

      <Modal wide open={!!editing} title={editing === "new" ? t.courses.add : t.common.edit} onClose={() => setEditing(null)}>
        <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
          <Field label={t.courses.nameEn}>{text("name_en", { required: true, maxLength: 150 })}</Field>
          <Field label={t.courses.nameHi} hint={t.courses.hiHint}>{text("name_hi", { maxLength: 150, lang: "hi" })}</Field>
          <Field label={t.courses.abbr} hint={t.courses.abbrHint}>{text("abbr", { required: true, maxLength: 20 })}</Field>
          <Field label={t.courses.duration}>
            <Select value={form.years} onChange={(e) => setForm({ ...form, years: Number(e.target.value) })} options={COURSE_YEARS.map((y) => ({ value: String(y), label: durationLabel({ years: y }, lang) }))} />
          </Field>
          <Field label={t.courses.category} className="sm:col-span-2">
            <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as CategoryId })} options={categories.map((c) => ({ value: c.id, label: c.name[lang] }))} />
          </Field>
          <Field label={t.courses.eligibilityEn}>{text("eligibility_en", { required: true, maxLength: 200 })}</Field>
          <Field label={t.courses.eligibilityHi}>{text("eligibility_hi", { maxLength: 200, lang: "hi" })}</Field>
          <Field label={t.courses.summaryEn}>{area("summary_en")}</Field>
          <Field label={t.courses.summaryHi}>{area("summary_hi")}</Field>
          <div className="sm:col-span-2">
            <Alert>{formError}</Alert>
            <div className="flex justify-end gap-2">
              <Button tone="secondary" onClick={() => setEditing(null)}>{t.common.cancel}</Button>
              <Button type="submit" disabled={busy}>{busy ? t.common.saving : t.common.save}</Button>
            </div>
          </div>
        </form>
      </Modal>
    </>
  );
}
