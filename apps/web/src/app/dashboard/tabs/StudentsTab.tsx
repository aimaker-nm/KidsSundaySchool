"use client";
import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { AgeBadge } from "@/components/ui/Badge";
import { AGE_GROUPS } from "@/lib/theme";
import { api } from "@/lib/api";

type Student = { id: string; name: string; parent_name: string; parent_email: string; age_group: string; class_id?: string };
type Class   = { id: string; name: string; age_group: string };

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
  const [copiedLink, setCopiedLink] = useState("");

  const filtered = students.filter(s =>
    (ageFilter === "all" || s.age_group === ageFilter) &&
    (search === "" || s.name.toLowerCase().includes(search.toLowerCase()) || s.parent_name.toLowerCase().includes(search.toLowerCase()))
  );

  async function remove(s: Student) {
    if (!confirm(`Remove ${s.name}?`)) return;
    await api.del(`/admin/students/${s.id}`);
    onChange();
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
        <Button onClick={() => setOpenAdd(true)}>+ Add Student</Button>
      </div>

      {/* Magic link copied */}
      {copiedLink && (
        <Card className="bg-green-50 border-green-200 animate-in slide-in-from-top duration-300">
          <div className="flex items-start gap-3">
            <div className="text-2xl">✓</div>
            <div className="flex-1 min-w-0">
              <p className="font-black text-green-900">Magic link ready — also emailed to parent</p>
              <div className="flex gap-2 mt-2">
                <input readOnly value={copiedLink} className="flex-1 text-xs bg-white border border-green-200 rounded-lg px-3 py-2 font-mono" />
                <Button variant="secondary" size="sm" onClick={() => { navigator.clipboard.writeText(copiedLink); }}>Copy</Button>
                <button onClick={() => setCopiedLink("")} className="text-green-700 px-2">×</button>
              </div>
            </div>
          </div>
        </Card>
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
          return (
            <Card key={s.id} className="hover:shadow-md transition group">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 mb-1"><h4 className="font-black text-gray-900 truncate">{s.name}</h4><AgeBadge value={s.age_group} /></div>
                  <p className="text-xs text-gray-500 truncate">👤 {s.parent_name}</p>
                  <p className="text-xs text-gray-500 truncate">✉️ {s.parent_email}</p>
                  <p className="text-xs mt-1.5">
                    {cls ? <span className="text-green-700 font-bold">📚 {cls.name}</span> : <span className="text-orange-600 font-bold">⚠️ Not in a class</span>}
                  </p>
                </div>
                <div className="opacity-0 group-hover:opacity-100 md:opacity-100 flex gap-1 transition">
                  <button onClick={() => setEditStudent(s)} className="text-purple-600 hover:bg-purple-50 p-1.5 rounded-lg">✏️</button>
                  <button onClick={() => remove(s)} className="text-red-600 hover:bg-red-50 p-1.5 rounded-lg">🗑️</button>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {openAdd && (
        <StudentModal
          onClose={() => setOpenAdd(false)}
          onSaved={(link) => { setOpenAdd(false); if (link) setCopiedLink(link); onChange(); }}
        />
      )}

      {editStudent && (
        <StudentModal
          student={editStudent}
          onClose={() => setEditStudent(null)}
          onSaved={() => { setEditStudent(null); onChange(); }}
        />
      )}
    </div>
  );
}

function StudentModal({ student, onClose, onSaved }: { student?: Student; onClose: () => void; onSaved: (magicLink?: string) => void }) {
  const [form, setForm] = useState({
    name:        student?.name ?? "",
    parentName:  student?.parent_name ?? "",
    parentEmail: student?.parent_email ?? "",
    ageGroup:    student?.age_group ?? "5-9",
  });
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setLoading(true); setErr("");
    try {
      if (student) {
        await api.put(`/admin/students/${student.id}`, form);
        onSaved();
      } else {
        const d = await api.post("/admin/students", form);
        onSaved(d.magicLink);
      }
    } catch (e: any) { setErr(e.message); setLoading(false); }
  }

  return (
    <Modal open={true} onClose={onClose} title={student ? "Edit student" : "Add student"}>
      <form onSubmit={submit} className="space-y-3">
        <Input label="Child's name" required value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
        <Input label="Parent's name" required value={form.parentName} onChange={e => setForm(f => ({ ...f, parentName: e.target.value }))} />
        <Input label="Parent's email" type="email" required value={form.parentEmail} onChange={e => setForm(f => ({ ...f, parentEmail: e.target.value }))} />
        <Select label="Age group" value={form.ageGroup} onChange={e => setForm(f => ({ ...f, ageGroup: e.target.value }))}>
          {AGE_GROUPS.map(g => <option key={g.value} value={g.value}>{g.label}</option>)}
        </Select>
        {err && <p className="text-red-600 text-sm font-semibold">{err}</p>}
        <div className="flex gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose} className="flex-1">Cancel</Button>
          <Button type="submit" loading={loading} className="flex-1">{student ? "Save changes" : "Add student"}</Button>
        </div>
      </form>
    </Modal>
  );
}
