"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { ChildHome } from "@kss/types";
import { childApi } from "@/lib/api";

const AGE_THEMES: Record<string, {
  bg: string; hero: string; accentPill: string; verseBg: string; verseText: string; hoverBorder: string; emoji: string;
}> = {
  "0-4":   { bg: "from-orange-300 via-orange-400 to-orange-500", hero: "from-orange-500 to-orange-600", accentPill: "bg-orange-500", verseBg: "bg-orange-50 border-orange-500", verseText: "text-orange-700", hoverBorder: "hover:border-orange-300", emoji: "🌈" },
  "5-9":   { bg: "from-green-300 via-green-400 to-green-500",   hero: "from-green-500 to-green-600",   accentPill: "bg-green-500",  verseBg: "bg-green-50 border-green-500",   verseText: "text-green-700",  hoverBorder: "hover:border-green-300",  emoji: "🌱" },
  "10-12": { bg: "from-blue-300 via-blue-400 to-blue-500",      hero: "from-blue-500 to-blue-600",     accentPill: "bg-blue-500",   verseBg: "bg-blue-50 border-blue-500",     verseText: "text-blue-700",   hoverBorder: "hover:border-blue-300",   emoji: "🚀" },
  "13-19": { bg: "from-pink-300 via-pink-400 to-pink-500",      hero: "from-pink-500 to-pink-600",     accentPill: "bg-pink-500",   verseBg: "bg-pink-50 border-pink-500",     verseText: "text-pink-700",   hoverBorder: "hover:border-pink-300",   emoji: "✨" },
};

