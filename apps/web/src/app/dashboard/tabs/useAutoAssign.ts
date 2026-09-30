"use client";
import { useState } from "react";
import { api } from "@/lib/api";
import { AGE_GROUPS } from "@/lib/theme";

export type StudentLite = { id: string; class_id?: string | null; age_group: string };
export type ClassLite = { id: string; age_group: string };

export type Notify = (kind: "ok" | "err", text: string) => void;

/** Age groups that have unassigned students but no class to put them in. */
export function ageGroupsMissingClass(students: StudentLite[], classes: ClassLite[]): string[] {
  return AGE_GROUPS
    .map(g => g.value)
    .filter(g => students.some(s => !s.class_id && s.age_group === g) && !classes.some(c => c.age_group === g));
}

/**
 * POST /admin/students/auto-assign, shared by the Overview nudge and the Students tab.
 * Reports the outcome through `notify` and refreshes through `onChange`.
 */
export function useAutoAssign({ students, classes, onChange, notify }: {
  students: StudentLite[]; classes: ClassLite[]; onChange: () => void; notify: Notify;
}) {
  const [autoAssigning, setAutoAssigning] = useState(false);
  const unassignedCount = students.filter(s => !s.class_id).length;
  const canAutoAssign = classes.length > 0 && unassignedCount > 0;
  const autoAssignTitle =
    classes.length === 0 ? "Create a class first" :
    unassignedCount === 0 ? "Everyone is already in a class" :
    `Assign ${unassignedCount} unassigned student${unassignedCount === 1 ? "" : "s"} to the class for their age group`;

  async function autoAssign() {
    setAutoAssigning(true);
    try {
      const before = students.filter(s => !s.class_id).map(s => s.id);
      const res = await api.post<{ success: boolean; assigned?: number; unassigned?: number }>("/admin/students/auto-assign");
      let assigned: number;
      let left: number;
      if (typeof res?.assigned === "number") {
        assigned = res.assigned;
        left = typeof res.unassigned === "number" ? res.unassigned : Math.max(0, before.length - assigned);
      } else {
        // Older API without counts: work out what changed by re-reading the list.
        assigned = 0;
        try {
          const after: StudentLite[] = await api.get("/admin/students");
          assigned = after.filter(s => before.includes(s.id) && !!s.class_id).length;
        } catch {}
        left = before.length - assigned;
      }
      notify("ok",
        assigned === 0
          ? "No students were assigned — make sure a class exists for each age group."
          : `Assigned ${assigned} student${assigned === 1 ? "" : "s"} by age group.${left > 0 ? ` ${left} still unassigned (no class for their age group).` : ""}`,
      );
      onChange();
    } catch (e: any) { notify("err", e.message); }
    finally { setAutoAssigning(false); }
  }

  return { autoAssign, autoAssigning, unassignedCount, canAutoAssign, autoAssignTitle };
}
