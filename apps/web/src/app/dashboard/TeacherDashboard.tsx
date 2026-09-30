"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { PageLayout, AppHeader } from "@/components/ui/PageLayout";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { TabBar, Tab } from "@/components/ui/TabBar";
import { AgeBadge } from "@/components/ui/Badge";
import { api } from "@/lib/api";

type TabId = "home" | "students" | "lessons" | "attendance" | "settings";

export function TeacherDashboard({ onLogout }: { onLogout: () => void }) {
  const router = useRouter();
  const [tab, setTab] = useState<TabId>("home");

  const [me, setMe]             = useState<any>(null);
  const [students, setStudents] = useState<any[]>([]);
  const [weeks, setWeeks]       = useState<any[]>([]);
  const [loading, setLoading]   = useState(true);

  async function refresh() {
    const [meD, studD, wkD] = await Promise.all([
      api.get("/teacher/me").catch(() => null),
      api.get("/teacher/students").catch(() => []),
      api.get("/teacher/weeks").catch(() => []),
    ]);
    setMe(meD); setStudents(studD); setWeeks(wkD);
    setLoading(false);
  }

  useEffect(() => { refresh(); }, []);

  const tabs: Tab<TabId>[] = [
    { id: "home",       label: "Home",       icon: "🏠" },
    { id: "students",   label: "Students",   icon: "🧒", badge: students.length || undefined },
    { id: "lessons",    label: "Lessons",    icon: "📚" },
    { id: "attendance", label: "Attendance", icon: "✅" },
    { id: "settings",   label: "Settings",   icon: "⚙️" },
  ];

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="animate-spin w-12 h-12 border-4 border-green-600 border-t-transparent rounded-full" />
    </div>
  );

  return (
    <PageLayout
      header={
        <AppHeader
          subtitle={`${me?.name ?? "Teacher"} · ${me?.class?.name ?? "No class"}`}
          right={<Button variant="ghost" size="sm" className="text-white hover:bg-white/10" onClick={onLogout}>Sign out</Button>}
        />
      }
    >
      <div className="mb-4"><TabBar tabs={tabs} active={tab} onChange={setTab} /></div>

      {tab === "home"       && <HomeTab       me={me} students={students} weeks={weeks} onOpenTab={setTab} />}
      {tab === "students"   && <StudentsView  students={students} />}
      {tab === "lessons"    && <LessonsTab    weeks={weeks} ageGroup={me?.ageGroup} onOpen={(wk) => router.push(`/lesson/${wk}/${me?.ageGroup}`)} />}
      {tab === "attendance" && <AttendanceTab me={me} students={students} weeks={weeks} />}
      {tab === "settings"   && <SettingsView  me={me} onLogout={onLogout} />}
    </PageLayout>
  );
}

