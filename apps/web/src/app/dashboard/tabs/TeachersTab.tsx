"use client";
import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button, IconButton } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { AgeBadge, Badge } from "@/components/ui/Badge";
import { Notice, FormMessage } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { initialsOf } from "@/components/shell/AppShell";
import { IconKey, IconTrash, IconMail, IconBook } from "@/components/icons";
import { AGE_GROUPS, ageColors } from "@/lib/theme";
import { api } from "@/lib/api";

type Teacher = { id: string; name: string; email: string; age_group: string; class_id?: string | null };
type Class   = { id: string; name: string; age_group: string };

export function TeachersTab({ teachers, classes, onChange, openAdd, setOpenAdd }: {
  teachers: Teacher[];
  classes: Class[];
  onChange: () => void;
  openAdd: boolean;
  setOpenAdd: (v: boolean) => void;
}) {
  const [resetFor, setResetFor] = useState<Teacher | null>(null);
  const [toast, setToast] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  function showToast(kind: "ok" | "err", text: string) {
    setToast({ kind, text });
    if (kind === "ok") setTimeout(() => setToast(t => (t?.text === text ? null : t)), 4000);
  }

  async function remove(t: Teacher) {
    if (!confirm(`Remove teacher ${t.name}?`)) return;
    try {
      await api.del(`/admin/teachers/${t.id}`);
      onChange();
    } catch (e: any) { showToast("err", e.message); }
  }

  async function assign(t: Teacher, classId: string | null) {
    setBusyId(t.id);
    try {
      await api.put(`/admin/teachers/${t.id}/class`, { classId });
      const cls = classes.find(c => c.id === classId);
      showToast("ok", cls ? `${t.name} now teaches ${cls.name}.` : `${t.name} removed from their class.`);
    } catch (e: any) {
      // 404 "Teacher or class not found" — the teacher or class was likely deleted elsewhere; the refresh below resyncs the list.
      const msg: string = e?.message ?? "Request failed";
      showToast("err", /not found/i.test(msg) ? `${msg}. The list has been refreshed — it may have been changed in another window.` : msg);
    } finally {
      setBusyId(null);
      onChange();
    }
  }

  return (
    <div className="space-y-3.5">
      <PageHeader
        title="Teachers"
        subtitle={`${teachers.length} teacher${teachers.length === 1 ? "" : "s"}`}
        actions={<Button size="sm" onClick={() => setOpenAdd(true)}>+ Add teacher</Button>}
      />

      {toast && <Notice kind={toast.kind} onClose={() => setToast(null)}>{toast.text}</Notice>}

      {teachers.length === 0 ? (
        <EmptyState
          mascot="13-19"
          title="No teachers yet"
          text="Invite teachers so they can manage their class."
          action={<Button onClick={() => setOpenAdd(true)}>+ Add your first teacher</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {teachers.map(t => {
            const cls = classes.find(c => c.id === t.class_id);
            const tone = ageColors[t.age_group as keyof typeof ageColors];
            return (
              <Card key={t.id} padding={false} className="p-4">
                <div className="flex items-start gap-3">
                  <span aria-hidden="true" className={`w-10 h-10 rounded-full grid place-items-center text-sm font-extrabold text-white flex-none ${tone?.solid ?? "bg-ld-primary"}`}>{initialsOf(t.name)}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-display font-semibold text-base leading-tight truncate">{t.name}</h3>
                      <AgeBadge value={t.age_group} />
                    </div>
                    <p className="text-xs text-[#6B5E85] font-semibold truncate flex items-center gap-1.5 mt-0.5"><IconMail className="w-3.5 h-3.5 flex-none" />{t.email}</p>
                    <p className="text-xs mt-1.5 flex items-center gap-1.5">
                      {cls
                        ? <><IconBook className="w-3.5 h-3.5 text-[#256B2A] flex-none" /><span className="text-[#256B2A] font-extrabold">{cls.name}</span></>
                        : <Badge color="warn">Not assigned to a class</Badge>}
                    </p>
                  </div>
                  <div className="flex gap-0.5 flex-none">
                    <IconButton label={`Reset password for ${t.name}`} onClick={() => setResetFor(t)}><IconKey className="w-[18px] h-[18px]" /></IconButton>
                    <IconButton label={`Remove ${t.name}`} tone="danger" onClick={() => remove(t)}><IconTrash className="w-[18px] h-[18px]" /></IconButton>
                  </div>
                </div>
                <div className="mt-3">
                  <Select
                    aria-label={`Class for ${t.name}`}
                    value={t.class_id ?? ""}
                    disabled={busyId === t.id}
                    onChange={e => assign(t, e.target.value || null)}
                    className="!h-10 !text-xs"
                  >
                    <option value="">— No class —</option>
                    {classes.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.name} · Ages {c.age_group}{c.age_group !== t.age_group ? " ⚠️" : ""}
                      </option>
                    ))}
                  </Select>
                  {classes.length === 0 && (
                    <p className="text-xs text-[#9A4B00] font-semibold mt-1.5">No classes exist yet — create one first.</p>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {openAdd && <TeacherModal classes={classes} onClose={() => setOpenAdd(false)} onSaved={() => { setOpenAdd(false); onChange(); }} />}
      {resetFor && <ResetPasswordModal teacher={resetFor} onClose={() => setResetFor(null)} onSaved={() => setResetFor(null)} />}
    </div>
  );
}

function TeacherModal({ classes, onClose, onSaved }: { classes: Class[]; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({ name: "", email: "", password: "", ageGroup: "5-9", classId: "" });
  const [err, setErr] = useState(""); const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr("");
    if (form.password.length < 8) { setErr("Password must be at least 8 characters"); return; }
    setLoading(true);
    try {
      await api.post("/admin/teachers", { ...form, classId: form.classId || undefined });
      onSaved();
    } catch (e: any) { setErr(e.message); setLoading(false); }
  }

  return (
    <Modal open={true} onClose={onClose} title="Add a teacher">
      <form onSubmit={submit} className="space-y-3">
        <Input label="Teacher name" required value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
        <Input label="Email" type="email" required value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
        <Input label="Temporary password (min 8 characters)" type="password" minLength={8} required value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} />
        <Select label="Age group they teach" value={form.ageGroup} onChange={e => setForm(f => ({ ...f, ageGroup: e.target.value, classId: "" }))}>
          {AGE_GROUPS.map(g => <option key={g.value} value={g.value}>{g.label}</option>)}
        </Select>
        {classes.length > 0 && (
          <Select label="Assign to class (optional)" value={form.classId} onChange={e => setForm(f => ({ ...f, classId: e.target.value }))}>
            <option value="">— No class yet —</option>
            {classes.map(c => (
              <option key={c.id} value={c.id}>
                {c.name} · Ages {c.age_group}{c.age_group !== form.ageGroup ? " ⚠️" : ""}
              </option>
            ))}
          </Select>
        )}
        {err && <Notice kind="err">{err}</Notice>}
        <div className="flex gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose} className="flex-1">Cancel</Button>
          <Button type="submit" loading={loading} className="flex-1">Add teacher</Button>
        </div>
      </form>
    </Modal>
  );
}

function ResetPasswordModal({ teacher, onClose, onSaved }: { teacher: Teacher; onClose: () => void; onSaved: () => void }) {
  const [pwd, setPwd] = useState(""); const [err, setErr] = useState(""); const [loading, setLoading] = useState(false); const [ok, setOk] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr("");
    if (pwd.length < 8) { setErr("Password must be at least 8 characters"); return; }
    setLoading(true);
    try {
      await api.put(`/admin/teachers/${teacher.id}/password`, { password: pwd });
      setOk("Password updated. Share it with the teacher securely.");
      setTimeout(onSaved, 2000);
    } catch (e: any) { setErr(e.message); setLoading(false); }
  }
  return (
    <Modal open={true} onClose={onClose} title={`Reset password — ${teacher.name}`}>
      <form onSubmit={submit} className="space-y-3">
        <Input label="New temporary password (min 8 characters)" type="text" minLength={8} required value={pwd} onChange={e => setPwd(e.target.value)} />
        {err && <FormMessage kind="err">{err}</FormMessage>}
        {ok && <FormMessage kind="ok">{ok}</FormMessage>}
        <div className="flex gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose} className="flex-1">Cancel</Button>
          <Button type="submit" loading={loading} className="flex-1">Reset password</Button>
        </div>
      </form>
    </Modal>
  );
}
