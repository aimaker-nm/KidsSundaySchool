"use client";
import { useEffect, useState } from "react";
import { Card, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Input";
import { AgeBadge } from "@/components/ui/Badge";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { AttendanceList } from "@/components/ui/AttendanceList";
import { Notice } from "@/components/ui/Notice";
import { api } from "@/lib/api";

type Class = { id: string; name: string; age_group: string };

export function AttendanceTab({ classes }: { classes: Class[] }) {
  const [selectedClass, setSelectedClass] = useState<string>(classes[0]?.id ?? "");
  const [weeks, setWeeks] = useState<any[]>([]);
  const [selectedWeek, setSelectedWeek] = useState<number>(1);
  const [students, setStudents] = useState<any[]>([]);
  const [attended, setAttended] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [loadErr, setLoadErr] = useState("");
  const [saveErr, setSaveErr] = useState("");

  useEffect(() => { api.get("/admin/weeks").then(setWeeks).catch(() => {}); }, []);
  useEffect(() => {
    if (!selectedClass) return;
    setLoadErr(""); setSaveErr("");
    // Both endpoints 404 ("Class not found") when the class isn't in this church; treat that
    // (and any other failure) as an empty roster rather than leaving stale/blank state.
    api.get(`/admin/classes/${selectedClass}/students`)
      .then(r => setStudents(Array.isArray(r) ? r : []))
      .catch(e => { setStudents([]); setLoadErr(e?.message ?? "Could not load class"); });
    api.get(`/admin/classes/${selectedClass}/attendance/${selectedWeek}`)
      .then(r => setAttended(new Set(Array.isArray(r) ? r : [])))
      .catch(() => setAttended(new Set()));
  }, [selectedClass, selectedWeek]);

  function toggle(id: string) {
    setAttended(prev => {
      const n = new Set(prev);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
    setSaved(false); setSaveErr("");
  }

  async function save() {
    if (!selectedClass) return;
    setSaving(true); setSaved(false); setSaveErr("");
    const presentIds = Array.from(attended);
    const absentIds  = students.filter(s => !attended.has(s.id)).map(s => s.id);
    try {
      await api.post(`/admin/classes/${selectedClass}/attendance`, { weekId: selectedWeek, presentIds, absentIds });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (e: any) {
      setSaveErr(e?.message || "Could not save attendance. Please try again.");
    } finally { setSaving(false); }
  }

  const cls = classes.find(c => c.id === selectedClass);

  if (classes.length === 0) {
    return (
      <div className="space-y-3.5">
        <PageHeader title="Attendance" />
        <EmptyState mascot="0-4" title="No classes to track" text="Create a class first, then come back here." />
      </div>
    );
  }

  return (
    <div className="space-y-3.5">
      <PageHeader title="Attendance" subtitle="Mark who was present in each class, week by week." />

      <Card>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Select label="Class" value={selectedClass} onChange={e => setSelectedClass(e.target.value)}>
            {classes.map(c => <option key={c.id} value={c.id}>{c.name} · Ages {c.age_group}</option>)}
          </Select>
          <Select label="Week" value={selectedWeek} onChange={e => setSelectedWeek(Number(e.target.value))}>
            {weeks.map((w: any) => <option key={w.id} value={w.id}>Week {w.id} — {w.title}</option>)}
          </Select>
        </div>
      </Card>

      {cls && (
        <Card>
          <CardTitle right={<span className="text-sm font-extrabold text-[#6B5E85]">{attended.size} / {students.length} present</span>}>
            <span className="inline-flex items-center gap-2 flex-wrap">{cls.name} <AgeBadge value={cls.age_group} /></span>
          </CardTitle>

          {students.length === 0 ? (
            <div className="py-6 text-center">
              <p className="text-sm text-[#6B5E85] font-semibold italic">No students in this class yet.</p>
              {loadErr && <p className="text-xs text-[#9C92B0] mt-1">{loadErr}</p>}
            </div>
          ) : (
            <>
              <div className="mt-3"><AttendanceList students={students} attended={attended} onToggle={toggle} /></div>
              <div className="mt-4 flex items-center gap-3">
                <Button onClick={save} loading={saving} className="flex-1 sm:flex-none sm:min-w-[200px]">Save attendance</Button>
                {saved && <span role="status" className="text-[#256B2A] font-extrabold text-sm">✓ Saved</span>}
              </div>
              {saveErr && <Notice kind="err" className="mt-3" onClose={() => setSaveErr("")}>{saveErr}</Notice>}
            </>
          )}
        </Card>
      )}
    </div>
  );
}
