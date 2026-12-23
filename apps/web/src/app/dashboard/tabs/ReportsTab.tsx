"use client";
import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Input";
import { AgeBadge, Badge } from "@/components/ui/Badge";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { Table, Th, Td, TableScroll } from "@/components/ui/Table";
import { IconDownload } from "@/components/icons";
import { api, reportsApi, AttendanceReport, CompletionsReport } from "@/lib/api";

type Class = { id: string; name: string; age_group: string };
type Week = { id: number; title: string };

/* ── CSV (client-side, no library) ── */
function csvCell(v: unknown): string {
  const s = v == null ? "" : String(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
function downloadCsv(filename: string, rows: unknown[][]) {
  const text = "﻿" + rows.map(r => r.map(csvCell).join(",")).join("\r\n");
  const blob = new Blob([text], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const pct = (n: number, d: number) => (d > 0 ? Math.round((n / d) * 100) : null);
const pctLabel = (n: number, d: number) => { const p = pct(n, d); return p == null ? "—" : `${p}%`; };
function pctClass(n: number, d: number): string {
  const p = pct(n, d);
  if (p == null) return "text-[#9C92B0]";
  if (p >= 75) return "text-[#256B2A]";
  if (p >= 50) return "text-[#B4480A]";
  return "text-red-600";
}

type AttendanceWeek = AttendanceReport["classes"][number]["weeks"][number];
/** A week with no attendance taken is "Not recorded": shown as "—" and left out of averages. */
const isRecorded = (w: AttendanceWeek) => w.recorded !== false;
function recordedSums(weeks: AttendanceWeek[]) {
  let present = 0, total = 0;
  for (const w of weeks) if (isRecorded(w)) { present += w.present; total += w.total; }
  return { present, total };
}

function SectionHead({ title, text, right }: { title: string; text?: string; right?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 p-4 md:p-5 pb-3 md:pb-3">
      <div>
        <h3 className="font-display font-semibold text-[17px] leading-tight">{title}</h3>
        {text && <p className="text-xs text-[#6B5E85] font-semibold mt-0.5">{text}</p>}
      </div>
      {right}
    </div>
  );
}

export function ReportsTab({ classes }: { classes: Class[] }) {
  const [weeks, setWeeks] = useState<Week[]>([]);
  const [from, setFrom] = useState<number | null>(null);
  const [to, setTo]     = useState<number | null>(null);

  const [attendance, setAttendance]   = useState<AttendanceReport | null>(null);
  const [completions, setCompletions] = useState<CompletionsReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  // Week list drives the range pickers; default to the full range.
  useEffect(() => {
    api.get("/admin/weeks")
      .then((r: any) => {
        const list: Week[] = (Array.isArray(r) ? r : []).map((w: any) => ({ id: Number(w.id), title: w.title }));
        setWeeks(list);
        if (list.length) {
          setFrom(Math.min(...list.map(w => w.id)));
          setTo(Math.max(...list.map(w => w.id)));
        } else { setLoading(false); }
      })
      .catch(() => { setWeeks([]); setLoading(false); });
  }, []);

  useEffect(() => {
    if (from == null || to == null) return;
    let cancelled = false;
    setLoading(true); setErr("");
    Promise.all([reportsApi.attendance(from, to), reportsApi.completions(from, to)])
      .then(([a, c]) => { if (!cancelled) { setAttendance(a); setCompletions(c); } })
      .catch(e => { if (!cancelled) { setErr(e?.message ?? "Could not load report"); setAttendance(null); setCompletions(null); } })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [from, to]);

  function changeFrom(v: number) { setFrom(v); if (to != null && v > to) setTo(v); }
  function changeTo(v: number)   { setTo(v);   if (from != null && v < from) setFrom(v); }

  const rangeWeeks = attendance?.weeks ?? [];
  const rangeLabel = from != null && to != null ? (from === to ? `Week ${from}` : `Weeks ${from}–${to}`) : "";

  // Overall attendance across the range (sum of present / sum of roster × recorded weeks).
  const overall = useMemo(() => {
    if (!attendance) return { present: 0, total: 0 };
    let present = 0, total = 0;
    for (const cl of attendance.classes) { const t = recordedSums(cl.weeks); present += t.present; total += t.total; }
    return { present, total };
  }, [attendance]);

  function downloadClassCsv() {
    if (!attendance) return;
    const header = ["Class", "Age group", "Students", ...rangeWeeks.map(w => `Week ${w.id} present`), ...rangeWeeks.map(w => `Week ${w.id} %`), "Average %"];
    const rows = attendance.classes.map(cl => {
      const { present: sumP, total: sumT } = recordedSums(cl.weeks);
      return [
        cl.className, cl.ageGroup, cl.studentCount,
        ...cl.weeks.map(w => (isRecorded(w) ? w.present : "Not recorded")),
        ...cl.weeks.map(w => (isRecorded(w) ? pct(w.present, w.total) ?? "" : "")),
        pct(sumP, sumT) ?? "",
      ];
    });
    downloadCsv(`attendance-by-class-${rangeLabel.replace(/\s+/g, "-").toLowerCase()}.csv`, [header, ...rows]);
  }

  function downloadStudentCsv() {
    if (!attendance) return;
    const byId = new Map((completions?.students ?? []).map(s => [s.studentId, s.completedWeekIds]));
    const header = ["Student", "Class", "Age group", "Weeks present", "Weeks in range", "Attendance %", "Lessons completed", "Completed week ids"];
    const rows = attendance.students.map(s => [
      s.name, s.className ?? "", s.ageGroup,
      s.presentCount, s.recordedWeeks ?? s.totalWeeks, pct(s.presentCount, s.recordedWeeks ?? s.totalWeeks) ?? "",
      s.completedWeeks, (byId.get(s.studentId) ?? []).join(" "),
    ]);
    downloadCsv(`attendance-by-student-${rangeLabel.replace(/\s+/g, "-").toLowerCase()}.csv`, [header, ...rows]);
  }

  if (classes.length === 0) {
    return (
      <div className="space-y-3.5">
        <PageHeader title="Reports" />
        <EmptyState mascot="10-12" title="Nothing to report yet" text="Create a class and take attendance — reports will show up here." />
      </div>
    );
  }

  const csvButton = (onClick: () => void) => (
    <Button variant="secondary" size="sm" onClick={onClick}><IconDownload className="w-3.5 h-3.5" /> Download CSV</Button>
  );

  return (
    <div className="space-y-3.5">
      <PageHeader title="Reports" subtitle="Attendance and lesson completion per class and per student." />

      {/* Range picker */}
      <Card>
        <div className="flex flex-col md:flex-row md:items-end gap-3">
          <div className="grid grid-cols-2 gap-3 flex-1">
            <Select label="From week" value={from ?? ""} onChange={e => changeFrom(Number(e.target.value))} disabled={weeks.length === 0}>
              {weeks.map(w => <option key={w.id} value={w.id}>Week {w.id} — {w.title}</option>)}
            </Select>
            <Select label="To week" value={to ?? ""} onChange={e => changeTo(Number(e.target.value))} disabled={weeks.length === 0}>
              {weeks.map(w => <option key={w.id} value={w.id}>Week {w.id} — {w.title}</option>)}
            </Select>
          </div>
          <div className="text-sm font-bold text-[#6B5E85] md:pb-2.5">
            {attendance ? (
              <>Overall attendance: <span className={`font-extrabold ${pctClass(overall.present, overall.total)}`}>{pctLabel(overall.present, overall.total)}</span></>
            ) : null}
          </div>
        </div>
        {err && <Notice kind="err" className="mt-3">{err}</Notice>}
      </Card>

      {loading ? (
        <div className="space-y-3" aria-hidden="true">
          {[1, 2].map(i => <div key={i} className="bg-white rounded-ld h-32 animate-pulse shadow-ld" />)}
        </div>
      ) : attendance && (
        <>
          {/* Per-class attendance by week */}
          <Card padding={false}>
            <SectionHead title="Attendance by class" text={`Present / current roster for each week · ${rangeLabel}. Weeks without attendance are not recorded and left out of the average.`} right={csvButton(downloadClassCsv)} />
            <TableScroll>
              <Table>
                <thead>
                  <tr>
                    <Th className="pl-4 md:pl-5">Class</Th>
                    {rangeWeeks.map(w => <Th key={w.id} className="text-center" title={w.title}>Wk {w.id}</Th>)}
                    <Th className="text-center pr-4 md:pr-5">Average</Th>
                  </tr>
                </thead>
                <tbody>
                  {attendance.classes.map(cl => {
                    const { present: sumP, total: sumT } = recordedSums(cl.weeks);
                    return (
                      <tr key={cl.classId}>
                        <Td className="pl-4 md:pl-5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-extrabold text-ld-text">{cl.className}</span>
                            <AgeBadge value={cl.ageGroup} />
                          </div>
                          <div className="text-xs text-[#6B5E85] font-semibold mt-0.5">{cl.studentCount} student{cl.studentCount === 1 ? "" : "s"}</div>
                        </Td>
                        {cl.weeks.map(w => isRecorded(w) ? (
                          <Td key={w.weekId} className="text-center whitespace-nowrap">
                            <div className={`font-extrabold ${pctClass(w.present, w.total)}`}>{pctLabel(w.present, w.total)}</div>
                            <div className="text-xs text-[#9C92B0] font-semibold">{w.present}/{w.total}</div>
                          </Td>
                        ) : (
                          <Td key={w.weekId} className="text-center whitespace-nowrap bg-ld-bg/60" title="No attendance was taken this week">
                            <div className="font-extrabold text-[#9C92B0]" aria-hidden="true">—</div>
                            <div className="text-xs text-[#6B5E85] font-semibold">Not recorded</div>
                          </Td>
                        ))}
                        <Td className="text-center pr-4 md:pr-5">
                          <div className={`font-extrabold ${pctClass(sumP, sumT)}`}>{pctLabel(sumP, sumT)}</div>
                          <div className="text-xs text-[#9C92B0] font-semibold">{sumP}/{sumT}</div>
                        </Td>
                      </tr>
                    );
                  })}
                </tbody>
              </Table>
            </TableScroll>
          </Card>

          {/* Per-class lessons completed by week */}
          {completions && (
            <Card padding={false}>
              <SectionHead title="Lessons completed by class" text={`Students marked complete by their teacher / current roster · ${rangeLabel}`} />
              <TableScroll>
                <Table>
                  <thead>
                    <tr>
                      <Th className="pl-4 md:pl-5">Class</Th>
                      {completions.weeks.map(w => <Th key={w.id} className="text-center" title={w.title}>Wk {w.id}</Th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {completions.classes.map(cl => (
                      <tr key={cl.classId}>
                        <Td className="pl-4 md:pl-5 font-extrabold text-ld-text">{cl.className}</Td>
                        {cl.weeks.map(w => (
                          <Td key={w.weekId} className="text-center whitespace-nowrap">
                            <div className={`font-extrabold ${pctClass(w.completed, w.total)}`}>{pctLabel(w.completed, w.total)}</div>
                            <div className="text-xs text-[#9C92B0] font-semibold">{w.completed}/{w.total}</div>
                          </Td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </TableScroll>
            </Card>
          )}

          {/* Per-student table */}
          <Card padding={false}>
            <SectionHead title="Students" text={`${attendance.students.length} student${attendance.students.length === 1 ? "" : "s"} · ${rangeLabel}`} right={csvButton(downloadStudentCsv)} />
            {attendance.students.length === 0 ? (
              <p className="text-sm text-[#6B5E85] font-semibold italic px-4 md:px-5 pb-5">No students yet.</p>
            ) : (
              <TableScroll>
                <Table>
                  <thead>
                    <tr>
                      <Th className="pl-4 md:pl-5">Student</Th>
                      <Th>Class</Th>
                      <Th className="text-center">Present</Th>
                      <Th className="text-center">Attendance</Th>
                      <Th className="text-center pr-4 md:pr-5">Lessons completed</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {attendance.students.map(s => (
                      <tr key={s.studentId}>
                        <Td className="pl-4 md:pl-5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-extrabold text-ld-text">{s.name}</span>
                            <AgeBadge value={s.ageGroup} />
                          </div>
                        </Td>
                        <Td className="whitespace-nowrap">
                          {s.className ? <span className="text-[#256B2A] font-extrabold">{s.className}</span> : <Badge color="warn">Not in a class</Badge>}
                        </Td>
                        <Td className="text-center whitespace-nowrap font-semibold">{s.presentCount} / {s.recordedWeeks ?? s.totalWeeks}</Td>
                        <Td className={`text-center whitespace-nowrap font-extrabold ${pctClass(s.presentCount, s.recordedWeeks ?? s.totalWeeks)}`}>{pctLabel(s.presentCount, s.recordedWeeks ?? s.totalWeeks)}</Td>
                        <Td className="text-center whitespace-nowrap font-semibold pr-4 md:pr-5">{s.completedWeeks} / {s.totalWeeks}</Td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </TableScroll>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
