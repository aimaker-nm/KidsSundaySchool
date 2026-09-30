"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

/* ── Age-group color themes ── */
const THEMES = {
  "0-4":   { grad: "from-orange-500 to-amber-400",   bg: "bg-orange-500",  light: "bg-orange-50",   text: "text-orange-600",  border: "border-orange-400", bullet: "bg-orange-500",  badge: "bg-orange-500",  ring: "ring-orange-200",  chorus: "text-orange-500",  emoji: "🌟", name: "Nursery"    },
  "5-9":   { grad: "from-green-600 to-emerald-400",  bg: "bg-green-600",   light: "bg-green-50",    text: "text-green-700",   border: "border-green-500",  bullet: "bg-green-500",   badge: "bg-green-600",   ring: "ring-green-200",   chorus: "text-green-600",   emoji: "⭐", name: "Junior"     },
  "10-12": { grad: "from-blue-600 to-indigo-500",    bg: "bg-blue-600",    light: "bg-blue-50",     text: "text-blue-700",    border: "border-blue-500",   bullet: "bg-blue-500",    badge: "bg-blue-600",    ring: "ring-blue-200",    chorus: "text-blue-600",    emoji: "💫", name: "Pre-Teen"   },
  "13-19": { grad: "from-purple-700 to-pink-600",    bg: "bg-purple-700",  light: "bg-purple-50",   text: "text-purple-700",  border: "border-purple-500", bullet: "bg-purple-500",  badge: "bg-purple-700",  ring: "ring-purple-200",  chorus: "text-purple-600",  emoji: "✨", name: "Youth"      },
} as const;

type AgeKey = keyof typeof THEMES;

function DrawBox({ label, minH = 120, accent }: { label?: string; minH?: number; accent?: string }) {
  return (
    <div className={`border-2 border-dashed ${accent ?? "border-gray-300"} rounded-2xl bg-white flex flex-col items-center justify-center w-full`}
      style={{ minHeight: minH }}>
      {label && <p className="text-xs text-gray-400 font-semibold text-center px-4 mt-3">{label}</p>}
      <span className="text-4xl my-3">✏️</span>
    </div>
  );
}

function Lines({ n = 4, color = "border-gray-200" }: { n?: number; color?: string }) {
  return (
    <div className="space-y-2.5 mt-3">
      {Array.from({ length: n }).map((_, i) => (
        <div key={i} className={`h-9 border-b-2 border-dashed ${color}`} />
      ))}
    </div>
  );
}

function SectionDivider({ label, icon, grad, action }: {
  label: string; icon: string; grad: string; action?: React.ReactNode;
}) {
  return (
    <div className={`bg-gradient-to-r ${grad} px-4 md:px-8 py-3 flex items-center gap-3`}>
      <div className="w-8 h-8 bg-white bg-opacity-25 rounded-xl flex items-center justify-center flex-shrink-0">
        <span className="text-base">{icon}</span>
      </div>
      <h2 className="flex-1 text-sm md:text-lg font-black text-white uppercase tracking-widest">{label}</h2>
      {action}
    </div>
  );
}

function TeachCard({ icon, num, label, themeText, themeBorder, children }: {
  icon: string; num: number; label: string; themeText: string; themeBorder: string; children: React.ReactNode;
}) {
  return (
    <div className={`bg-white rounded-2xl shadow-sm border-l-4 ${themeBorder} overflow-hidden`}>
      <div className="px-4 py-3 flex items-center gap-2.5 border-b border-gray-100">
        <div className={`w-7 h-7 rounded-lg bg-gray-100 flex items-center justify-center flex-shrink-0 text-sm`}>
          {icon}
        </div>
        <span className={`text-xs font-black ${themeText} uppercase tracking-wider`}>{num}. {label}</span>
      </div>
      <div className="px-4 py-3">{children}</div>
    </div>
  );
}

