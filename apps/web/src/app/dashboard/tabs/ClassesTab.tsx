"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Button, IconButton } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { AgeBadge, AgeChip, Badge } from "@/components/ui/Badge";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { Mascot } from "@/components/brand/Mascot";
import { IconKid, IconTeam, IconTrash } from "@/components/icons";
import { AGE_GROUPS } from "@/lib/theme";
import { ageBorderTop } from "@/components/ui/ageStyles";
import { api } from "@/lib/api";

type Class = {
  id: string; name: string; age_group: string;
  student_count?: number;
  teacher_id?: string | null; teacher_name?: string | null; teacher_email?: string | null;
};

/** Must match MAX_CLASSES in apps/api/src/routes/admin.ts */
const MAX_CLASSES = 4;

export function ClassesTab({ classes, onChange, openAdd, setOpenAdd, initialAgeGroup }: {
  classes: Class[];
  onChange: () => void;
  openAdd: boolean;
  setOpenAdd: (v: boolean) => void;
  /** Pre-selects the age group in the create modal (from the overview's "Create a … class" nudge). */
  initialAgeGroup?: string;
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
    <div className="space-y-3.5">
      <PageHeader
        title="Classes"
        subtitle={<>{classes.length} / {MAX_CLASSES} classes{atLimit && <span className="text-[#9A4B00]"> · maximum reached, delete one to create another</span>}</>}
        actions={<Button size="sm" onClick={() => setOpenAdd(true)} disabled={atLimit} title={atLimit ? `Maximum of ${MAX_CLASSES} classes` : undefined}>+ Create class</Button>}
      />

      {err && <Notice kind="err" onClose={() => setErr("")}>{err}</Notice>}

      {classes.length === 0 ? (
        <EmptyState
          mascot="5-9"
          title="No classes yet"
          text={`Create a class for each age group you teach (maximum of ${MAX_CLASSES} classes).`}
          action={<Button onClick={() => setOpenAdd(true)}>+ Create your first class</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {classes.map(cls => {
            const count = cls.student_count ?? 0;
            return (
              <Card key={cls.id} padding={false} className={`p-4 border-t-[6px] ${ageBorderTop[cls.age_group] ?? "border-t-ld-primary"}`}>
                <div className="flex items-start gap-3">
                  <Mascot age={cls.age_group} className="w-14 flex-none" decorative />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="font-display font-semibold text-lg leading-tight truncate">{cls.name}</h3>
                        <AgeBadge value={cls.age_group} className="mt-1" />
                      </div>
                      <IconButton label={`Delete ${cls.name}`} tone="danger" onClick={() => remove(cls)}><IconTrash className="w-[18px] h-[18px]" /></IconButton>
                    </div>
                    <div className="mt-2 space-y-1 text-[13px] font-semibold text-[#6B5E85]">
                      <p className="flex items-center gap-1.5"><IconKid className="w-4 h-4" />{count} student{count === 1 ? "" : "s"}</p>
                      <p className="flex items-center gap-1.5 min-w-0">
                        <IconTeam className="w-4 h-4 flex-none" />
                        {cls.teacher_name
                          ? <span className="truncate">{cls.teacher_name}{cls.teacher_email ? <span className="text-xs"> · {cls.teacher_email}</span> : null}</span>
                          : <Badge color="warn">No teacher assigned</Badge>}
                      </p>
                    </div>
                  </div>
                </div>
                <Button variant="secondary" size="sm" className="w-full mt-3" onClick={() => setDetailClass(cls)}>Open class →</Button>
              </Card>
            );
          })}
        </div>
      )}

      {openAdd && <ClassModal initialAgeGroup={initialAgeGroup} onClose={() => setOpenAdd(false)} onSaved={() => { setOpenAdd(false); onChange(); }} />}
      {detailClass && <ClassDetail cls={detailClass} onClose={() => setDetailClass(null)} />}
    </div>
  );
}

function ClassModal({ onClose, onSaved, initialAgeGroup }: { onClose: () => void; onSaved: () => void; initialAgeGroup?: string }) {
  const startAge = AGE_GROUPS.some(g => g.value === initialAgeGroup) ? (initialAgeGroup as string) : "5-9";
  const [form, setForm] = useState({ className: "", ageGroup: startAge, teacherName: "", teacherEmail: "", teacherPassword: "" });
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
        <label className="flex items-center gap-2 text-sm font-bold text-ld-text">
          <input type="checkbox" checked={addTeacher} onChange={e => setAddTeacher(e.target.checked)} className="w-4 h-4 accent-ld-primary" />
          Add a teacher for this class
        </label>
        {addTeacher && (
          <div className="space-y-2 border-l-4 border-ld-primary-soft pl-3">
            <Input label="Teacher name" required={addTeacher} value={form.teacherName} onChange={e => setForm(f => ({ ...f, teacherName: e.target.value }))} />
            <Input label="Teacher email" type="email" required={addTeacher} value={form.teacherEmail} onChange={e => setForm(f => ({ ...f, teacherEmail: e.target.value }))} />
            <Input label="Password (min 8 characters)" type="password" minLength={8} required={addTeacher} value={form.teacherPassword} onChange={e => setForm(f => ({ ...f, teacherPassword: e.target.value }))} />
          </div>
        )}
        {err && <Notice kind="err">{err}</Notice>}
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
        <div className="flex items-center gap-2 flex-wrap text-sm font-semibold text-[#6B5E85]">
          <AgeBadge value={cls.age_group} />
          <span>{students.length} student{students.length === 1 ? "" : "s"}</span>
          <span>· {cls.teacher_name ? cls.teacher_name : "No teacher assigned"}</span>
        </div>

        <div>
          <h4 className="text-[11px] font-extrabold text-[#6B5E85] uppercase tracking-[.08em] mb-2">Students</h4>
          {students.length === 0 ? <p className="text-sm text-[#6B5E85] font-semibold italic">No students assigned yet.</p> : (
            <div className="space-y-1">
              {students.map((s: any) => (
                <div key={s.id} className="flex items-center justify-between text-sm py-1.5 px-3 rounded-lg hover:bg-ld-bg">
                  <span className="font-bold">{s.name}</span>
                  <span className="text-xs text-[#6B5E85] font-semibold">{s.parent_name}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          <h4 className="text-[11px] font-extrabold text-[#6B5E85] uppercase tracking-[.08em] mb-2">Weekly lessons</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-64 overflow-y-auto">
            {weeks.map((w: any) => (
              <button
                key={w.id}
                type="button"
                onClick={() => router.push(`/lesson/${w.id}/${cls.age_group}`)}
                className="text-left p-3 rounded-ld-sm border-2 border-[#E6DFF0] hover:border-ld-primary hover:bg-ld-primary-soft transition focus:outline-none focus-visible:ring-2 focus-visible:ring-ld-primary/50"
              >
                <AgeChip value={cls.age_group}>Week {w.id}</AgeChip>
                <div className="text-sm font-bold text-ld-text mt-1 line-clamp-2">{w.title}</div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </Modal>
  );
}
