"use client";
import { useEffect, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Input";
import { AgeBadge } from "@/components/ui/Badge";
import { api } from "@/lib/api";

type Class = { id: string; name: string; age_group: string };

export function AttendanceTab({ classes }: { classes: Class[] }) {
  const [selectedClass, setSelectedClass] = useState<string>(classes[0]?.id ?? "");
  const [weeks, setWeeks] = useState<any[]>([]);
  const [selectedWeek, setSelectedWeek] = useState<number>(1);
  const [students, setStudents] = useState<any[]>([]);
  const [attended, setAttended] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);
  const [loadErr, setLoadErr] = useState("");

  useEffect(() => { api.get("/admin/weeks").then(setWeeks).catch(() => {}); }, []);
  useEffect(() => {
    if (!selectedClass) return;
    setLoadErr("");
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
  }

  async function save() {
    if (!selectedClass) return;
    setSaving(true);
    const presentIds = Array.from(attended);
    const absentIds  = students.filter(s => !attended.has(s.id)).map(s => s.id);
    try {
      await api.post(`/admin/classes/${selectedClass}/attendance`, { weekId: selectedWeek, presentIds, absentIds });
    } finally { setSaving(false); }
  }

  const cls = classes.find(c => c.id === selectedClass);

  if (classes.length === 0) {
    return (
      <Card className="text-center py-12 animate-in fade-in duration-300">
        <div className="text-5xl mb-3">📋</div>
        <p className="font-black text-gray-900">No classes to track</p>
        <p className="text-sm text-gray-500 mt-1">Create a class first, then come back here.</p>
      </Card>
    );
  }

  return (
    <div className="space-y-4 animate-in fade-in duration-300">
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
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <h3 className="font-black text-gray-900">{cls.name}</h3>
              <AgeBadge value={cls.age_group} />
            </div>
            <div className="text-sm font-bold text-gray-600">{attended.size} / {students.length} present</div>
          </div>

          {students.length === 0 ? (
            <div className="py-6 text-center">
              <p className="text-sm text-gray-500 italic">No students in this class yet.</p>
              {loadErr && <p className="text-xs text-gray-400 mt-1">{loadErr}</p>}
            </div>
          ) : (
            <>
              <div className="space-y-1">
                {students.map(s => {
                  const on = attended.has(s.id);
                  return (
                    <button
                      key={s.id}
                      onClick={() => toggle(s.id)}
                      className={`w-full flex items-center justify-between p-3 rounded-xl border-2 transition ${on ? "bg-green-50 border-green-400" : "bg-white border-gray-200 hover:border-gray-300"}`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-6 h-6 rounded-full flex items-center justify-center text-white font-black text-sm ${on ? "bg-green-500" : "bg-gray-300"}`}>{on ? "✓" : ""}</div>
                        <span className={`font-bold ${on ? "text-green-900" : "text-gray-700"}`}>{s.name}</span>
                      </div>
                      <span className={`text-xs font-bold ${on ? "text-green-700" : "text-gray-400"}`}>{on ? "PRESENT" : "TAP TO MARK"}</span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-4">
                <Button onClick={save} loading={saving} className="w-full">Save attendance</Button>
              </div>
            </>
          )}
        </Card>
      )}
    </div>
  );
}