export default function LessonClient() {
  const { weekId, ageGroup } = useParams<{ weekId: string; ageGroup: string }>();
  const router = useRouter();
  const [lesson,  setLesson]  = useState<any>(null);
  const [week,    setWeek]    = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const age = decodeURIComponent(ageGroup ?? "") as AgeKey;
  const T   = THEMES[age] ?? THEMES["5-9"];
  const is04 = age === "0-4";
  const is59 = age === "5-9";

  function dashboardUrl() {
    try {
      const t = localStorage.getItem("kss_token");
      if (!t) return "/dashboard";
      const p = JSON.parse(atob(t.split(".")[1]));
      return p.slug ? `/${p.slug}/dashboard` : "/dashboard";
    } catch { return "/dashboard"; }
  }

  function goBack() {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push(dashboardUrl());
    }
  }

  useEffect(() => {
    const token = localStorage.getItem("kss_token");
    if (!token) { router.push("/"); return; }
    const api = process.env.NEXT_PUBLIC_API_URL;
    Promise.all([
      fetch(`${api}/lesson/${weekId}/${encodeURIComponent(age)}`, { headers: { Authorization: `Bearer ${token}` } }),
      fetch(`${api}/lesson/week/${weekId}`,                        { headers: { Authorization: `Bearer ${token}` } }),
    ]).then(async ([lr, wr]) => {
      const [ld, wd] = await Promise.all([lr.json(), wr.json()]);
      setLesson(ld); setWeek(wd); setLoading(false);
    }).catch(() => setLoading(false));
  }, [weekId, age]);

  if (loading) return (
    <div className={`min-h-screen ${T.light} flex flex-col items-center justify-center gap-3`}>
      <div className={`w-12 h-12 rounded-2xl ${T.bg} flex items-center justify-center animate-bounce`}>
        <span className="text-2xl">{T.emoji}</span>
      </div>
      <span className={`${T.text} font-black text-lg animate-pulse`}>Loading…</span>
    </div>
  );
  if (!lesson || !week) return (
    <div className="min-h-screen flex items-center justify-center">
      <button onClick={() => router.back()} className={`${T.text} font-bold`}>← Back</button>
    </div>
  );

  const ex   = lesson.teaching_extra ?? {};
  const song = ex.song;
  const thinkLines: string[] = (ex.think_about_it ?? "").split("\n").filter(Boolean);
  const kp   = lesson.key_points as string[];
  const wb   = lesson.workbook;
  const videoId = lesson.youtube_url
    ? (lesson.youtube_url.split("v=")[1] ?? lesson.youtube_url.split("/").pop())
    : null;

  return (
    <div className="min-h-screen flex flex-col bg-gray-50 font-sans overflow-x-hidden">

      {/* ══════════════════════════════════════
          STICKY HEADER — gradient themed
      ══════════════════════════════════════ */}
      <div className="sticky top-0 z-20 shadow-lg">
        {/* Row 1 */}
        <div className={`bg-gradient-to-r ${T.grad} px-4 py-3 flex items-center gap-3`}>
          <button onClick={goBack}
            className="bg-white bg-opacity-20 hover:bg-opacity-30 text-white font-black text-xs px-3 py-1.5 rounded-xl transition flex-shrink-0 backdrop-blur-sm">
            ← Back
          </button>
          <div className="flex-1 min-w-0 text-center">
            <p className="text-xs md:text-sm font-black text-white uppercase tracking-wide truncate leading-tight">
              Week {weekId} · {week.title}
            </p>
            <p className="text-white text-opacity-80 text-xs font-semibold hidden md:block">{T.emoji} {T.name} Class · Ages {age}</p>
          </div>
          <div className="hidden md:flex items-center gap-2 flex-shrink-0">
            {(["#teaching","#video","#workbook"] as const).map((h, i) => (
              <a key={h} href={h}
                className="bg-white bg-opacity-20 hover:bg-opacity-35 text-white font-black text-xs px-3 py-1.5 rounded-xl transition backdrop-blur-sm">
                {["📖 Teach","🎬 Video","✏️ Work"][i]}
              </a>
            ))}
          </div>
          {/* Mobile: age badge */}
          <div className={`md:hidden bg-white bg-opacity-25 text-white text-xs font-black px-2.5 py-1 rounded-full flex-shrink-0`}>
            Ages {age}
          </div>
        </div>
        {/* Mobile jump row */}
        <div className="md:hidden bg-white border-b border-gray-100 px-4 py-1.5 flex items-center gap-2 justify-center">
          {(["#teaching","#video","#workbook"] as const).map((h, i) => (
            <a key={h} href={h}
              className={`${T.text} font-black text-xs px-3 py-1.5 rounded-xl ${T.light} hover:opacity-80 transition whitespace-nowrap`}>
              {["📖 Teaching","🎬 Video","✏️ Workbook"][i]}
            </a>
          ))}
        </div>
      </div>

      {/* ══════════════════════════════════════
          SECTION 1 — TEACHING OUTLINE
      ══════════════════════════════════════ */}
      <div id="teaching" className="pt-6 pb-4 px-4 md:px-8 max-w-6xl mx-auto w-full">

        <SectionDivider label="Teaching Outline" icon="📖" grad={T.grad} />

        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">

          {/* LEFT */}
          <div className="space-y-3">

            {/* Memory Verse — special callout */}
            <div className={`rounded-2xl overflow-hidden shadow-sm border ${T.border} bg-white`}>
              <div className={`${T.bg} px-4 py-2.5 flex items-center gap-2`}>
                <span className="text-white text-base">📖</span>
                <span className="text-white text-xs font-black uppercase tracking-wider">1. Memory Verse</span>
              </div>
              <div className={`${T.light} px-5 py-4`}>
                <p className={`text-base md:text-lg font-bold italic text-gray-800 leading-relaxed`}>
                  &ldquo;{lesson.memory_verse}&rdquo;
                </p>
                <p className={`${T.text} text-xs font-black mt-2 uppercase tracking-widest`}>{lesson.memory_verse_ref}</p>
              </div>
            </div>

            {ex.introduction && (
              <TeachCard icon="💡" num={2} label="Introduction" themeText={T.text} themeBorder={T.border}>
                <p className="text-sm text-gray-700 leading-relaxed">{ex.introduction}</p>
              </TeachCard>
            )}

            <TeachCard icon="📚" num={3} label="Bible Teaching" themeText={T.text} themeBorder={T.border}>
              <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">We learn from the Bible:</p>
              <ul className="space-y-2">
                {lesson.bible_teaching.map((pt: string, i: number) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <div className={`w-5 h-5 ${T.bg} rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 shadow-sm`}>
                      <span className="text-white text-xs font-black">{i+1}</span>
                    </div>
                    <span className="text-sm text-gray-700 leading-snug">{pt}</span>
                  </li>
                ))}
              </ul>
            </TeachCard>
          </div>

          {/* RIGHT */}
          <div className="space-y-3">

            <TeachCard icon="✓" num={4} label="Key Points" themeText={T.text} themeBorder={T.border}>
              <ul className="space-y-2">
                {kp.map((pt, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <div className={`w-2.5 h-2.5 rounded-full ${T.bullet} flex-shrink-0 mt-1.5`} />
                    <span className="text-sm text-gray-800 font-semibold">{pt}</span>
                  </li>
                ))}
              </ul>
            </TeachCard>

            <TeachCard icon="❤️" num={5} label="Life Application" themeText={T.text} themeBorder={T.border}>
              <p className="text-sm text-gray-700 leading-relaxed">{lesson.life_application}</p>
            </TeachCard>

            {ex.confession && (
              <TeachCard icon="🙏" num={6} label="Confession" themeText={T.text} themeBorder={T.border}>
                <p className={`text-sm font-bold italic text-gray-800 ${T.light} rounded-xl px-3 py-2.5`}>
                  &ldquo;{ex.confession}&rdquo;
                </p>
              </TeachCard>
            )}

            {ex.closing_prayer && (
              <TeachCard icon="🙏" num={7} label="Closing Prayer" themeText={T.text} themeBorder={T.border}>
                <p className="text-sm text-gray-700 italic leading-relaxed">{ex.closing_prayer}</p>
              </TeachCard>
            )}
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════
          SECTION 2 — VIDEO & SONG
      ══════════════════════════════════════ */}
      <div id="video" className="py-6 px-4 md:px-8 max-w-6xl mx-auto w-full border-t border-gray-200">

        <SectionDivider label="Video & Song" icon="🎬" grad={T.grad} />

        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">

          {/* Video side */}
          <div className="space-y-3">
            <div className="bg-gray-900 rounded-2xl overflow-hidden shadow-lg">
              <div className="bg-gray-800 px-4 py-2.5 flex items-center gap-2">
                <div className="flex gap-1.5">
                  <div className="w-3 h-3 bg-red-500 rounded-full" />
                  <div className="w-3 h-3 bg-yellow-400 rounded-full" />
                  <div className="w-3 h-3 bg-green-400 rounded-full" />
                </div>
                <span className="text-gray-400 text-xs font-bold ml-2 uppercase tracking-wide">Watch the Video</span>
              </div>
              {videoId ? (
                <div className="aspect-video">
                  <iframe src={`https://www.youtube.com/embed/${videoId}`}
                    className="w-full h-full" allowFullScreen title="Lesson video" />
                </div>
              ) : (
                <div className="aspect-video flex flex-col items-center justify-center bg-gray-800 gap-3">
                  <span className="text-6xl">📺</span>
                  <p className="text-gray-400 text-sm text-center font-semibold px-6">
                    {ex.video_description ?? "Video coming soon!"}
                  </p>
                </div>
              )}
            </div>

            {/* Think About It */}
            {thinkLines.length > 0 && (
              <div className={`${T.light} border ${T.border} border-opacity-30 rounded-2xl p-4`}>
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-xl">💡</span>
                  <p className={`text-xs font-black ${T.text} uppercase tracking-widest`}>Think About It</p>
                </div>
                <div className="space-y-3">
                  {thinkLines.map((q, i) => (
                    <div key={i}>
                      <p className="text-sm text-gray-700 font-semibold">
                        {thinkLines.length > 1 ? `${i+1}. ` : ""}{q.replace(/^\d+\.\s*/,"")}
                      </p>
                      <div className={`mt-1.5 border-b-2 border-dashed ${T.border} opacity-40`} />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Song / Discussion side */}
          <div>
            {song ? (
              <div className="bg-white rounded-2xl shadow-sm overflow-hidden border border-gray-100">
                <div className={`bg-gradient-to-r ${T.grad} px-5 py-3 flex items-center gap-3`}>
                  <span className="text-xl">🎵</span>
                  <span className="text-white font-black text-sm uppercase tracking-wide flex-1 truncate">{song.title}</span>
                  <span className="text-xl">🎵</span>
                </div>
                <div className="p-5 space-y-4">
                  <div className={`${T.light} rounded-2xl p-5`}>
                    <div className="text-center space-y-0.5">
                      {song.lyrics.split("\n").map((line: string, i: number) => (
                        <p key={i} className={`leading-relaxed ${
                          line.startsWith("(")
                            ? `${T.chorus} font-black text-sm md:text-base`
                          : line === "" ? "my-2"
                          : "text-gray-800 font-semibold text-sm md:text-base"
                        }`}>{line || " "}</p>
                      ))}
                    </div>
                  </div>
                  {song.actions?.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Actions</p>
                      {song.actions.map((a: string, i: number) => (
                        <div key={i} className={`flex items-center gap-3 bg-white border ${T.border} border-opacity-30 rounded-xl px-4 py-2.5 shadow-sm`}>
                          <span className="text-2xl flex-shrink-0">{a.split(" ")[0]}</span>
                          <span className="text-sm text-gray-700 font-semibold">{a.split(" ").slice(1).join(" ")}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-2xl shadow-sm overflow-hidden border border-gray-100">
                <div className={`bg-gradient-to-r ${T.grad} px-5 py-3 flex items-center gap-2`}>
                  <span className="text-xl">💬</span>
                  <span className="text-white font-black text-sm uppercase tracking-wide">Discussion Guide</span>
                </div>
                <div className="p-5 space-y-3">
                  {ex.video_description && (
                    <div className={`${T.light} rounded-xl p-3`}>
                      <p className="text-xs font-black text-gray-500 uppercase mb-1">After watching:</p>
                      <p className="text-sm text-gray-700 italic">{ex.video_description}</p>
                    </div>
                  )}
                  {thinkLines.map((q, i) => (
                    <div key={i} className={`border ${T.border} border-opacity-20 rounded-xl p-4 bg-white shadow-sm`}>
                      <p className="text-sm font-bold text-gray-800 mb-2">{i+1}. {q.replace(/^\d+\.\s*/,"")}</p>
                      <Lines n={2} color={T.border.replace("border-","border-")} />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════
          SECTION 3 — WORKBOOK
      ══════════════════════════════════════ */}
      <div id="workbook" className="py-6 px-4 md:px-8 max-w-6xl mx-auto w-full border-t border-gray-200">

        <SectionDivider
          label="Workbook / Activities"
          icon="✏️"
          grad={T.grad}
          action={
            <a href={`/lesson/${weekId}/${encodeURIComponent(age)}/workbook?print=true`}
              target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-1.5 bg-white bg-opacity-25 hover:bg-opacity-40 text-white font-black text-xs px-3 py-1.5 rounded-xl transition flex-shrink-0 backdrop-blur-sm">
              📥 PDF
            </a>
          }
        />

        <div className="mt-4">
          {is04 ? (
            /* ── Ages 0-4: Playful 2×2 grid ── */
            <div className="grid grid-cols-2 gap-3">
              {[
                { color: T.bg,       icon: "🎨", title: "Color & Circle",   content: (
                  <div>
                    <p className="text-xs text-gray-500 mb-2">Color the picture. Circle things that show obedience.</p>
                    <DrawBox label="Draw here" minH={140} accent={T.border} />
                  </div>
                )},
                { color: "bg-blue-500", icon: "✏️", title: "Draw Yourself", content: (
                  <div>
                    <p className="text-xs text-gray-500 mb-2">{wb.prompt}</p>
                    <DrawBox label="Draw here" minH={140} accent="border-blue-300" />
                  </div>
                )},
                { color: "bg-amber-500", icon: "🔗", title: "Match",        content: (
                  <div>
                    <p className="text-xs text-gray-500 mb-3">Draw a line to match.</p>
                    <div className="space-y-3">
                      {kp.map((pt, i) => (
                        <div key={i} className="flex items-center gap-1.5">
                          <span className="text-xs font-bold text-gray-700 leading-tight" style={{ maxWidth: 72, wordBreak: "break-word" }}>{pt}</span>
                          <div className="flex-1 border-b-2 border-dashed border-amber-300 mx-1" />
                          <span className="text-xl flex-shrink-0">{["👂","🙏","😊"][i] ?? "✓"}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )},
                { color: "bg-purple-600", icon: "🙏", title: "Prayer",      content: (
                  <div className="flex flex-col justify-between h-full gap-2">
                    <p className="text-xs text-gray-700 italic leading-relaxed">{wb.prayerGuide}</p>
                    <span className="text-4xl self-end mt-auto">🧒</span>
                  </div>
                )},
              ].map((q, i) => (
                <div key={i} className="bg-white rounded-2xl shadow-sm overflow-hidden border border-gray-100 flex flex-col">
                  <div className={`${q.color} px-3 py-2 flex items-center gap-2`}>
                    <span className="text-base">{q.icon}</span>
                    <span className="text-white text-xs font-black uppercase tracking-wide">{q.title}</span>
                  </div>
                  <div className="flex-1 p-3 md:p-4">{q.content}</div>
                </div>
              ))}
            </div>

          ) : is59 ? (
            /* ── Ages 5-9 ── */
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 space-y-5">
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <div className={`${T.bg} text-white rounded-2xl w-9 h-9 flex items-center justify-center font-black text-base shadow-sm flex-shrink-0`}>A</div>
                    <span className={`text-sm font-black ${T.text} uppercase tracking-wide`}>{wb.activity}</span>
                  </div>
                  <p className="text-sm text-gray-600 leading-relaxed">{wb.prompt}</p>
                  <Lines n={4} />
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <div className="bg-blue-500 text-white rounded-2xl w-9 h-9 flex items-center justify-center font-black text-base shadow-sm flex-shrink-0">B</div>
                    <span className="text-sm font-black text-gray-700 uppercase tracking-wide">Draw a time you will obey</span>
                  </div>
                  <DrawBox label="Draw here" minH={150} accent="border-blue-200" />
                </div>
              </div>

              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 space-y-4">
                <p className={`text-xs font-black ${T.text} uppercase tracking-widest`}>🤔 Reflection Questions</p>
                {["What is happening when you choose to obey?","Why is obedience important to God?","When will you obey this week?"].map((q,i) => (
                  <div key={i} className={`${T.light} rounded-xl p-3`}>
                    <p className="text-sm font-bold text-gray-700 mb-1">{i+1}. {q}</p>
                    <Lines n={2} />
                  </div>
                ))}
                <div className="bg-purple-50 border-l-4 border-purple-500 rounded-xl p-4">
                  <p className="text-xs font-black text-purple-700 uppercase mb-2">🙏 Prayer</p>
                  <p className="text-sm text-gray-700 italic leading-relaxed">{wb.prayerGuide}</p>
                </div>
              </div>
            </div>

          ) : (
            /* ── Ages 10-12 / 13-19 ── */
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 space-y-4">
                <div className={`${T.bg} text-white rounded-2xl px-4 py-2.5 flex items-center gap-2`}>
                  <span className="text-lg">📋</span>
                  <span className="text-sm font-black uppercase tracking-wide">Read the Scenario &amp; Answer</span>
                </div>
                <div className={`${T.light} border ${T.border} border-opacity-30 rounded-2xl p-4`}>
                  <p className="text-sm font-bold text-gray-800 leading-relaxed">
                    {age === "10-12"
                      ? "Your teacher gives instructions. Others ignore it or keep talking."
                      : "You see a friend cheat and do something wrong."}
                  </p>
                </div>
                {["What will you do?","Why is obedience important here?","How does obeying please God?"].map((q,i) => (
                  <div key={i} className="bg-gray-50 rounded-xl p-3">
                    <p className="text-sm font-bold text-gray-700 mb-1">{i+1}. {q}</p>
                    <Lines n={2} />
                  </div>
                ))}
              </div>

              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 space-y-5">
                <div>
                  <div className="bg-blue-600 text-white rounded-2xl px-4 py-2.5 flex items-center gap-2 mb-3">
                    <span className="text-lg">✍️</span>
                    <span className="text-sm font-black uppercase tracking-wide">
                      {age === "10-12" ? "One Way I Will Obey This Week" : "My Plan: I Will Choose Obedience By"}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 leading-relaxed mb-1">{wb.prompt}</p>
                  <Lines n={5} />
                </div>
                <div className="bg-purple-50 border-l-4 border-purple-600 rounded-2xl p-4">
                  <p className="text-xs font-black text-purple-700 uppercase mb-2">
                    🙏 {age === "10-12" ? "Prayer & Reflection" : "Prayer & Commitment"}
                  </p>
                  <p className="text-sm text-gray-700 italic leading-relaxed">{wb.prayerGuide}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* FOOTER */}
      <div className={`bg-gradient-to-r ${T.grad} py-3 px-6 text-center mt-auto`}>
        <p className="text-white text-sm font-bold opacity-90">{T.emoji} The Growing Disciples – Walking with Jesus Every Day</p>
      </div>
    </div>
  );
}
