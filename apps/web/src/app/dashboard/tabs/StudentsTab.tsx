"use client";
import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button, IconButton } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { AgeChip, Badge } from "@/components/ui/Badge";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { RowMenu } from "@/components/ui/Menu";
import { Table, Th, Td } from "@/components/ui/Table";
import { IconBolt, IconLink, IconPen, IconSearch, IconTrash } from "@/components/icons";
import { AGE_GROUPS } from "@/lib/theme";
import { api } from "@/lib/api";
import { getToken } from "@/lib/auth";
import { churchUrl, rootUrl, getChurchSlugFromHost } from "@/lib/subdomain";
import { useAutoAssign } from "./useAutoAssign";

type Student = {
  id: string; name: string; parent_name: string; parent_email: string; age_group: string;
  class_id?: string | null; class_name?: string | null; magic_token?: string | null;
};
type Class = { id: string; name: string; age_group: string };

/** Result of POST /admin/students, surfaced in the banner after adding a student. */
type MagicLinkResult = { link: string; emailSent: boolean; warning?: string; studentName?: string };

/** Church slug from the JWT (same value the API uses to build magic links), falling back to the current host. */
function churchSlug(): string | null {
  try {
    const token = getToken();
    if (token) {
      const payload = JSON.parse(atob(token.split(".")[1]));
      if (typeof payload?.slug === "string" && payload.slug) return payload.slug;
    }
  } catch {}
  return getChurchSlugFromHost();
}

/** Rebuild a student's magic link from the stored token — mirrors `${appUrl(env, slug)}/child?token=` on the API. */
function magicLinkFor(token: string): string {
  const path = `/child?token=${encodeURIComponent(token)}`;
  const slug = churchSlug();
  return slug ? churchUrl(slug, path) : rootUrl(path);
}

function copyText(text: string) {
  try { navigator.clipboard?.writeText(text).catch(() => {}); } catch {}
}

/** Class dropdown for one student; orange when unassigned or when the class's age group differs (as before). */
function ClassSelect({ student: s, classes, busy, onAssign }: {
  student: Student; classes: Class[]; busy: boolean; onAssign: (classId: string | null) => void;
}) {
  const current = classes.find(c => c.id === s.class_id);
  const mismatch = !!current && current.age_group !== s.age_group;
  const warn = !s.class_id || mismatch;
  const hasClassForAge = classes.some(c => c.age_group === s.age_group);
  return (
    <div className="w-full">
      <select
        aria-label={`Class for ${s.name}`}
        value={s.class_id ?? ""}
        disabled={busy || classes.length === 0}
        onChange={e => onAssign(e.target.value || null)}
        className={`w-full h-9 rounded-[10px] border-2 px-2.5 text-xs font-bold outline-none transition focus:ring-2 focus:ring-ld-primary/20 focus:border-ld-primary disabled:opacity-60
          ${warn ? "border-ld-secondary bg-[#FFF4E8] text-[#9A4B00]" : "border-[#E6DFF0] bg-white text-ld-text"}`}
      >
        <option value="">{s.class_id ? "— No class —" : hasClassForAge ? "No class yet" : `No ${s.age_group} class yet`}</option>
        {classes.map(c => (
          <option key={c.id} value={c.id}>
            {c.name} · Ages {c.age_group}{c.age_group !== s.age_group ? " ⚠️" : ""}
          </option>
        ))}
      </select>
      {mismatch && <p className="text-[11px] text-[#9A4B00] font-bold mt-1">⚠️ Class is for ages {current!.age_group}, student is {s.age_group}</p>}
    </div>
  );
}