/* ── HOME ── */
function HomeTab({ me, students, weeks, onOpenTab }: { me: any; students: any[]; weeks: any[]; onOpenTab: (t: TabId) => void }) {
  const currentWeek = weeks[0];
  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      <Card className="bg-gradient-to-br from-green-600 via-green-700 to-green-800 border-0 text-white">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-green-200 text-xs font-black uppercase tracking-widest mb-1">Welcome back</p>
            <h2 className="text-2xl md:text-3xl font-black">{me?.name}</h2>
            <div className="flex items-center gap-2 mt-2">
              {me?.class ? (
                <>
                  <span className="bg-white/20 backdrop-blur rounded-full px-3 py-1 text-xs font-black">📚 {me.class.name}</span>
                  <AgeBadge value={me?.ageGroup} />
                </>
              ) : (
                <span className="bg-orange-500/30 border border-orange-300 text-orange-100 rounded-full px-3 py-1 text-xs font-black">⚠️ No class assigned — ask your admin</span>
              )}
            </div>
          </div>
          <div className="text-5xl md:text-6xl">🍎</div>
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-3">
        <button onClick={() => onOpenTab("students")} className="text-left">
          <Card className="hover:shadow-md hover:-translate-y-0.5 transition">
            <div className="text-2xl mb-1">🧒</div>
            <div className="text-3xl font-black text-gray-900">{students.length}</div>
            <div className="text-xs font-bold text-gray-500 uppercase tracking-wider">Students</div>
          </Card>
        </button>
        <button onClick={() => onOpenTab("lessons")} className="text-left">
          <Card className="hover:shadow-md hover:-translate-y-0.5 transition">
            <div className="text-2xl mb-1">📖</div>
            <div className="text-3xl font-black text-gray-900">{weeks.length}</div>
            <div className="text-xs font-bold text-gray-500 uppercase tracking-wider">Weekly Lessons</div>
          </Card>
        </button>
      </div>

      {currentWeek && me?.ageGroup && (
        <Card>
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xs font-black text-purple-600 bg-purple-100 px-2 py-0.5 rounded-full">WEEK {currentWeek.id}</span>
            <span className="text-xs text-gray-500 font-semibold">This week's lesson</span>
          </div>
          <h3 className="text-xl font-black text-gray-900">{currentWeek.title}</h3>
          <p className="text-sm text-gray-500 mt-1">{currentWeek.theme}</p>
          <a href={`/lesson/${currentWeek.id}/${me.ageGroup}`} className="inline-flex items-center gap-1 mt-3 text-purple-700 font-black hover:underline text-sm">Open lesson →</a>
        </Card>
      )}
    </div>
  );
}

