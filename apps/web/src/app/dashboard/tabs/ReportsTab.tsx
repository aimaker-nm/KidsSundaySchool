"use client";
import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Input";
import { AgeBadge } from "@/components/ui/Badge";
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
  if (p == null) return "text-gray-400";
  if (p >= 75) return "text-green-700";
  if (p >= 50) return "text-orange-600";
  return "text-red-600";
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

  // Overall attendance across the range (sum of present / sum of roster × weeks).
  const overall = useMemo(() => {
    if (!attendance) return { present: 0, total: 0 };
    let present = 0, total = 0;
    for (const cl of attendance.classes) for (const w of cl.weeks) { present += w.present; total += w.total; }
    return { present, total };
  }, [attendance]);

  function downloadClassCsv() {
    if (!attendance) return;
    const header = ["Class", "Age group", "Students", ...rangeWeeks.map(w => `Week ${w.id} present`), ...rangeWeeks.map(w => `Week ${w.id} %`), "Average %"];
    const rows = attendance.classes.map(cl => {
      const sumP = cl.weeks.reduce((s, w) => s + w.present, 0);
      const sumT = cl.weeks.reduce((s, w) => s + w.total, 0);
      return [
        cl.className, cl.ageGroup, cl.studentCount,
        ...cl.weeks.map(w => w.present),
        ...cl.weeks.map(w => pct(w.present, w.total) ?? ""),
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
      s.presentCount, s.totalWeeks, pct(s.presentCount, s.totalWeeks) ?? "",
      s.completedWeeks, (byId.get(s.studentId) ?? []).join(" "),
    ]);
    downloadCsv(`attendance-by-student-${rangeLabel.replace(/\s+/g, "-").toLowerCase()}.csv`, [header, ...rows]);
  }

  if (classes.length === 0) {
    return (
      <Card className="text-center py-12 animate-in fade-in duration-300">
        <div className="text-5xl mb-3">📊</div>
        <p className="font-black text-gray-900">Nothing to report yet</p>
        <p className="text-sm text-gray-500 mt-1">Create a class and take attendance — reports will show up here.</p>
      </Card>
    );
  }

  return (
    <div className="space-y-4 animate-in fade-in duration-300">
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
          <div className="text-sm font-bold text-gray-600 md:pb-2.5">
            {attendance ? (
              <>Overall attendance: <span className={`font-black ${pctClass(overall.present, overall.total)}`}>{pctLabel(overall.present, overall.total)}</span></>
            ) : null}
          </div>
        </div>
        {err && <p className="text-red-600 text-sm font-semibold mt-3">{err}</p>}
      </Card>

      {loading ? (
        <div className="space-y-3">
          {[1, 2].map(i => <div key={i} className="bg-white rounded-2xl h-32 animate-pulse shadow-sm" />)}
        </div>
      ) : attendance && (
        <>
          {/* Per-class attendance by week */}
          <Card padding={false}>
            <div className="flex items-center justify-between gap-3 p-5 md:p-6 pb-3 md:pb-3">
              <div>
                <h3 className="font-black text-gray-900">Attendance by class</h3>
                <p className="text-xs text-gray-500 mt-0.5">Present / current roster for each week · {rangeLabel}</p>
              </div>
              <Button variant="secondary" size="sm" onClick={downloadClassCsv}>⬇ Download CSV</Button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs font-black text-gray-500 uppercase tracking-wider border-t border-b border-gray-100 bg-gray-50">
                    <th className="px-5 md:px-6 py-2.5">Class</th>
                    {rangeWeeks.map(w => <th key={w.id} className="px-3 py-2.5 text-center whitespace-nowrap" title={w.title}>Wk {w.id}</th>)}
                    <th className="px-5 md:px-6 py-2.5 text-center">Average</th>
                  </tr>
                </thead>
                <tbody>
                  {attendance.classes.map(cl => {
                    const sumP = cl.weeks.reduce((s, w) => s + w.present, 0);
                    const sumT = cl.weeks.reduce((s, w) => s + w.total, 0);
                    return (
                      <tr key={cl.classId} className="border-b border-gray-100 last:border-0">
                        <td className="px-5 md:px-6 py-3">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-gray-900">{cl.className}</span>
                            <AgeBadge value={cl.ageGroup} />
                          </div>
                          <div className="text-xs text-gray-400 mt-0.5">{cl.studentCount} student{cl.studentCount === 1 ? "" : "s"}</div>
                        </td>
                        {cl.weeks.map(w => (
                          <td key={w.weekId} className="px-3 py-3 text-center whitespace-nowrap">
                            <div className={`font-black ${pctClass(w.present, w.total)}`}>{pctLabel(w.present, w.total)}</div>
                            <div className="text-xs text-gray-400">{w.present}/{w.total}</div>
                          </td>
                        ))}
                        <td className="px-5 md:px-6 py-3 text-center">
                          <div className={`font-black ${pctClass(sumP, sumT)}`}>{pctLabel(sumP, sumT)}</div>
                          <div className="text-xs text-gray-400">{sumP}/{sumT}</div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Per-class lessons completed by week */}
          {completions && (
            <Card padding={false}>
              <div className="p-5 md:p-6 pb-3 md:pb-3">
                <h3 className="font-black text-gray-900">Lessons completed by class</h3>
                <p className="text-xs text-gray-500 mt-0.5">Students marked complete by their teacher / current roster · {rangeLabel}</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs font-black text-gray-500 uppercase tracking-wider border-t border-b border-gray-100 bg-gray-50">
                      <th className="px-5 md:px-6 py-2.5">Class</th>
                      {completions.weeks.map(w => <th key={w.id} className="px-3 py-2.5 text-center whitespace-nowrap" title={w.title}>Wk {w.id}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {completions.classes.map(cl => (
                      <tr key={cl.classId} className="border-b border-gray-100 last:border-0">
                        <td className="px-5 md:px-6 py-3 font-bold text-gray-900">{cl.className}</td>
                        {cl.weeks.map(w => (
                          <td key={w.weekId} className="px-3 py-3 text-center whitespace-nowrap">
                            <div className={`font-black ${pctClass(w.completed, w.total)}`}>{pctLabel(w.completed, w.total)}</div>
                            <div className="text-xs text-gray-400">{w.completed}/{w.total}</div>
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {/* Per-student table */}
          <Card padding={false}>
            <div className="flex items-center justify-between gap-3 p-5 md:p-6 pb-3 md:pb-3">
              <div>
                <h3 className="font-black text-gray-900">Students</h3>
                <p className="text-xs text-gray-500 mt-0.5">{attendance.students.length} student{attendance.students.length === 1 ? "" : "s"} · {rangeLabel}</p>
              </div>
              <Button variant="secondary" size="sm" onClick={downloadStudentCsv}>⬇ Download CSV</Button>
            </div>
            {attendance.students.length === 0 ? (
              <p className="text-sm text-gray-500 italic px-5 md:px-6 pb-6">No students yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs font-black text-gray-500 uppercase tracking-wider border-t border-b border-gray-100 bg-gray-50">
                      <th className="px-5 md:px-6 py-2.5">Student</th>
                      <th className="px-3 py-2.5">Class</th>
                      <th className="px-3 py-2.5 text-center whitespace-nowrap">Present</th>
                      <th className="px-3 py-2.5 text-center whitespace-nowrap">Attendance</th>
                      <th className="px-5 md:px-6 py-2.5 text-center whitespace-nowrap">Lessons completed</th>
                    </tr>
                  </thead>
                  <tbody>
                    {attendance.students.map(s => (
                      <tr key={s.studentId} className="border-b border-gray-100 last:border-0">
                        <td className="px-5 md:px-6 py-3">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-gray-900">{s.name}</span>
                            <AgeBadge value={s.ageGroup} />
                          </div>
                        </td>
                        <td className="px-3 py-3 whitespace-nowrap">
                          {s.className ? <span className="text-green-700 font-bold">{s.className}</span> : <span className="text-orange-600 font-bold">Not in a class</span>}
                        </td>
                        <td className="px-3 py-3 text-center whitespace-nowrap text-gray-700 font-semibold">{s.presentCount} / {s.totalWeeks}</td>
                        <td className={`px-3 py-3 text-center whitespace-nowrap font-black ${pctClass(s.presentCount, s.totalWeeks)}`}>{pctLabel(s.presentCount, s.totalWeeks)}</td>
                        <td className="px-5 md:px-6 py-3 text-center whitespace-nowrap text-gray-700 font-semibold">{s.completedWeeks} / {s.totalWeeks}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
