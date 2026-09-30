"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell, NavItem, initialsOf } from "@/components/shell/AppShell";
import { Card, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { AgeBadge, AgeChip, Badge } from "@/components/ui/Badge";
import { StatCard } from "@/components/ui/Stat";
import { Notice, FormMessage } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { AttendanceList } from "@/components/ui/AttendanceList";
import { LogoMark } from "@/components/brand/Logo";
import { Mascot } from "@/components/brand/Mascot";
import { IconHome, IconKid, IconBook, IconCheck, IconGear, IconPrint, IconTick } from "@/components/icons";
import { ageColors } from "@/lib/theme";
import { ageBorderTop, statToneFor } from "@/components/ui/ageStyles";
import { api } from "@/lib/api";

type TabId = "home" | "students" | "lessons" | "attendance" | "settings";

/* Selected week is remembered per teacher so it survives reloads. */
const weekStorageKey = (teacherId: string) => `kss_teacher_week_${teacherId}`;
const latestWeekId = (weeks: any[]): number | null =>
  weeks.length ? Math.max(...weeks.map((w: any) => Number(w.id))) : null;

/* Completion state is keyed "weekId:studentId". Seeded from the server (each roster
   entry carries `completed_weeks: number[]`) and updated optimistically on mark. */
const completionKey = (weekId: number, studentId: string) => `${weekId}:${studentId}`;
const completionsFromRoster = (students: any[]): Set<string> => {
  const set = new Set<string>();
  for (const s of students) {
    for (const w of Array.isArray(s?.completed_weeks) ? s.completed_weeks : []) set.add(completionKey(Number(w), s.id));
  }
  return set;
};

const softTone = (age?: string) => ageColors[age as keyof typeof ageColors]?.soft ?? "bg-ld-primary-soft";

export function TeacherDashboard({ onLogout }: { onLogout: () => void }) {
  const router = useRouter();
  const [tab, setTab] = useState<TabId>("home");

  const [me, setMe]             = useState<any>(null);
  const [students, setStudents] = useState<any[]>([]);
  const [weeks, setWeeks]       = useState<any[]>([]);
  const [loading, setLoading]   = useState(true);

  const [weekId, setWeekId]       = useState<number | null>(null);
  const [completed, setCompleted] = useState<Set<string>>(new Set());

  async function refresh() {
    const [meD, studD, wkD] = await Promise.all([
      api.get("/teacher/me").catch(() => null),
      api.get("/teacher/students").catch(() => []),
      api.get("/teacher/weeks").catch(() => []),
    ]);
    setMe(meD); setStudents(studD); setWeeks(wkD);
    setCompleted(completionsFromRoster(Array.isArray(studD) ? studD : []));

    // Default to the highest week id (same rule as getLatestWeek on the child page),
    // unless this teacher previously picked a week that still exists.
    const latest = latestWeekId(wkD);
    let initial = latest;
    if (meD?.id) {
      try {
        const stored = Number(localStorage.getItem(weekStorageKey(meD.id)));
        if (stored && wkD.some((w: any) => Number(w.id) === stored)) initial = stored;
      } catch { /* localStorage unavailable — fall back to latest */ }
    }
    setWeekId(initial);
    setLoading(false);
  }

  useEffect(() => { refresh(); }, []);

  function selectWeek(id: number) {
    setWeekId(id);
    if (me?.id) { try { localStorage.setItem(weekStorageKey(me.id), String(id)); } catch { /* ignore */ } }
  }

  /* Optimistically records the completion locally; returns the week the server recorded. */
  async function markComplete(studentId: string): Promise<number> {
    if (weekId == null) throw new Error("No week selected");
    const res = await api.post<{ success: boolean; weekId?: number }>(`/teacher/students/${studentId}/complete`, { weekId });
    const recordedWeek = typeof res?.weekId === "number" ? res.weekId : weekId;
    setCompleted(prev => new Set(prev).add(completionKey(recordedWeek, studentId)));
    return recordedWeek;
  }

  const nav: NavItem<TabId>[] = [
    { id: "home",       label: "Home",       icon: <IconHome /> },
    { id: "students",   label: "Students",   icon: <IconKid />, badge: students.length || undefined },
    { id: "lessons",    label: "Lessons",    icon: <IconBook />, badge: weeks.length || undefined },
    { id: "attendance", label: "Attendance", icon: <IconCheck /> },
    { id: "settings",   label: "Settings",   icon: <IconGear /> },
  ];

  if (loading) return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-ld-bg" role="status" aria-label="Loading">
      <LogoMark className="w-14 h-14" />
      <div className="animate-spin w-8 h-8 border-4 border-ld-primary border-t-transparent rounded-full" />
    </div>
  );

  return (
    <AppShell
      nav={nav}
      active={tab}
      onNavigate={setTab}
      church={me?.class?.name ?? "No class yet"}
      role="Teacher"
      userName={me?.name}
      userEmail={me?.email}
      onSignOut={onLogout}
      mobileSubtitle={`${me?.name ?? "Teacher"} · ${me?.class?.name ?? "No class"}`}
    >
      {tab === "home"       && <HomeTab       me={me} students={students} weeks={weeks} weekId={weekId} onWeekChange={selectWeek} onOpenTab={setTab} />}
      {tab === "students"   && <StudentsView  me={me} students={students} weeks={weeks} weekId={weekId} onWeekChange={selectWeek} completed={completed} onMarkComplete={markComplete} />}
      {tab === "lessons"    && <LessonsTab    weeks={weeks} ageGroup={me?.ageGroup} onOpen={(wk) => router.push(`/lesson/${wk}/${me?.ageGroup}`)} />}
      {tab === "attendance" && <AttendanceTab me={me} students={students} weeks={weeks} weekId={weekId} onWeekChange={selectWeek} />}
      {tab === "settings"   && <SettingsView  me={me} onLogout={onLogout} />}
    </AppShell>
  );
}