export default function ChildPage() {
  const router = useRouter();
  const [data, setData] = useState<ChildHome | null>(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("token");
    if (!t) { setLoading(false); return; }
    setToken(t);
    childApi.home(t)
      .then((res) => { setData(res.ok ? res.data : null); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  /** Every in-app link carries the magic token so the lesson pages can load without a teacher JWT. */
  const lessonHref = (weekId: number, ageGroup: string, sub: "" | "teaching" | "workbook" | "video") =>
    `/lesson/${weekId}/${encodeURIComponent(ageGroup)}${sub ? `/${sub}` : ""}?token=${encodeURIComponent(token ?? "")}`;

  if (loading) return (
    <main className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-100 via-pink-100 to-yellow-100">
      <div className="text-center">
        <div className="animate-bounce text-6xl mb-2">✝️</div>
        <p className="text-purple-700 font-black text-lg animate-pulse">Loading your class…</p>
      </div>
    </main>
  );

  if (!data) return (
    <main className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-100 via-pink-100 to-yellow-100 p-4">
      <div className="bg-white rounded-3xl shadow-xl p-8 max-w-md text-center">
        <div className="text-6xl mb-3">🔍</div>
        <h1 className="text-2xl font-black text-gray-900">Link not found</h1>
        <p className="text-gray-500 mt-2">Ask your teacher for a new link.</p>
      </div>
    </main>
  );

  const { student, completions, currentLesson, currentWeek } = data;
  const theme = AGE_THEMES[student.ageGroup] ?? AGE_THEMES["5-9"];

  return (
    <main className={`min-h-screen bg-gradient-to-br ${theme.bg} pb-12 relative overflow-hidden`}>
      {/* Floating decorations */}
      <span className="absolute top-8 left-6 text-4xl animate-pulse">⭐</span>
      <span className="absolute top-24 right-8 text-3xl animate-pulse" style={{ animationDelay: "0.5s" }}>✨</span>
      <span className="absolute top-1/3 left-4 text-2xl animate-pulse" style={{ animationDelay: "1s" }}>💫</span>
      <span className="absolute top-40 right-1/3 text-3xl animate-pulse" style={{ animationDelay: "1.5s" }}>{theme.emoji}</span>

      <div className="max-w-lg mx-auto px-4 pt-6 relative z-10 space-y-4">
        {/* Hero card — student name */}
        <div className={`bg-gradient-to-br ${theme.hero} text-white rounded-3xl p-6 shadow-2xl relative overflow-hidden animate-in fade-in slide-in-from-top duration-500`}>
          <div className="absolute -top-4 -right-4 text-8xl opacity-20">{theme.emoji}</div>
          <div className="relative">
            <p className="text-white/80 text-xs font-black uppercase tracking-widest">The Growing Disciples</p>
            <h1 className="text-4xl font-black mt-1 drop-shadow-lg">Hi, {student.name.split(" ")[0]}!</h1>
            <p className="text-white/90 text-sm mt-2 font-bold">
              Ages {student.ageGroup}{student.className ? ` · ${student.className}` : ""} · Week {currentWeek?.id ?? "—"}
            </p>
          </div>
        </div>

        {/* This week hero */}
        {currentWeek && currentLesson && (
          <div className="bg-white rounded-3xl shadow-xl p-6 animate-in fade-in slide-in-from-bottom duration-500" style={{ animationDelay: "100ms" }}>
            <div className="flex items-center gap-2 mb-2">
              <span className={`text-xs font-black text-white ${theme.accentPill} px-3 py-1 rounded-full`}>THIS WEEK</span>
              <span className="text-xs font-bold text-gray-500">Week {currentWeek.id}</span>
            </div>
            <h2 className="text-2xl font-black text-gray-900 leading-tight">{currentWeek.title}</h2>
            {currentWeek.bigTruth && (
              <div className={`mt-3 border-l-4 rounded-r-xl p-3 ${theme.verseBg}`}>
                <p className={`text-xs font-black uppercase tracking-wide mb-1 ${theme.verseText}`}>Big Truth</p>
                <p className="text-gray-800 font-bold">{currentWeek.bigTruth}</p>
              </div>
            )}
          </div>
        )}

        {/* Memory verse */}
        {currentLesson?.memoryVerse && (
          <div className="bg-white rounded-3xl shadow-xl p-6 animate-in fade-in slide-in-from-bottom duration-500" style={{ animationDelay: "200ms" }}>
            <div className="flex items-center gap-2 mb-3">
              <span className="text-2xl">📖</span>
              <h3 className="text-lg font-black text-gray-900">Memory Verse</h3>
            </div>
            <blockquote className="bg-gradient-to-br from-yellow-50 to-orange-50 border-2 border-yellow-200 rounded-2xl p-5 relative">
              <span className="absolute -top-2 -left-2 text-4xl">"</span>
              <p className="text-gray-900 font-bold text-lg italic leading-relaxed">{currentLesson.memoryVerse}</p>
              <p className="text-yellow-700 font-black text-sm mt-3">— {currentLesson.memoryVerseRef}</p>
            </blockquote>
          </div>
        )}

        {/* Big action buttons */}
        {currentWeek && (
          <div className="grid grid-cols-1 gap-3 animate-in fade-in slide-in-from-bottom duration-500" style={{ animationDelay: "300ms" }}>
            <button
              onClick={() => router.push(lessonHref(currentWeek.id, student.ageGroup, "teaching"))}
              className={`bg-white hover:shadow-2xl active:scale-95 transition rounded-3xl p-5 shadow-xl border-2 border-transparent ${theme.hoverBorder} text-left`}
            >
              <div className="flex items-center gap-4">
                <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-500 to-purple-700 flex items-center justify-center text-3xl shadow-lg`}>📚</div>
                <div className="flex-1">
                  <h4 className="text-lg font-black text-gray-900">Lesson</h4>
                  <p className="text-xs text-gray-500 font-semibold">Learn the story of the week</p>
                </div>
                <span className="text-2xl text-gray-300">→</span>
              </div>
            </button>

            {currentLesson?.youtubeUrl && (
              <button
                onClick={() => router.push(lessonHref(currentWeek.id, student.ageGroup, "video"))}
                className="bg-white hover:shadow-2xl active:scale-95 transition rounded-3xl p-5 shadow-xl border-2 border-transparent hover:border-red-300 text-left"
              >
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-red-500 to-red-700 flex items-center justify-center text-3xl shadow-lg">▶️</div>
                  <div className="flex-1">
                    <h4 className="text-lg font-black text-gray-900">Watch Video</h4>
                    <p className="text-xs text-gray-500 font-semibold">Story & song</p>
                  </div>
                  <span className="text-2xl text-gray-300">→</span>
                </div>
              </button>
            )}

            <button
              onClick={() => router.push(lessonHref(currentWeek.id, student.ageGroup, "workbook"))}
              className="bg-white hover:shadow-2xl active:scale-95 transition rounded-3xl p-5 shadow-xl border-2 border-transparent hover:border-green-300 text-left"
            >
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-green-500 to-green-700 flex items-center justify-center text-3xl shadow-lg">✏️</div>
                <div className="flex-1">
                  <h4 className="text-lg font-black text-gray-900">Workbook</h4>
                  <p className="text-xs text-gray-500 font-semibold">Fun activity + prayer</p>
                </div>
                <span className="text-2xl text-gray-300">→</span>
              </div>
            </button>
          </div>
        )}

        {/* Progress / stickers */}
        <div className="bg-white rounded-3xl shadow-xl p-6 animate-in fade-in slide-in-from-bottom duration-500" style={{ animationDelay: "400ms" }}>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <span className="text-2xl">🏆</span>
              <h3 className="text-lg font-black text-gray-900">My Progress</h3>
            </div>
            <span className="bg-yellow-100 text-yellow-800 text-xs font-black px-3 py-1 rounded-full">{completions.length} completed</span>
          </div>

          {completions.length === 0 ? (
            <div className="text-center py-6">
              <div className="text-4xl mb-2">🌟</div>
              <p className="text-sm text-gray-500 font-semibold">No lessons finished yet — start with this week!</p>
            </div>
          ) : (
            <div className="grid grid-cols-4 gap-2">
              {completions.map((c, i) => (
                <div
                  key={c.weekId}
                  className="aspect-square rounded-2xl bg-gradient-to-br from-yellow-300 to-orange-400 shadow flex flex-col items-center justify-center p-2 text-center animate-in zoom-in duration-300"
                  style={{ animationDelay: `${i * 50}ms` }}
                  title={c.weekTitle}
                >
                  <div className="text-2xl">⭐</div>
                  <div className="text-xs font-black text-white leading-tight">Week {c.weekId}</div>
                  <div className="text-[10px] font-semibold text-white/90 leading-tight line-clamp-2 mt-0.5">{c.weekTitle}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer verse */}
        <div className="text-center pt-4">
          <p className="text-white text-xs font-black italic drop-shadow">"Let the little children come to me…" — Matthew 19:14</p>
        </div>
      </div>
    </main>
  );
}
