"use client";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import { PageLayout, AppHeader } from "@/components/ui/PageLayout";
import { TabBar, Tab } from "@/components/ui/TabBar";
import { Button } from "@/components/ui/Button";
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

  const [openAddStudent, setOpenAddStudent] = useState(false);
  const [openAddClass,   setOpenAddClass]   = useState(false);
  const [openAddTeacher, setOpenAddTeacher] = useState(false);

  const [dataLoading, setDataLoading] = useState(true);

  async function refreshAll() {
    if (!me || me.role !== "admin") return;
    const [ch, st, cl, te] = await Promise.all([
      api.get("/admin/church").catch(() => null),
      api.get("/admin/students").catch(() => []),
      api.get("/admin/classes").catch(() => []),
      api.get("/admin/teachers").catch(() => []),
    ]);
    setChurch(ch); setStudents(st); setClasses(cl); setTeachers(te);
    setDataLoading(false);
  }

  useEffect(() => { if (me?.role === "admin") refreshAll(); }, [me?.role]);

  if (loading || !me) return <LoadingScreen />;

  // Teachers see their own scoped dashboard
  if (me.role === "teacher") return <TeacherDashboard onLogout={logout} />;

  const tabs: Tab<TabId>[] = [
    { id: "overview",   label: "Overview",   icon: "🏠" },
    { id: "students",   label: "Students",   icon: "🧒", badge: students.length || undefined },
    { id: "classes",    label: "Classes",    icon: "📚", badge: classes.length || undefined },
    { id: "teachers",   label: "Teachers",   icon: "👩‍🏫", badge: teachers.length || undefined },
    { id: "attendance", label: "Attendance", icon: "✅" },
    { id: "reports",    label: "Reports",    icon: "📊" },
    { id: "settings",   label: "Settings",   icon: "⚙️" },
  ];

  function handleQuickAdd(kind: "student" | "class" | "teacher") {
    if (kind === "student") { setTab("students"); setOpenAddStudent(true); }
    if (kind === "class")   { setTab("classes");  setOpenAddClass(true); }
    if (kind === "teacher") { setTab("teachers"); setOpenAddTeacher(true); }
  }

  return (
    <PageLayout
      header={
        <AppHeader
          subtitle={church?.name ?? "Dashboard"}
          right={<Button variant="ghost" size="sm" className="text-white hover:bg-white/10" onClick={logout}>Sign out</Button>}
        />
      }
    >
      <div className="mb-4"><TabBar tabs={tabs} active={tab} onChange={setTab} /></div>

      {dataLoading ? <SkeletonList /> : (
        <>
          {tab === "overview"   && <OverviewTab   church={church} students={students} classes={classes} teachers={teachers} onQuickAdd={handleQuickAdd} />}
          {tab === "students"   && <StudentsTab   students={students} classes={classes} onChange={refreshAll} openAdd={openAddStudent} setOpenAdd={setOpenAddStudent} />}
          {tab === "classes"    && <ClassesTab    classes={classes}   onChange={refreshAll} openAdd={openAddClass}   setOpenAdd={setOpenAddClass}   />}
          {tab === "teachers"   && <TeachersTab   teachers={teachers} classes={classes} onChange={refreshAll} openAdd={openAddTeacher} setOpenAdd={setOpenAddTeacher} />}
          {tab === "attendance" && <AttendanceTab classes={classes} />}
          {tab === "reports"    && <ReportsTab    classes={classes} />}
          {tab === "settings"  && <SettingsTab   church={church} me={me} onChurchUpdate={refreshAll} onLogout={logout} />}
        </>
      )}
    </PageLayout>
  );
}

function LoadingScreen() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="animate-spin w-12 h-12 border-4 border-purple-600 border-t-transparent rounded-full" />
    </div>
  );
}

function SkeletonList() {
  return (
    <div className="space-y-3">
      {[1, 2, 3].map(i => (
        <div key={i} className="bg-white rounded-2xl h-24 animate-pulse shadow-sm" />
      ))}
    </div>
  );
}
