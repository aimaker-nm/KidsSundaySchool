"use client";
import { useState } from "react";
import { Card, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge, AgeChip } from "@/components/ui/Badge";
import { StatCard } from "@/components/ui/Stat";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { Mascot } from "@/components/brand/Mascot";
import { IconKid, IconBook, IconTeam, IconBolt, IconPrint } from "@/components/icons";
import { AGE_GROUPS, ageColors } from "@/lib/theme";
import { useAutoAssign, ageGroupsMissingClass } from "./useAutoAssign";

/** Must match MAX_CLASSES in apps/api/src/routes/admin.ts */
const MAX_CLASSES = 4;

function greeting(): string {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

export function OverviewTab({ church, students, classes, teachers, weeks, onQuickAdd, onChange }: {
  church: any;
  students: any[];
  classes: any[];
  teachers: any[];
  weeks: any[];
  onQuickAdd: (kind: "student" | "class" | "teacher", ageGroup?: string) => void;
  onChange: () => void;
}) {
  const [toast, setToast] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  function showToast(kind: "ok" | "err", text: string) {
    setToast({ kind, text });
    if (kind === "ok") setTimeout(() => setToast(t => (t?.text === text ? null : t)), 5000);
  }

  const { autoAssign, autoAssigning, unassignedCount: unassigned, canAutoAssign, autoAssignTitle } =
    useAutoAssign({ students, classes, onChange, notify: showToast });
  const missing = ageGroupsMissingClass(students, classes);
  const atClassLimit = classes.length >= MAX_CLASSES;

  // "This week" = the latest published week (highest id), same rule as the child page.
  const week = weeks.length ? weeks.reduce((a, b) => (Number(b.id) > Number(a.id) ? b : a)) : null;
  // The lesson links use the first class's age group (or 5–9 when there are no classes yet).
  const primaryAge: string = classes[0]?.age_group ?? "5-9";
  const tone = ageColors[primaryAge as keyof typeof ageColors] ?? ageColors["5-9"];

  return (
    <div className="space-y-4">
      <PageHeader
        showTitleOnMobile
        title={`${greeting()}, ${church?.name ?? "your church"}`}
        subtitle="Manage your Sunday school classes, students and teachers."
        actions={
          <>
            {week && <Badge color="purple" className="hidden sm:inline-flex">Week {week.id} · {week.title}</Badge>}
            <Button size="sm" onClick={() => onQuickAdd("student")}>+ Add student</Button>
          </>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard icon={<IconKid />}  value={students.length} label="Students" tone="0-4"   onClick={() => onQuickAdd("student")} />
        <StatCard icon={<IconBook />} value={classes.length}  label="Classes"  tone="5-9"   suffix={`/ ${MAX_CLASSES}`} />
        <StatCard icon={<IconTeam />} value={teachers.length} label="Teachers" tone="10-12" />
        <StatCard icon={<IconBolt />} value={unassigned}      label="Unassigned" tone="accent" highlight={unassigned > 0} />
      </div>

      {toast && <Notice kind={toast.kind} onClose={() => setToast(null)}>{toast.text}</Notice>}

      {/* Unassigned nudge — teachers only see students in their class */}
      {unassigned > 0 && (
        <div className="bg-[#FFF3C4] border border-[#F1D45C] rounded-ld p-4 flex flex-wrap items-center gap-3">
          <span className="w-10 h-10 rounded-ld-sm bg-ld-accent text-ld-text grid place-items-center flex-none"><IconBolt className="w-[22px] h-[22px]" /></span>
          <div className="flex-1 min-w-[14rem]">
            <p className="font-display font-semibold text-base text-ld-text">{unassigned} student{unassigned === 1 ? " isn't" : "s aren't"} in a class yet</p>
            <p className="text-[13px] font-semibold text-[#5C3A00]">
              Teachers only see students assigned to their class.{" "}
              {classes.length === 0
                ? "Create a class first, then assign students from the Students tab."
                : missing.length > 0
                  ? `No class exists yet for ages ${missing.join(", ")}.`
                  : "Use Auto-assign by age or the class dropdown in the Students tab."}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {missing.map(g => (
              <Button key={g} size="sm" variant="soft" onClick={() => onQuickAdd("class", g)} disabled={atClassLimit} title={atClassLimit ? `Maximum of ${MAX_CLASSES} classes` : undefined}>
                Create a {g} class
              </Button>
            ))}
            <Button size="sm" variant="dark" onClick={autoAssign} loading={autoAssigning} disabled={!canAutoAssign} title={autoAssignTitle}>
              Auto-assign by age ({unassigned})
            </Button>
          </div>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Age group breakdown + quick actions */}
        <Card>
          <CardTitle right={<span className="text-xs font-bold text-[#6B5E85]">{students.length} total</span>}>Students by age group</CardTitle>
          <div className="mt-2">
            {AGE_GROUPS.map(g => {
              const count = students.filter(s => s.age_group === g.value).length;
              const pct   = students.length ? Math.round((count / students.length) * 100) : 0;
              return (
                <div key={g.value} className="flex items-center gap-2.5 mt-2 text-xs">
                  <AgeChip value={g.value} className="w-[88px] justify-center" />
                  <div className="flex-1 h-2 rounded-full bg-ld-primary-soft overflow-hidden" role="img" aria-label={`${g.label}: ${count} of ${students.length}`}>
                    <div className={`h-full rounded-full transition-all duration-500 ${ageColors[g.value].solid}`} style={{ width: `${pct}%` }} />
                  </div>
                  <span className="w-6 text-right font-extrabold">{count}</span>
                </div>
              );
            })}
          </div>
          <div className="flex flex-wrap gap-2 mt-4 pt-3 border-t border-ld-text/[.07]">
            <Button size="sm" variant="soft" onClick={() => onQuickAdd("student")}>+ Add student</Button>
            <Button size="sm" variant="soft" onClick={() => onQuickAdd("class")} disabled={atClassLimit} title={atClassLimit ? `Maximum of ${MAX_CLASSES} classes` : undefined}>+ Create class</Button>
            <Button size="sm" variant="soft" onClick={() => onQuickAdd("teacher")}>+ Add teacher</Button>
          </div>
        </Card>

        {/* This week */}
        <Card className={tone.soft}>
          {week ? (
            <>
              <div className="flex items-center gap-3.5">
                <Mascot age={primaryAge} className="w-16 flex-none" decorative />
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-extrabold uppercase tracking-[.08em] text-[#6B5E85]">This week · Week {week.id}</p>
                  <h3 className="font-display font-semibold text-[19px] leading-tight mt-0.5">{week.title}</h3>
                  {week.theme && <p className="text-[12.5px] font-semibold text-[#6B5E85] mt-0.5">{week.theme}</p>}
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5 mt-3">
                {AGE_GROUPS.map(g => {
                  const cls = classes.filter(c => c.age_group === g.value);
                  if (cls.length === 0) return <Badge key={g.value} color="warn">{g.value} · no class</Badge>;
                  return cls.map(c => (
                    <a key={c.id} href={`/lesson/${week.id}/${g.value}`} className="rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-ld-primary/50" title={`Open week ${week.id} for ${c.name}`}>
                      <AgeChip value={g.value}>{g.value} · {c.name}</AgeChip>
                    </a>
                  ));
                })}
              </div>
              <div className="flex flex-wrap gap-2 mt-3">
                <a href={`/lesson/${week.id}/${primaryAge}`} className="inline-flex items-center justify-center whitespace-nowrap font-display font-semibold rounded-ld-sm bg-ld-primary text-white shadow-ld-btn hover:bg-ld-primary-dark px-3 py-1.5 text-[13px] focus:outline-none focus-visible:ring-2 focus-visible:ring-ld-primary/50 focus-visible:ring-offset-2">
                  Open lesson ({primaryAge})
                </a>
                <a href={`/lesson/${week.id}/${primaryAge}/workbook?print=true`} className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap font-display font-semibold rounded-ld-sm bg-white text-ld-primary border-2 border-ld-primary hover:bg-ld-primary-soft px-3 py-1 text-[13px] focus:outline-none focus-visible:ring-2 focus-visible:ring-ld-primary/50 focus-visible:ring-offset-2">
                  <IconPrint className="w-3.5 h-3.5" /> Print workbooks
                </a>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-3.5">
              <Mascot age={primaryAge} className="w-16 flex-none" decorative />
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-[.08em] text-[#6B5E85]">This week</p>
                <h3 className="font-display font-semibold text-[19px] leading-tight mt-0.5">No lessons published yet</h3>
                <p className="text-[12.5px] font-semibold text-[#6B5E85] mt-0.5">Lessons will appear here as soon as a week is available.</p>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
