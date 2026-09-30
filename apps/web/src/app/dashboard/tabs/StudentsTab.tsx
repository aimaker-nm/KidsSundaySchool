"use client";
import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { AgeBadge } from "@/components/ui/Badge";
import { AGE_GROUPS } from "@/lib/theme";
import { api } from "@/lib/api";
import { getToken } from "@/lib/auth";
import { churchUrl, rootUrl, getChurchSlugFromHost } from "@/lib/subdomain";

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

export function StudentsTab({ students, classes, onChange, openAdd, setOpenAdd }: {
  students: Student[];
  classes: Class[];
  onChange: () => void;
  openAdd: boolean;
  setOpenAdd: (v: boolean) => void;
}) {
  const [search, setSearch] = useState("");
  const [ageFilter, setAgeFilter] = useState<string>("all");
  const [editStudent, setEditStudent] = useState<Student | null>(null);
  const [linkResult, setLinkResult] = useState<MagicLinkResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [autoAssigning, setAutoAssigning] = useState(false);

  const unassignedCount = students.filter(s => !s.class_id).length;

  const filtered = students.filter(s =>
    (ageFilter === "all" || s.age_group === ageFilter) &&
    (search === "" || s.name.toLowerCase().includes(search.toLowerCase()) || s.parent_name.toLowerCase().includes(search.toLowerCase()))
  );

  function showToast(kind: "ok" | "err", text: string) {
    setToast({ kind, text });
    if (kind === "ok") setTimeout(() => setToast(t => (t?.text === text ? null : t)), 4000);
  }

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

  async function autoAssign() {
    setAutoAssigning(true);
    try {
      const before = students.filter(s => !s.class_id).map(s => s.id);
      const res = await api.post<{ success: boolean; assigned?: number; unassigned?: number }>("/admin/students/auto-assign");
      let assigned: number;
      let left: number;
      if (typeof res?.assigned === "number") {
        assigned = res.assigned;
        left = typeof res.unassigned === "number" ? res.unassigned : Math.max(0, before.length - assigned);
      } else {
        // Older API without counts: work out what changed by re-reading the list.
        assigned = 0;
        try {
          const after: Student[] = await api.get("/admin/students");
          assigned = after.filter(s => before.includes(s.id) && !!s.class_id).length;
        } catch {}
        left = before.length - assigned;
      }
      showToast("ok",
        assigned === 0
          ? "No students were assigned — make sure a class exists for each age group."
          : `Assigned ${assigned} student${assigned === 1 ? "" : "s"} by age group.${left > 0 ? ` ${left} still unassigned (no class for their age group).` : ""}`,
      );
      onChange();
    } catch (e: any) { showToast("err", e.message); }
    finally { setAutoAssigning(false); }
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

  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {/* Toolbar */}
      <div className="flex flex-col md:flex-row gap-2">
        <div className="flex-1"><Input placeholder="🔍  Search by name or parent…" value={search} onChange={e => setSearch(e.target.value)} /></div>
        <Select value={ageFilter} onChange={e => setAgeFilter(e.target.value)} className="md:w-48">
          <option value="all">All ages</option>
          {AGE_GROUPS.map(g => <option key={g.value} value={g.value}>{g.label}</option>)}
        </Select>
        <Button
          variant="secondary"
          onClick={autoAssign}
          loading={autoAssigning}
          disabled={classes.length === 0 || unassignedCount === 0}
          title={classes.length === 0 ? "Create a class first" : unassignedCount === 0 ? "Everyone is already in a class" : `Assign ${unassignedCount} unassigned student${unassignedCount === 1 ? "" : "s"} to the class for their age group`}
        >
          ⚡ Auto-assign by age{unassignedCount > 0 ? ` (${unassignedCount})` : ""}
        </Button>
        <Button onClick={() => setOpenAdd(true)}>+ Add Student</Button>
      </div>

      {/* Toast */}
      {toast && (
        <div className={`flex items-start justify-between gap-3 rounded-2xl border px-4 py-3 text-sm font-semibold animate-in slide-in-from-top duration-300 ${
          toast.kind === "ok" ? "bg-green-50 border-green-200 text-green-900" : "bg-red-50 border-red-200 text-red-800"
        }`}>
          <span>{toast.kind === "ok" ? "✓ " : "⚠️ "}{toast.text}</span>
          <button onClick={() => setToast(null)} className="px-2 opacity-70 hover:opacity-100">×</button>
        </div>
      )}

      {/* Magic link banner */}
      {linkResult && (
        <Card className={`animate-in slide-in-from-top duration-300 ${linkResult.emailSent ? "bg-green-50 border-green-200" : "bg-orange-50 border-orange-300"}`}>
          <div className="flex items-start gap-3">
            <div className="text-2xl">{linkResult.emailSent ? "✓" : "⚠️"}</div>
            <div className="flex-1 min-w-0">
              {linkResult.emailSent ? (
                <p className="font-black text-green-900">
                  {linkResult.studentName ? `${linkResult.studentName}'s lesson link` : "Magic link ready — also emailed to parent"}
                </p>
              ) : (
                <>
                  <p className="font-black text-orange-900">Student added, but the email to the parent could not be sent</p>
                  <p className="text-sm text-orange-800 mt-0.5">{linkResult.warning ?? "Copy the link below and share it with the parent manually (WhatsApp, text, etc.)."}</p>
                </>
              )}
              <div className="flex gap-2 mt-2">
                <input readOnly value={linkResult.link} onFocus={e => e.currentTarget.select()} className={`flex-1 min-w-0 text-xs bg-white border rounded-lg px-3 py-2 font-mono ${linkResult.emailSent ? "border-green-200" : "border-orange-300"}`} />
                <Button variant="secondary" size="sm" onClick={copyLink}>{copied ? "Copied ✓" : "Copy"}</Button>
                <button onClick={() => setLinkResult(null)} className={`px-2 ${linkResult.emailSent ? "text-green-700" : "text-orange-700"}`}>×</button>
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* Unassigned nudge */}
      {classes.length === 0 && students.length > 0 && (
        <p className="text-xs text-orange-700 font-semibold px-1">No classes exist yet — create one in the Classes tab so students can be assigned and teachers can see them.</p>
      )}

      {/* Empty state */}
      {filtered.length === 0 && (
        <Card className="text-center py-12">
          <div className="text-5xl mb-3">🧒</div>
          <p className="font-black text-gray-900">{students.length === 0 ? "No students yet" : "No matches"}</p>
          <p className="text-sm text-gray-500 mt-1">{students.length === 0 ? "Add your first student to get started." : "Try a different search."}</p>
        </Card>
      )}

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {filtered.map(s => {
          const cls = classes.find(c => c.id === s.class_id);
          const className = cls?.name ?? s.class_name;
          return (
            <Card key={s.id} className="hover:shadow-md transition group">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 mb-1"><h4 className="font-black text-gray-900 truncate">{s.name}</h4><AgeBadge value={s.age_group} /></div>
                  <p className="text-xs text-gray-500 truncate">👤 {s.parent_name}</p>
                  <p className="text-xs text-gray-500 truncate">✉️ {s.parent_email}</p>
                  <p className="text-xs mt-1.5">
                    {className ? <span className="text-green-700 font-bold">📚 {className}</span> : <span className="text-orange-600 font-bold">⚠️ Not in a class</span>}
                  </p>
                </div>
                <div className="opacity-0 group-hover:opacity-100 md:opacity-100 flex gap-1 transition">
                  <button onClick={() => showLink(s)} className="text-purple-600 hover:bg-purple-50 p-1.5 rounded-lg" title="Show / copy lesson link">🔗</button>
                  <button onClick={() => setEditStudent(s)} className="text-purple-600 hover:bg-purple-50 p-1.5 rounded-lg" title="Edit">✏️</button>
                  <button onClick={() => remove(s)} className="text-red-600 hover:bg-red-50 p-1.5 rounded-lg" title="Remove">🗑️</button>
                </div>
              </div>
              <div className="mt-3">
                <Select
                  value={s.class_id ?? ""}
                  disabled={busyId === s.id || classes.length === 0}
                  onChange={e => assign(s, e.target.value || null)}
                >
                  <option value="">— No class —</option>
                  {classes.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name} · Ages {c.age_group}{c.age_group !== s.age_group ? " ⚠️" : ""}
                    </option>
                  ))}
                </Select>
              </div>
            </Card>
          );
        })}
      </div>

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
            <p className="text-xs text-orange-600 font-semibold mt-1.5">No classes exist yet — you can assign a class later.</p>
          )}
        </div>
        {err && <p className="text-red-600 text-sm font-semibold">{err}</p>}
        <div className="flex gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose} className="flex-1">Cancel</Button>
          <Button type="submit" loading={loading} className="flex-1">{student ? "Save changes" : "Add student"}</Button>
        </div>
      </form>
    </Modal>
  );
}
