"use client";
import { Card } from "@/components/ui/Card";
import { AgeBadge } from "@/components/ui/Badge";
import { AGE_GROUPS } from "@/lib/theme";

export function OverviewTab({ church, students, classes, teachers, onQuickAdd }: {
  church: any;
  students: any[];
  classes: any[];
  teachers: any[];
  onQuickAdd: (kind: "student" | "class" | "teacher") => void;
}) {
  const unassigned = students.filter(s => !s.class_id).length;
  const stats = [
    { label: "Students",  value: students.length, icon: "🧒", color: "bg-orange-100 text-orange-700" },
    { label: "Classes",   value: classes.length,  icon: "📚", color: "bg-green-100 text-green-700"  },
    { label: "Teachers",  value: teachers.length, icon: "👩‍🏫", color: "bg-blue-100 text-blue-700"    },
    { label: "Unassigned", value: unassigned,     icon: "⚡", color: "bg-pink-100 text-pink-700"   },
  ];

  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {/* Welcome */}
      <Card className="bg-gradient-to-br from-purple-700 via-purple-800 to-purple-900 border-0 text-white">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-purple-200 text-xs font-black uppercase tracking-widest mb-1">Welcome back</p>
            <h2 className="text-2xl md:text-3xl font-black">{church?.name ?? "Your Church"}</h2>
            <p className="text-purple-200 text-sm mt-1">Manage your Sunday School classes, students, and teachers.</p>
          </div>
          <div className="text-5xl md:text-6xl">✝️</div>
        </div>
      </Card>

      {/* Stats grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {stats.map(s => (
          <Card key={s.label} className="hover:shadow-md hover:-translate-y-0.5 transition">
            <div className={`${s.color} w-10 h-10 rounded-xl flex items-center justify-center text-xl mb-2`}>{s.icon}</div>
            <div className="text-3xl font-black text-gray-900">{s.value}</div>
            <div className="text-xs font-bold text-gray-500 uppercase tracking-wider mt-0.5">{s.label}</div>
          </Card>
        ))}
      </div>

      {/* Unassigned students nudge — teachers only see students in their class */}
      {unassigned > 0 && (
        <Card className="bg-orange-50 border-orange-200">
          <div className="flex items-start gap-3">
            <div className="text-2xl">⚡</div>
            <div className="flex-1">
              <p className="font-black text-orange-900">{unassigned} student{unassigned === 1 ? " isn't" : "s aren't"} in a class yet</p>
              <p className="text-sm text-orange-800 mt-0.5">
                Teachers only see students assigned to their class.{" "}
                {classes.length === 0
                  ? "Create a class first, then assign students from the Students tab."
                  : "Use “Auto-assign by age” or the class dropdown in the Students tab."}
              </p>
            </div>
            {classes.length === 0 && (
              <button onClick={() => onQuickAdd("class")} className="text-sm font-bold text-orange-800 border-2 border-orange-300 hover:bg-orange-100 px-3 py-1.5 rounded-xl transition whitespace-nowrap">
                Create class
              </button>
            )}
          </div>
        </Card>
      )}

      {/* Age group breakdown */}
      <Card>
        <h3 className="font-black text-gray-900 mb-3">Students by Age Group</h3>
        <div className="space-y-2">
          {AGE_GROUPS.map(g => {
            const count = students.filter(s => s.age_group === g.value).length;
            const pct   = students.length ? Math.round((count / students.length) * 100) : 0;
            return (
              <div key={g.value} className="flex items-center gap-3">
                <div className="w-20 flex-shrink-0"><AgeBadge value={g.value} /></div>
                <div className="flex-1 h-3 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      g.value === "0-4" ? "bg-orange-500" :
                      g.value === "5-9" ? "bg-green-600" :
                      g.value === "10-12" ? "bg-blue-600" : "bg-pink-600"
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="w-12 text-right text-sm font-bold text-gray-700">{count}</div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Quick actions */}
      <Card>
        <h3 className="font-black text-gray-900 mb-3">Quick Actions</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <button onClick={() => onQuickAdd("student")} className="text-left p-4 rounded-xl border-2 border-dashed border-orange-300 hover:border-orange-500 hover:bg-orange-50 transition active:scale-95">
            <div className="text-2xl mb-1">🧒</div>
            <div className="font-black text-gray-900">Add Student</div>
            <div className="text-xs text-gray-500">Enroll a child</div>
          </button>
          <button onClick={() => onQuickAdd("class")} className="text-left p-4 rounded-xl border-2 border-dashed border-green-300 hover:border-green-500 hover:bg-green-50 transition active:scale-95">
            <div className="text-2xl mb-1">📚</div>
            <div className="font-black text-gray-900">Create Class</div>
            <div className="text-xs text-gray-500">New age-group class</div>
          </button>
          <button onClick={() => onQuickAdd("teacher")} className="text-left p-4 rounded-xl border-2 border-dashed border-blue-300 hover:border-blue-500 hover:bg-blue-50 transition active:scale-95">
            <div className="text-2xl mb-1">👩‍🏫</div>
            <div className="font-black text-gray-900">Add Teacher</div>
            <div className="text-xs text-gray-500">Invite a teacher</div>
          </button>
        </div>
      </Card>
    </div>
  );
}
