"use client";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import { AppShell, NavItem } from "@/components/shell/AppShell";
import { LogoMark } from "@/components/brand/Logo";
import { IconHome, IconKid, IconBook, IconTeam, IconCheck, IconChart, IconGear } from "@/components/icons";
import { OverviewTab } from "./tabs/OverviewTab";
import { StudentsTab } from "./tabs/StudentsTab";
import { ClassesTab } from "./tabs/ClassesTab";
import { TeachersTab } from "./tabs/TeachersTab";
import { AttendanceTab } from "./tabs/AttendanceTab";
import { ReportsTab } from "./tabs/ReportsTab";
import { SettingsTab } from "./tabs/SettingsTab";
import { TeacherDashboard } from "./TeacherDashboard";

type TabId = "overview" | "students" | "classes" | "teachers" | "attendance" | "reports" | "settings";

export default function DashboardPage() {
  const { me, loading, logout } = useAuth(["admin", "teacher"]);
  const [tab, setTab] = useState<TabId>("overview");

  const [church,   setChurch]   = useState<any>(null);
  const [students, setStudents] = useState<any[]>([]);
  const [classes,  setClasses]  = useState<any[]>([]);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [weeks,    setWeeks]    = useState<any[]>([]);

  const [openAddStudent, setOpenAddStudent] = useState(false);
  const [openAddClass,   setOpenAddClass]   = useState(false);
  const [addClassAge,    setAddClassAge]    = useState<string | undefined>(undefined);
  const [openAddTeacher, setOpenAddTeacher] = useState(false);

  const [dataLoading, setDataLoading] = useState(true);

  async function refreshAll() {
    if (!me || me.role !== "admin") return;
    const [ch, st, cl, te, wk] = await Promise.all([
      api.get("/admin/church").catch(() => null),
      api.get("/admin/students").catch(() => []),
      api.get("/admin/classes").catch(() => []),
      api.get("/admin/teachers").catch(() => []),
      api.get("/admin/weeks").catch(() => []),
    ]);
    setChurch(ch); setStudents(st); setClasses(cl); setTeachers(te); setWeeks(Array.isArray(wk) ? wk : []);
    setDataLoading(false);
  }

  useEffect(() => { if (me?.role === "admin") refreshAll(); }, [me?.role]);

  if (loading || !me) return <LoadingScreen />;

  // Teachers see their own scoped dashboard
  if (me.role === "teacher") return <TeacherDashboard onLogout={logout} />;

  const nav: NavItem<TabId>[] = [
    { id: "overview",   label: "Overview",   icon: <IconHome /> },
    { id: "students",   label: "Students",   icon: <IconKid />,   badge: students.length || undefined },
    { id: "classes",    label: "Classes",    icon: <IconBook />,  badge: classes.length || undefined },
    { id: "teachers",   label: "Teachers",   icon: <IconTeam />,  badge: teachers.length || undefined },
    { id: "attendance", label: "Attendance", icon: <IconCheck /> },
    { id: "reports",    label: "Reports",    icon: <IconChart /> },
    { id: "settings",   label: "Settings",   icon: <IconGear /> },
  ];

  function handleQuickAdd(kind: "student" | "class" | "teacher", ageGroup?: string) {
    if (kind === "student") { setTab("students"); setOpenAddStudent(true); }
    if (kind === "class")   { setTab("classes");  setAddClassAge(ageGroup); setOpenAddClass(true); }
    if (kind === "teacher") { setTab("teachers"); setOpenAddTeacher(true); }
  }

  const mobileSubtitle =
    tab === "students" ? `${church?.name ?? "Dashboard"} · ${students.length} student${students.length === 1 ? "" : "s"}` :
    tab === "classes"  ? `${church?.name ?? "Dashboard"} · ${classes.length} class${classes.length === 1 ? "" : "es"}` :
    tab === "teachers" ? `${church?.name ?? "Dashboard"} · ${teachers.length} teacher${teachers.length === 1 ? "" : "s"}` :
    undefined;

  return (
    <AppShell
      nav={nav}
      active={tab}
      onNavigate={setTab}
      church={church?.name ?? null}
      role="Admin"
      userName={church?.admin_name ?? null}
      userEmail={me.email}
      onSignOut={logout}
      mobileSubtitle={mobileSubtitle}
    >
      {dataLoading ? <SkeletonList /> : (
        <>
          {tab === "overview"   && <OverviewTab   church={church} students={students} classes={classes} teachers={teachers} weeks={weeks} onQuickAdd={handleQuickAdd} onChange={refreshAll} />}
          {tab === "students"   && <StudentsTab   students={students} classes={classes} onChange={refreshAll} openAdd={openAddStudent} setOpenAdd={setOpenAddStudent} />}
          {tab === "classes"    && <ClassesTab    classes={classes}   onChange={refreshAll} openAdd={openAddClass}   setOpenAdd={(v) => { setOpenAddClass(v); if (!v) setAddClassAge(undefined); }} initialAgeGroup={addClassAge} />}
          {tab === "teachers"   && <TeachersTab   teachers={teachers} classes={classes} onChange={refreshAll} openAdd={openAddTeacher} setOpenAdd={setOpenAddTeacher} />}
          {tab === "attendance" && <AttendanceTab classes={classes} />}
          {tab === "reports"    && <ReportsTab    classes={classes} />}
          {tab === "settings"   && <SettingsTab   church={church} me={me} onChurchUpdate={refreshAll} onLogout={logout} />}
        </>
      )}
    </AppShell>
  );
}

function LoadingScreen() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-ld-bg" role="status" aria-label="Loading">
      <LogoMark className="w-14 h-14" />
      <div className="animate-spin w-8 h-8 border-4 border-ld-primary border-t-transparent rounded-full" />
    </div>
  );
}

function SkeletonList() {
  return (
    <div className="space-y-3" aria-hidden="true">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[1, 2, 3, 4].map(i => <div key={i} className="bg-white rounded-ld h-24 animate-pulse shadow-ld" />)}
      </div>
      {[1, 2].map(i => <div key={i} className="bg-white rounded-ld h-40 animate-pulse shadow-ld" />)}
    </div>
  );
}