/* ── STUDENTS ── */
function StudentsView({ students }: { students: any[] }) {
  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {students.length === 0 ? (
        <Card className="text-center py-12">
          <div className="text-5xl mb-3">🧒</div>
          <p className="font-black text-gray-900">No students in your class yet</p>
          <p className="text-sm text-gray-500 mt-1">Your admin will assign students to your class.</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {students.map(s => (
            <Card key={s.id} className="hover:shadow-md transition">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 bg-green-100 text-green-700 rounded-full flex items-center justify-center font-black flex-shrink-0">
                  {s.name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 mb-1"><h4 className="font-black text-gray-900 truncate">{s.name}</h4><AgeBadge value={s.age_group} /></div>
                  <p className="text-xs text-gray-500 truncate">👤 {s.parent_name || "—"}</p>
                  <p className="text-xs text-gray-500 truncate">✉️ {s.parent_email || "—"}</p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

/* ── LESSONS ── */
function LessonsTab({ weeks, ageGroup, onOpen }: { weeks: any[]; ageGroup?: string; onOpen: (weekId: number) => void }) {
  if (!ageGroup) return (
    <Card className="text-center py-12 animate-in fade-in duration-300">
      <div className="text-5xl mb-3">⚠️</div>
      <p className="font-black text-gray-900">No age group set</p>
      <p className="text-sm text-gray-500 mt-1">Ask your admin to assign your age group.</p>
    </Card>
  );
  return (
    <div className="space-y-3 animate-in fade-in duration-300">
      <p className="text-sm text-gray-600 font-semibold">Lessons for <AgeBadge value={ageGroup} /></p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {weeks.map((w: any) => (
          <button
            key={w.id}
            onClick={() => onOpen(w.id)}
            className="text-left"
          >
            <Card className="hover:shadow-md hover:-translate-y-0.5 transition h-full">
              <div className="flex items-start justify-between mb-2">
                <span className="text-xs font-black text-purple-600 bg-purple-100 px-2 py-0.5 rounded-full">WEEK {w.id}</span>
                <span className="text-2xl">📖</span>
              </div>
              <h4 className="font-black text-gray-900 text-lg leading-tight">{w.title}</h4>
              <p className="text-xs text-gray-500 mt-1">{w.theme}</p>
              <p className="text-xs text-purple-700 font-bold mt-3">Open lesson →</p>
            </Card>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ── ATTENDANCE ── */
function AttendanceTab({ me, students, weeks }: { me: any; students: any[]; weeks: any[] }) {
  const [weekId, setWeekId] = useState(weeks[0]?.id ?? 1);
  const [attended, setAttended] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    api.get(`/teacher/attendance/${weekId}`).then(r => setAttended(new Set(r))).catch(() => setAttended(new Set()));
  }, [weekId]);

  function toggle(id: string) {
    setAttended(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
    setSaved(false);
  }

  async function save() {
    setSaving(true); setSaved(false);
    try {
      await api.post("/teacher/attendance", {
        weekId,
        presentIds: Array.from(attended),
        absentIds: students.filter(s => !attended.has(s.id)).map(s => s.id),
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } finally { setSaving(false); }
  }

  if (!me?.classId) return (
    <Card className="text-center py-12 animate-in fade-in duration-300">
      <div className="text-5xl mb-3">⚠️</div>
      <p className="font-black text-gray-900">No class assigned</p>
      <p className="text-sm text-gray-500 mt-1">Ask your admin to assign you to a class.</p>
    </Card>
  );

  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      <Card>
        <Select label="Week" value={weekId} onChange={e => setWeekId(Number(e.target.value))}>
          {weeks.map((w: any) => <option key={w.id} value={w.id}>Week {w.id} — {w.title}</option>)}
        </Select>
      </Card>

      <Card>
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-black text-gray-900">Mark attendance</h3>
          <div className="text-sm font-bold text-gray-600">{attended.size} / {students.length} present</div>
        </div>

        {students.length === 0 ? (
          <p className="text-sm text-gray-500 italic py-6 text-center">No students to mark.</p>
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
            <div className="mt-4 flex items-center gap-3">
              <Button onClick={save} loading={saving} className="flex-1">Save attendance</Button>
              {saved && <span className="text-green-700 font-black text-sm animate-in fade-in">✓ Saved</span>}
            </div>
          </>
        )}
      </Card>
    </div>
  );
}

/* ── SETTINGS ── */
function SettingsView({ me, onLogout }: { me: any; onLogout: () => void }) {
  const [pwd, setPwd] = useState({ current: "", next: "", confirm: "" });
  const [err, setErr] = useState(""); const [ok, setOk] = useState(""); const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr(""); setOk("");
    if (pwd.next !== pwd.confirm) return setErr("New passwords do not match");
    if (pwd.next.length < 6) return setErr("Password must be at least 6 characters");
    setLoading(true);
    try {
      await api.put("/teacher/password", { currentPassword: pwd.current, newPassword: pwd.next });
      setOk("Password updated."); setPwd({ current: "", next: "", confirm: "" });
    } catch (e: any) { setErr(e.message); }
    finally { setLoading(false); }
  }

  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      <Card>
        <h3 className="font-black text-gray-900 mb-3">My Profile</h3>
        <div className="space-y-1 text-sm">
          <p><span className="font-bold text-gray-500">Name:</span> {me?.name}</p>
          <p><span className="font-bold text-gray-500">Email:</span> {me?.email}</p>
          <p><span className="font-bold text-gray-500">Age group:</span> <AgeBadge value={me?.ageGroup} /></p>
          <p><span className="font-bold text-gray-500">Class:</span> {me?.class?.name ?? "None"}</p>
        </div>
      </Card>

      <Card>
        <h3 className="font-black text-gray-900 mb-3">Change Password</h3>
        <form onSubmit={submit} className="space-y-3">
          <Input label="Current password" type="password" required value={pwd.current} onChange={e => setPwd(p => ({ ...p, current: e.target.value }))} />
          <Input label="New password" type="password" required value={pwd.next} onChange={e => setPwd(p => ({ ...p, next: e.target.value }))} />
          <Input label="Confirm new password" type="password" required value={pwd.confirm} onChange={e => setPwd(p => ({ ...p, confirm: e.target.value }))} />
          {err && <p className="text-red-600 text-sm font-semibold">{err}</p>}
          {ok  && <p className="text-green-700 text-sm font-semibold">{ok}</p>}
          <Button type="submit" loading={loading}>Update password</Button>
        </form>
      </Card>

      <Card><Button variant="danger" onClick={onLogout} className="w-full md:w-auto">Sign out</Button></Card>
    </div>
  );
}
