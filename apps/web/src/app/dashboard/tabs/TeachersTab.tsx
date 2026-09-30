"use client";
import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { AgeBadge } from "@/components/ui/Badge";
import { AGE_GROUPS } from "@/lib/theme";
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
    <div className="space-y-4 animate-in fade-in duration-300">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-gray-600 font-semibold">{teachers.length} teachers</p>
        <Button onClick={() => setOpenAdd(true)}>+ Add Teacher</Button>
      </div>

      {toast && (
        <div className={`flex items-start justify-between gap-3 rounded-2xl border px-4 py-3 text-sm font-semibold animate-in slide-in-from-top duration-300 ${
          toast.kind === "ok" ? "bg-green-50 border-green-200 text-green-900" : "bg-red-50 border-red-200 text-red-800"
        }`}>
          <span>{toast.kind === "ok" ? "✓ " : "⚠️ "}{toast.text}</span>
          <button onClick={() => setToast(null)} className="px-2 opacity-70 hover:opacity-100">×</button>
        </div>
      )}

      {teachers.length === 0 ? (
        <Card className="text-center py-12">
          <div className="text-5xl mb-3">👩‍🏫</div>
          <p className="font-black text-gray-900">No teachers yet</p>
          <p className="text-sm text-gray-500 mt-1">Invite teachers so they can manage their class.</p>
          <Button onClick={() => setOpenAdd(true)} className="mt-4">+ Add your first teacher</Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {teachers.map(t => {
            const cls = classes.find(c => c.id === t.class_id);
            return (
              <Card key={t.id} className="hover:shadow-md transition group">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-1"><h4 className="font-black text-gray-900 truncate">{t.name}</h4><AgeBadge value={t.age_group} /></div>
                    <p className="text-xs text-gray-500 truncate">✉️ {t.email}</p>
                    <p className="text-xs mt-1.5">
                      {cls ? <span className="text-green-700 font-bold">📚 {cls.name}</span> : <span className="text-orange-600 font-bold">⚠️ Not assigned to a class</span>}
                    </p>
                  </div>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 md:opacity-100 transition">
                    <button onClick={() => setResetFor(t)} className="text-purple-600 hover:bg-purple-50 p-1.5 rounded-lg" title="Reset password">🔑</button>
                    <button onClick={() => remove(t)} className="text-red-600 hover:bg-red-50 p-1.5 rounded-lg" title="Delete">🗑️</button>
                  </div>
                </div>
                <div className="mt-3">
                  <Select
                    value={t.class_id ?? ""}
                    disabled={busyId === t.id}
                    onChange={e => assign(t, e.target.value || null)}
                  >
                    <option value="">— No class —</option>
                    {classes.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.name} · Ages {c.age_group}{c.age_group !== t.age_group ? " ⚠️" : ""}
                      </option>
                    ))}
                  </Select>
                  {classes.length === 0 && (
                    <p className="text-xs text-orange-600 font-semibold mt-1.5">No classes exist yet — create one first.</p>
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

  const availableClasses = classes.filter(c => c.age_group === form.ageGroup);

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
        {err && <p className="text-red-600 text-sm font-semibold">{err}</p>}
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
        {err && <p className="text-red-600 text-sm font-semibold">{err}</p>}
        {ok && <p className="text-green-700 text-sm font-semibold">{ok}</p>}
        <div className="flex gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose} className="flex-1">Cancel</Button>
          <Button type="submit" loading={loading} className="flex-1">Reset password</Button>
        </div>
      </form>
    </Modal>
  );
}
