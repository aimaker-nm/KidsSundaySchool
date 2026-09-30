"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { AgeBadge } from "@/components/ui/Badge";
import { AGE_GROUPS } from "@/lib/theme";
import { api } from "@/lib/api";

type Class = {
  id: string; name: string; age_group: string;
  student_count?: number;
  teacher_id?: string | null; teacher_name?: string | null; teacher_email?: string | null;
};

/** Must match MAX_CLASSES in apps/api/src/routes/admin.ts */
const MAX_CLASSES = 4;

export function ClassesTab({ classes, onChange, openAdd, setOpenAdd }: {
  classes: Class[];
  onChange: () => void;
  openAdd: boolean;
  setOpenAdd: (v: boolean) => void;
}) {
  const [detailClass, setDetailClass] = useState<Class | null>(null);
  const [err, setErr] = useState("");
  const atLimit = classes.length >= MAX_CLASSES;

  async function remove(cls: Class) {
    const hasTeacher = !!cls.teacher_id;
    if (!confirm(`Delete class "${cls.name}"? Students will be unassigned${hasTeacher ? ` and its teacher (${cls.teacher_name}) will be removed` : ""}.`)) return;
    setErr("");
    try {
      await api.del(`/admin/classes/${cls.id}`);
      onChange();
    } catch (e: any) { setErr(e.message); }
  }

  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-sm text-gray-600 font-semibold">{classes.length} / {MAX_CLASSES} classes</p>
          {atLimit && <p className="text-xs text-orange-600 font-semibold">Maximum of {MAX_CLASSES} classes reached — delete one to create another.</p>}
        </div>
        <Button onClick={() => setOpenAdd(true)} disabled={atLimit} title={atLimit ? `Maximum of ${MAX_CLASSES} classes` : undefined}>+ Create Class</Button>
      </div>

      {err && (
        <div className="flex items-start justify-between gap-3 rounded-2xl border bg-red-50 border-red-200 text-red-800 px-4 py-3 text-sm font-semibold">
          <span>⚠️ {err}</span>
          <button onClick={() => setErr("")} className="px-2 opacity-70 hover:opacity-100">×</button>
        </div>
      )}

      {classes.length === 0 ? (
        <Card className="text-center py-12">
          <div className="text-5xl mb-3">📚</div>
          <p className="font-black text-gray-900">No classes yet</p>
          <p className="text-sm text-gray-500 mt-1">Create a class for each age group you teach (maximum of {MAX_CLASSES} classes).</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {classes.map(cls => (
            <Card key={cls.id} className="hover:shadow-md hover:-translate-y-0.5 transition cursor-pointer" >
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="min-w-0">
                  <h4 className="font-black text-gray-900 text-lg truncate">{cls.name}</h4>
                  <AgeBadge value={cls.age_group} />
                </div>
                <button onClick={() => remove(cls)} className="text-red-600 hover:bg-red-50 p-1.5 rounded-lg">🗑️</button>
              </div>
              <div className="text-sm text-gray-600 mb-1">👶 {cls.student_count ?? 0} student{(cls.student_count ?? 0) === 1 ? "" : "s"}</div>
              <div className="text-sm mb-3 truncate">
                {cls.teacher_name
                  ? <span className="text-gray-600">👩‍🏫 {cls.teacher_name}{cls.teacher_email ? <span className="text-gray-400 text-xs"> · {cls.teacher_email}</span> : null}</span>
                  : <span className="text-orange-600 font-bold text-xs">⚠️ No teacher assigned</span>}
              </div>
              <Button variant="secondary" size="sm" className="w-full" onClick={() => setDetailClass(cls)}>Open class →</Button>
            </Card>
          ))}
        </div>
      )}

      {openAdd && <ClassModal onClose={() => setOpenAdd(false)} onSaved={() => { setOpenAdd(false); onChange(); }} />}
      {detailClass && <ClassDetail cls={detailClass} onClose={() => setDetailClass(null)} />}
    </div>
  );
}

function ClassModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({ className: "", ageGroup: "5-9", teacherName: "", teacherEmail: "", teacherPassword: "" });
  const [addTeacher, setAddTeacher] = useState(false);
  const [err, setErr] = useState(""); const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr("");
    if (addTeacher && form.teacherPassword.length < 8) { setErr("Teacher password must be at least 8 characters"); return; }
    setLoading(true);
    try {
      const payload: any = { className: form.className, ageGroup: form.ageGroup };
      if (addTeacher) Object.assign(payload, { teacherName: form.teacherName, teacherEmail: form.teacherEmail, teacherPassword: form.teacherPassword });
      await api.post("/admin/classes", payload);
      onSaved();
    } catch (e: any) { setErr(e.message); setLoading(false); }
  }

  return (
    <Modal open={true} onClose={onClose} title="Create a class">
      <form onSubmit={submit} className="space-y-3">
        <Input label="Class name" required placeholder="e.g. Sunbeams" value={form.className} onChange={e => setForm(f => ({ ...f, className: e.target.value }))} />
        <Select label="Age group" value={form.ageGroup} onChange={e => setForm(f => ({ ...f, ageGroup: e.target.value }))}>
          {AGE_GROUPS.map(g => <option key={g.value} value={g.value}>{g.label}</option>)}
        </Select>
        <label className="flex items-center gap-2 text-sm font-bold text-gray-700">
          <input type="checkbox" checked={addTeacher} onChange={e => setAddTeacher(e.target.checked)} className="w-4 h-4 accent-purple-700" />
          Add a teacher for this class
        </label>
        {addTeacher && (
          <div className="space-y-2 border-l-4 border-purple-200 pl-3">
            <Input label="Teacher name" required={addTeacher} value={form.teacherName} onChange={e => setForm(f => ({ ...f, teacherName: e.target.value }))} />
            <Input label="Teacher email" type="email" required={addTeacher} value={form.teacherEmail} onChange={e => setForm(f => ({ ...f, teacherEmail: e.target.value }))} />
            <Input label="Password (min 8 characters)" type="password" minLength={8} required={addTeacher} value={form.teacherPassword} onChange={e => setForm(f => ({ ...f, teacherPassword: e.target.value }))} />
          </div>
        )}
        {err && <p className="text-red-600 text-sm font-semibold">{err}</p>}
        <div className="flex gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose} className="flex-1">Cancel</Button>
          <Button type="submit" loading={loading} className="flex-1">Create class</Button>
        </div>
      </form>
    </Modal>
  );
}

function ClassDetail({ cls, onClose }: { cls: Class; onClose: () => void }) {
  const [students, setStudents] = useState<any[]>([]);
  const [weeks, setWeeks] = useState<any[]>([]);
  const router = useRouter();

  useEffect(() => {
    api.get(`/admin/classes/${cls.id}/students`).then(setStudents).catch(() => {});
    api.get(`/admin/weeks`).then(setWeeks).catch(() => {});
  }, [cls.id]);

  return (
    <Modal open={true} onClose={onClose} title={cls.name} size="lg">
      <div className="space-y-4">
        <div className="flex items-center gap-2 flex-wrap">
          <AgeBadge value={cls.age_group} />
          <span className="text-sm text-gray-600 font-semibold">{students.length} students</span>
          <span className="text-sm text-gray-600 font-semibold">· {cls.teacher_name ? `👩‍🏫 ${cls.teacher_name}` : "No teacher assigned"}</span>
        </div>

        <div>
          <h4 className="text-xs font-black text-gray-500 uppercase tracking-wider mb-2">Students</h4>
          {students.length === 0 ? <p className="text-sm text-gray-500 italic">No students assigned yet.</p> : (
            <div className="space-y-1">
              {students.map((s: any) => (
                <div key={s.id} className="flex items-center justify-between text-sm py-1.5 px-3 rounded-lg hover:bg-gray-50">
                  <span className="font-semibold">{s.name}</span>
                  <span className="text-xs text-gray-500">{s.parent_name}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          <h4 className="text-xs font-black text-gray-500 uppercase tracking-wider mb-2">Weekly Lessons</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-64 overflow-y-auto">
            {weeks.map((w: any) => (
              <button
                key={w.id}
                onClick={() => router.push(`/lesson/${w.id}/${cls.age_group}`)}
                className="text-left p-3 rounded-xl border border-gray-200 hover:border-purple-400 hover:bg-purple-50 transition"
              >
                <div className="text-xs font-black text-purple-600">Week {w.id}</div>
                <div className="text-sm font-bold text-gray-900 line-clamp-2">{w.title}</div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </Modal>
  );
}