export function StudentsTab({ students, classes, onChange, openAdd, setOpenAdd }: {
  students: Student[];
  classes: Class[];
  onChange: () => void;
  openAdd: boolean;
  setOpenAdd: (v: boolean) => void;
}) {
  const [search, setSearch] = useState("");
  const [ageFilter, setAgeFilter] = useState<string>("all");
  const [classFilter, setClassFilter] = useState<string>("all");
  const [editStudent, setEditStudent] = useState<Student | null>(null);
  const [linkResult, setLinkResult] = useState<MagicLinkResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  function showToast(kind: "ok" | "err", text: string) {
    setToast({ kind, text });
    if (kind === "ok") setTimeout(() => setToast(t => (t?.text === text ? null : t)), 4000);
  }

  const { autoAssign, autoAssigning, unassignedCount, canAutoAssign, autoAssignTitle } =
    useAutoAssign({ students, classes, onChange, notify: showToast });

  const q = search.trim().toLowerCase();
  const filtered = students.filter(s =>
    (ageFilter === "all" || s.age_group === ageFilter) &&
    (classFilter === "all" || (classFilter === "none" ? !s.class_id : s.class_id === classFilter)) &&
    (q === "" || s.name.toLowerCase().includes(q) || s.parent_name.toLowerCase().includes(q))
  );
  // Unassigned rows first (stable sort keeps the API order within each group).
  const sorted = [...filtered].sort((a, b) => Number(!!a.class_id) - Number(!!b.class_id));
  const shownUnassigned = sorted.filter(s => !s.class_id).length;

  async function remove(s: Student) {
    if (!confirm(`Remove ${s.name}?`)) return;
    try {
      await api.del(`/admin/students/${s.id}`);
      onChange();
    } catch (e: any) { showToast("err", e.message); }
  }

  async function assign(s: Student, classId: string | null) {
    setBusyId(s.id);
    try {
      await api.put(`/admin/students/${s.id}/class`, { classId });
      const cls = classes.find(c => c.id === classId);
      showToast("ok", cls ? `${s.name} moved to ${cls.name}.` : `${s.name} removed from their class.`);
      onChange();
    } catch (e: any) { showToast("err", e.message); }
    finally { setBusyId(null); }
  }

  function showLink(s: Student) {
    if (!s.magic_token) { showToast("err", `No access link is stored for ${s.name}.`); return; }
    setCopied(false);
    setLinkResult({ link: magicLinkFor(s.magic_token), emailSent: true, studentName: s.name });
  }

  function copyLink() {
    if (!linkResult) return;
    copyText(linkResult.link);
    setCopied(true);
  }

  const rowMenu = (s: Student) => (
    <RowMenu
      label={`Actions for ${s.name}`}
      items={[
        { label: "Edit", icon: <IconPen />, onSelect: () => setEditStudent(s) },
        { label: "Remove", icon: <IconTrash />, danger: true, onSelect: () => remove(s) },
      ]}
    />
  );

  return (
    <div className="space-y-3.5">
      <PageHeader
        title="Students"
        subtitle={`${students.length} student${students.length === 1 ? "" : "s"} · ${unassignedCount} without a class`}
        actions={
          <>
            <Button size="sm" variant="soft" onClick={autoAssign} loading={autoAssigning} disabled={!canAutoAssign} title={autoAssignTitle}>
              <IconBolt className="w-3.5 h-3.5" /> Auto-assign by age{unassignedCount > 0 ? ` (${unassignedCount})` : ""}
            </Button>
            <Button size="sm" onClick={() => setOpenAdd(true)}>+ Add student</Button>
          </>
        }
      />

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="w-full min-[900px]:w-auto min-[900px]:flex-1 min-[900px]:max-w-[360px]">
          <Input aria-label="Search students" placeholder="Search by child or parent" value={search} onChange={e => setSearch(e.target.value)} leading={<IconSearch className="w-4 h-4" />} className="!h-10" />
        </div>
        <div className="flex gap-2 w-full min-[900px]:w-auto">
          <div className="flex-1 min-w-0 min-[900px]:w-40 min-[900px]:flex-none">
            <Select aria-label="Filter by age" value={ageFilter} onChange={e => setAgeFilter(e.target.value)} className="!h-10 !text-xs">
              <option value="all">All ages</option>
              {AGE_GROUPS.map(g => <option key={g.value} value={g.value}>{g.label}</option>)}
            </Select>
          </div>
          <div className="flex-1 min-w-0 min-[900px]:w-44 min-[900px]:flex-none">
            <Select aria-label="Filter by class" value={classFilter} onChange={e => setClassFilter(e.target.value)} className="!h-10 !text-xs">
              <option value="all">All classes</option>
              <option value="none">No class</option>
              {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </div>
        </div>
        {shownUnassigned > 0 && <Badge color="warn" className="min-[900px]:ml-auto">Showing {shownUnassigned} unassigned first</Badge>}
      </div>

      {/* Toast */}
      {toast && <Notice kind={toast.kind} onClose={() => setToast(null)}>{toast.text}</Notice>}

      {/* Magic link banner */}
      {linkResult && (
        <Notice kind={linkResult.emailSent ? "ok" : "warn"} onClose={() => setLinkResult(null)}>
          {linkResult.emailSent ? (
            <p className="font-extrabold">
              {linkResult.studentName ? `${linkResult.studentName}'s lesson link` : "Magic link ready — also emailed to parent"}
            </p>
          ) : (
            <>
              <p className="font-extrabold">Student added, but the email to the parent could not be sent</p>
              <p className="text-[13px] mt-0.5">{linkResult.warning ?? "Copy the link below and share it with the parent manually (WhatsApp, text, etc.)."}</p>
            </>
          )}
          <div className="flex gap-2 mt-2">
            <input
              readOnly
              aria-label="Lesson link"
              value={linkResult.link}
              onFocus={e => e.currentTarget.select()}
              className="flex-1 min-w-0 text-xs bg-white border border-ld-text/15 rounded-lg px-3 py-2 font-mono text-ld-text"
            />
            <Button variant="secondary" size="sm" onClick={copyLink}>{copied ? "Copied ✓" : "Copy"}</Button>
          </div>
        </Notice>
      )}

      {/* No classes yet */}
      {classes.length === 0 && students.length > 0 && (
        <Notice kind="warn">No classes exist yet — create one in the Classes tab so students can be assigned and teachers can see them.</Notice>
      )}

      {/* Empty state */}
      {sorted.length === 0 && (
        <EmptyState
          mascot="0-4"
          title={students.length === 0 ? "No students yet" : "No matches"}
          text={students.length === 0 ? "Add your first student to get started." : "Try a different search or filter."}
          action={students.length === 0 ? <Button onClick={() => setOpenAdd(true)}>+ Add student</Button> : undefined}
        />
      )}

      {/* Table (>= 900px) */}
      {sorted.length > 0 && (
        <Card padding={false} className="hidden min-[900px]:block">
          <Table className="table-fixed">
            <colgroup>
              <col className="w-[22%]" /><col className="w-[11%]" /><col className="w-[27%]" /><col className="w-[26%]" /><col className="w-[7%]" /><col className="w-[7%]" />
            </colgroup>
            <thead>
              <tr>
                <Th className="pl-4">Student</Th><Th>Age</Th><Th>Parent</Th><Th>Class</Th><Th className="text-center">Link</Th><Th><span className="sr-only">Actions</span></Th>
              </tr>
            </thead>
            <tbody>
              {sorted.map(s => {
                const un = !s.class_id;
                return (
                  <tr key={s.id} className={un ? "bg-[#FFF6EC]" : ""}>
                    <Td className={`pl-4 ${un ? "shadow-[inset_4px_0_0_#F58A1F]" : ""}`}>
                      <span className="font-extrabold text-ld-text block truncate" title={s.name}>{s.name}</span>
                    </Td>
                    <Td><AgeChip value={s.age_group}>{s.age_group}</AgeChip></Td>
                    <Td>
                      <span className="block truncate text-[#6B5E85] font-semibold" title={s.parent_name}>{s.parent_name}</span>
                      <span className="block truncate text-[11px] text-[#6B5E85]" title={s.parent_email}>{s.parent_email}</span>
                    </Td>
                    <Td><ClassSelect student={s} classes={classes} busy={busyId === s.id} onAssign={id => assign(s, id)} /></Td>
                    <Td className="text-center">
                      <IconButton label={`Show or copy ${s.name}'s lesson link`} onClick={() => showLink(s)}><IconLink className="w-[18px] h-[18px]" /></IconButton>
                    </Td>
                    <Td className="text-right pr-2">{rowMenu(s)}</Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
          <div className="px-4 py-2.5 text-xs font-semibold text-[#6B5E85]">
            Showing {sorted.length} of {students.length}{shownUnassigned > 0 ? ` · ${shownUnassigned} without a class shown first` : ""}
          </div>
        </Card>
      )}

      {/* Cards (< 900px) */}
      {sorted.length > 0 && (
        <div className="min-[900px]:hidden space-y-2.5">
          {sorted.map(s => {
            const un = !s.class_id;
            return (
              <Card key={s.id} padding={false} className={`p-3 ${un ? "border-l-4 border-ld-secondary" : ""}`}>
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-ld-text flex-1 min-w-0 truncate">{s.name}</span>
                  <AgeChip value={s.age_group}>{s.age_group}</AgeChip>
                  {rowMenu(s)}
                </div>
                <p className="text-xs text-[#6B5E85] font-semibold truncate">{s.parent_name} · {s.parent_email}</p>
                <div className="mt-2 flex items-center gap-2">
                  <div className="flex-1 min-w-0"><ClassSelect student={s} classes={classes} busy={busyId === s.id} onAssign={id => assign(s, id)} /></div>
                  <IconButton label={`Show or copy ${s.name}'s lesson link`} onClick={() => showLink(s)}><IconLink className="w-[18px] h-[18px]" /></IconButton>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {openAdd && (
        <StudentModal
          classes={classes}
          onClose={() => setOpenAdd(false)}
          onSaved={(result) => {
            setOpenAdd(false);
            if (result) { setCopied(false); setLinkResult(result); }
            onChange();
          }}
        />
      )}

      {editStudent && (
        <StudentModal
          classes={classes}
          student={editStudent}
          onClose={() => setEditStudent(null)}
          onSaved={() => { setEditStudent(null); onChange(); }}
        />
      )}
    </div>
  );
}

function StudentModal({ student, classes, onClose, onSaved }: {
  student?: Student; classes: Class[]; onClose: () => void; onSaved: (result?: MagicLinkResult) => void;
}) {
  const defaultAge = student?.age_group ?? "5-9";
  const [form, setForm] = useState({
    name:        student?.name ?? "",
    parentName:  student?.parent_name ?? "",
    parentEmail: student?.parent_email ?? "",
    ageGroup:    defaultAge,
    classId:     student ? (student.class_id ?? "") : (classes.find(c => c.age_group === defaultAge)?.id ?? ""),
  });
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  function setAge(ageGroup: string) {
    // Pre-select the class for this age group when adding; keep the current class when editing.
    setForm(f => ({
      ...f, ageGroup,
      classId: student ? f.classId : (classes.find(c => c.age_group === ageGroup)?.id ?? ""),
    }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setLoading(true); setErr("");
    const { classId, ...fields } = form;
    try {
      if (student) {
        await api.put(`/admin/students/${student.id}`, fields);
        if ((student.class_id ?? "") !== classId) {
          await api.put(`/admin/students/${student.id}/class`, { classId: classId || null });
        }
        onSaved();
      } else {
        const d = await api.post<{ id: string; magicLink: string; emailSent: boolean; warning?: string }>("/admin/students", fields);
        let warning = d.warning;
        if (classId) {
          try {
            await api.put(`/admin/students/${d.id}/class`, { classId });
          } catch (e: any) {
            warning = `${warning ? warning + " " : ""}Class assignment failed: ${e.message}. Assign the class from the student list.`;
          }
        }
        onSaved({ link: d.magicLink, emailSent: d.emailSent !== false, warning, studentName: fields.name.trim() });
      }
    } catch (e: any) { setErr(e.message); setLoading(false); }
  }

  return (
    <Modal open={true} onClose={onClose} title={student ? "Edit student" : "Add student"}>
      <form onSubmit={submit} className="space-y-3">
        <Input label="Child's name" required value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
        <Input label="Parent's name" required value={form.parentName} onChange={e => setForm(f => ({ ...f, parentName: e.target.value }))} />
        <Input label="Parent's email" type="email" required value={form.parentEmail} onChange={e => setForm(f => ({ ...f, parentEmail: e.target.value }))} />
        <Select label="Age group" value={form.ageGroup} onChange={e => setAge(e.target.value)}>
          {AGE_GROUPS.map(g => <option key={g.value} value={g.value}>{g.label}</option>)}
        </Select>
        <div>
          <Select label="Class" value={form.classId} onChange={e => setForm(f => ({ ...f, classId: e.target.value }))} disabled={classes.length === 0}>
            <option value="">— No class yet —</option>
            {classes.map(c => (
              <option key={c.id} value={c.id}>
                {c.name} · Ages {c.age_group}{c.age_group !== form.ageGroup ? " ⚠️" : ""}
              </option>
            ))}
          </Select>
          {classes.length === 0 && (
            <p className="text-xs text-[#9A4B00] font-semibold mt-1.5">No classes exist yet — you can assign a class later.</p>
          )}
        </div>
        {err && <Notice kind="err">{err}</Notice>}
        <div className="flex gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose} className="flex-1">Cancel</Button>
          <Button type="submit" loading={loading} className="flex-1">{student ? "Save changes" : "Add student"}</Button>
        </div>
      </form>
    </Modal>
  );
}