/* ── WEEK PICKER (shared by Home / Students / Attendance) ── */
function WeekPicker({ weeks, weekId, onChange }: { weeks: any[]; weekId: number | null; onChange: (id: number) => void }) {
  if (weeks.length === 0) return null;
  return (
    <Select label="Week" value={weekId ?? ""} onChange={e => onChange(Number(e.target.value))}>
      {weeks.map((w: any) => <option key={w.id} value={w.id}>Week {w.id} — {w.title}</option>)}
    </Select>
  );
}

/* ── HOME ── */
function HomeTab({ me, students, weeks, weekId, onWeekChange, onOpenTab }: {
  me: any; students: any[]; weeks: any[]; weekId: number | null; onWeekChange: (id: number) => void; onOpenTab: (t: TabId) => void;
}) {
  const currentWeek = weeks.find((w: any) => Number(w.id) === weekId);
  const age: string | undefined = me?.ageGroup;
  const tone = ageColors[age as keyof typeof ageColors];
  return (
    <div className="space-y-4">
      {/* Greeting card in the class's age tint with its mascot */}
      <div className={`rounded-ld shadow-ld text-white p-5 flex items-end gap-3 ${tone?.solid ?? "bg-ld-primary"}`}>
        <div className="flex-1 min-w-0 pb-1">
          <p className="text-[11px] font-extrabold uppercase tracking-[.1em] opacity-90">Welcome back</p>
          <h1 className="font-display font-bold text-[26px] md:text-[30px] leading-tight mt-1 truncate">{me?.name}</h1>
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            {me?.class ? (
              <>
                <span className="bg-white/20 rounded-full px-3 py-1 text-xs font-extrabold">{me.class.name}</span>
                <span className="bg-white text-ld-text rounded-full px-2.5 py-1 text-[11px] font-extrabold">Ages {me.ageGroup}</span>
              </>
            ) : (
              <span className="bg-ld-accent text-ld-text rounded-full px-3 py-1 text-xs font-extrabold">No class assigned — ask your admin</span>
            )}
          </div>
        </div>
        <Mascot age={age} className="w-24 md:w-28 flex-none -mb-5 -mr-1" decorative />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <StatCard icon={<IconKid />} value={students.length} label="Students" tone={statToneFor(age)} onClick={() => onOpenTab("students")} />
        <StatCard icon={<IconBook />} value={weeks.length} label="Weekly lessons" tone="purple" onClick={() => onOpenTab("lessons")} />
      </div>

      {weeks.length > 0 && (
        <Card className={softTone(age)}>
          <WeekPicker weeks={weeks} weekId={weekId} onChange={onWeekChange} />
          {currentWeek && me?.ageGroup && (
            <div className="mt-4 pt-4 border-t border-ld-text/10 flex items-start gap-3.5">
              <Mascot age={age} className="w-14 flex-none hidden sm:block" decorative />
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-extrabold uppercase tracking-[.08em] text-[#6B5E85]">This week · Week {currentWeek.id}</p>
                <h3 className="font-display font-semibold text-[19px] leading-tight mt-0.5">{currentWeek.title}</h3>
                {currentWeek.theme && <p className="text-[12.5px] font-semibold text-[#6B5E85] mt-0.5">{currentWeek.theme}</p>}
                <div className="flex flex-wrap gap-2 mt-3">
                  <a href={`/lesson/${currentWeek.id}/${me.ageGroup}`} className="inline-flex items-center justify-center whitespace-nowrap font-display font-semibold rounded-ld-sm bg-ld-primary text-white shadow-ld-btn hover:bg-ld-primary-dark px-3 py-1.5 text-[13px] focus:outline-none focus-visible:ring-2 focus-visible:ring-ld-primary/50 focus-visible:ring-offset-2">
                    Open lesson
                  </a>
                  <a href={`/lesson/${currentWeek.id}/${me.ageGroup}/workbook?print=true`} className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap font-display font-semibold rounded-ld-sm bg-white text-ld-primary border-2 border-ld-primary hover:bg-ld-primary-soft px-3 py-1 text-[13px] focus:outline-none focus-visible:ring-2 focus-visible:ring-ld-primary/50 focus-visible:ring-offset-2">
                    <IconPrint className="w-3.5 h-3.5" /> Print workbooks
                  </a>
                </div>
              </div>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}

/* ── STUDENTS ── */
function StudentsView({ me, students, weeks, weekId, onWeekChange, completed, onMarkComplete }: {
  me: any; students: any[]; weeks: any[]; weekId: number | null; onWeekChange: (id: number) => void;
  completed: Set<string>; onMarkComplete: (studentId: string) => Promise<number>;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState("");

  async function complete(studentId: string) {
    if (weekId == null) return;
    setBusy(studentId); setErr("");
    try { await onMarkComplete(studentId); }
    catch (e: any) { setErr(e.message); }
    finally { setBusy(null); }
  }

  const tone = ageColors[me?.ageGroup as keyof typeof ageColors];

  return (
    <div className="space-y-3.5">
      <PageHeader title="Students" subtitle={`${students.length} student${students.length === 1 ? "" : "s"} in ${me?.class?.name ?? "your class"}`} />
      {students.length === 0 ? (
        <EmptyState mascot={me?.ageGroup} title="No students in your class yet" text="Your admin will assign students to your class." />
      ) : (
        <>
          <Card>
            <WeekPicker weeks={weeks} weekId={weekId} onChange={onWeekChange} />
            <p className="text-xs text-[#6B5E85] font-semibold mt-2">Mark a student's lesson complete for the selected week.</p>
            {err && <Notice kind="err" className="mt-2">{err}</Notice>}
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {students.map(s => {
              const done = weekId != null && completed.has(completionKey(weekId, s.id));
              return (
                <Card key={s.id} padding={false} className="p-4">
                  <div className="flex items-start gap-3">
                    <span aria-hidden="true" className={`w-10 h-10 rounded-full grid place-items-center font-extrabold text-white flex-none ${tone?.solid ?? "bg-ld-primary"}`}>
                      {initialsOf(s.name)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap"><h4 className="font-display font-semibold text-base truncate">{s.name}</h4><AgeBadge value={s.age_group} /></div>
                      <p className="text-xs text-[#6B5E85] font-semibold truncate">{s.parent_name || "—"}</p>
                      <p className="text-xs text-[#6B5E85] font-semibold truncate">{s.parent_email || "—"}</p>
                    </div>
                  </div>
                  {me?.classId && weekId != null && (
                    <div className="mt-3 pt-3 border-t border-ld-text/[.07] flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#6B5E85]">Week {weekId}</span>
                      {done ? (
                        <Badge color="ok"><IconTick className="w-3 h-3" /> Completed</Badge>
                      ) : (
                        <Button size="sm" variant="secondary" loading={busy === s.id} disabled={busy != null} onClick={() => complete(s.id)}>Mark complete</Button>
                      )}
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

/* ── LESSONS ── */
function LessonsTab({ weeks, ageGroup, onOpen }: { weeks: any[]; ageGroup?: string; onOpen: (weekId: number) => void }) {
  if (!ageGroup) return (
    <div className="space-y-3.5">
      <PageHeader title="Lessons" />
      <EmptyState mascot="10-12" title="No age group set" text="Ask your admin to assign your age group." />
    </div>
  );
  return (
    <div className="space-y-3.5">
      <PageHeader title="Lessons" subtitle={<span className="inline-flex items-center gap-2">Lessons for <AgeBadge value={ageGroup} /></span>} />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {weeks.map((w: any) => (
          <button
            key={w.id}
            type="button"
            onClick={() => onOpen(w.id)}
            className={`text-left bg-ld-surface rounded-ld shadow-ld p-4 border-t-[6px] ${ageBorderTop[ageGroup] ?? "border-t-ld-primary"} transition hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-ld-primary/50`}
          >
            <div className="flex items-start justify-between gap-2">
              <AgeChip value={ageGroup}>Week {w.id}</AgeChip>
              <Mascot age={ageGroup} className="w-10" decorative />
            </div>
            <h4 className="font-display font-semibold text-lg leading-tight mt-1">{w.title}</h4>
            {w.theme && <p className="text-xs text-[#6B5E85] font-semibold mt-1">{w.theme}</p>}
            <p className="text-xs text-ld-primary font-extrabold mt-3">Open lesson →</p>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ── ATTENDANCE ── */
function AttendanceTab({ me, students, weeks, weekId, onWeekChange }: {
  me: any; students: any[]; weeks: any[]; weekId: number | null; onWeekChange: (id: number) => void;
}) {
  const [attended, setAttended] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (weekId == null) { setAttended(new Set()); return; }
    api.get(`/teacher/attendance/${weekId}`).then(r => setAttended(new Set(Array.isArray(r) ? r : []))).catch(() => setAttended(new Set()));
  }, [weekId]);

  function toggle(id: string) {
    setAttended(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
    setSaved(false);
  }

  async function save() {
    if (weekId == null) return;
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
    <div className="space-y-3.5">
      <PageHeader title="Attendance" />
      <EmptyState mascot={me?.ageGroup} title="No class assigned" text="Ask your admin to assign you to a class." />
    </div>
  );

  return (
    <div className="space-y-3.5">
      <PageHeader title="Attendance" subtitle={me?.class?.name} />
      <Card>
        <WeekPicker weeks={weeks} weekId={weekId} onChange={onWeekChange} />
      </Card>

      <Card>
        <CardTitle right={<span className="text-sm font-extrabold text-[#6B5E85]">{attended.size} / {students.length} present</span>}>Mark attendance</CardTitle>

        {students.length === 0 ? (
          <p className="text-sm text-[#6B5E85] font-semibold italic py-6 text-center">No students to mark.</p>
        ) : (
          <>
            <div className="mt-3"><AttendanceList students={students} attended={attended} onToggle={toggle} /></div>
            <div className="mt-4 flex items-center gap-3">
              <Button onClick={save} loading={saving} disabled={weekId == null} className="flex-1">Save attendance</Button>
              {saved && <span role="status" className="text-[#256B2A] font-extrabold text-sm">✓ Saved</span>}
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
    if (pwd.next.length < 8) return setErr("Password must be at least 8 characters");
    setLoading(true);
    try {
      await api.put("/teacher/password", { currentPassword: pwd.current, newPassword: pwd.next });
      setOk("Password updated."); setPwd({ current: "", next: "", confirm: "" });
    } catch (e: any) { setErr(e.message); }
    finally { setLoading(false); }
  }

  return (
    <div className="space-y-3.5">
      <PageHeader title="Settings" subtitle="Your profile and password." />
      <div className="grid gap-3.5 lg:grid-cols-2 items-start">
        <Card>
          <CardTitle>My profile</CardTitle>
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-sm mt-3 items-center">
            <dt className="font-bold text-[#6B5E85]">Name</dt><dd className="font-semibold">{me?.name}</dd>
            <dt className="font-bold text-[#6B5E85]">Email</dt><dd className="font-semibold break-all">{me?.email}</dd>
            <dt className="font-bold text-[#6B5E85]">Age group</dt><dd><AgeBadge value={me?.ageGroup} /></dd>
            <dt className="font-bold text-[#6B5E85]">Class</dt><dd className="font-semibold">{me?.class?.name ?? "None"}</dd>
          </dl>
        </Card>

        <Card>
          <CardTitle>Change password</CardTitle>
          <form onSubmit={submit} className="space-y-3 mt-3">
            <Input label="Current password" type="password" required autoComplete="current-password" value={pwd.current} onChange={e => setPwd(p => ({ ...p, current: e.target.value }))} />
            <Input label="New password" type="password" required autoComplete="new-password" value={pwd.next} onChange={e => setPwd(p => ({ ...p, next: e.target.value }))} />
            <Input label="Confirm new password" type="password" required autoComplete="new-password" value={pwd.confirm} onChange={e => setPwd(p => ({ ...p, confirm: e.target.value }))} />
            {err && <FormMessage kind="err">{err}</FormMessage>}
            {ok  && <FormMessage kind="ok">{ok}</FormMessage>}
            <Button type="submit" loading={loading}>Update password</Button>
          </form>
        </Card>
      </div>

      <Card className="flex items-center justify-between gap-3 flex-wrap">
        <p className="text-sm font-semibold text-[#6B5E85]">Signed in as {me?.email}</p>
        <Button variant="danger" onClick={onLogout}>Sign out</Button>
      </Card>
    </div>
  );
}
