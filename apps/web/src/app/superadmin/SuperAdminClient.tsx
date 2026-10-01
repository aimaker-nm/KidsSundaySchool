"use client";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { churchUrl } from "@/lib/subdomain";

const AGE_GROUPS = ["0-4", "5-9", "10-12", "13-19"];
const AGE_COLORS: Record<string, string> = {
  "0-4":   "bg-orange-500",
  "5-9":   "bg-green-600",
  "10-12": "bg-blue-600",
  "13-19": "bg-purple-700",
};

type Tab = "churches" | "lessons" | "resets" | "admins" | "settings";

/* Workbook section schema (mirrors WorkbookSection in @kss/types) — used to validate the editor's JSON. */
const WORKBOOK_KINDS = ["trace", "match", "draw", "colour", "fill", "checklist", "prayer", "reflect", "write"];
const WORKBOOK_REQUIRED: Record<string, [string, "string" | "array"][]> = {
  trace: [], match: [["pairs", "array"]], draw: [["prompt", "string"]], colour: [["prompt", "string"]],
  fill: [["sentences", "array"]], checklist: [["items", "array"]], prayer: [["text", "string"]],
  reflect: [["questions", "array"]], write: [["prompt", "string"]],
};

function Badge({ label, color }: { label: string; color?: string }) {
  return (
    <span className={`${color ?? "bg-slate-600"} text-white text-xs font-black px-2.5 py-1 rounded-full`}>{label}</span>
  );
}

/* ─── Lesson editor modal ─── */
function LessonEditor({
  lesson, weekTitle, onClose, onSave,
}: {
  lesson: any; weekTitle: string; onClose: () => void; onSave: (data: any) => Promise<void>;
}) {
  const [form, setForm] = useState({
    youtube_url:      lesson.youtube_url ?? "",
    memory_verse:     lesson.memory_verse ?? "",
    memory_verse_ref: lesson.memory_verse_ref ?? "",
    life_application: lesson.life_application ?? "",
    bible_teaching:   (lesson.bible_teaching ?? []).join("\n"),
    key_points:       (lesson.key_points ?? []).join("\n"),
    workbook_activity:    lesson.workbook?.activity ?? "",
    workbook_prompt:      lesson.workbook?.prompt ?? "",
    workbook_prayerGuide: lesson.workbook?.prayerGuide ?? "",
    workbook_sections:    JSON.stringify(Array.isArray(lesson.workbook?.sections) ? lesson.workbook.sections : [], null, 2),
    intro:            lesson.teaching_extra?.introduction ?? "",
    confession:       lesson.teaching_extra?.confession ?? "",
    closing_prayer:   lesson.teaching_extra?.closing_prayer ?? "",
    activity_note:    lesson.teaching_extra?.activity_note ?? "",
    think_about_it:   lesson.teaching_extra?.think_about_it ?? "",
    video_description:lesson.teaching_extra?.video_description ?? "",
    song_title:       lesson.teaching_extra?.song?.title ?? "",
    song_lyrics:      lesson.teaching_extra?.song?.lyrics ?? "",
  });
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<"video" | "content" | "workbook" | "extra">("video");
  const [sectionsError, setSectionsError] = useState<string | null>(null);

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }));

  /** Basic validation of the workbook sections JSON: an array of { kind, ... } objects. */
  function parseSections(text: string): { ok: true; sections: any[] } | { ok: false; error: string } {
    if (!text.trim()) return { ok: true, sections: [] };
    let parsed: unknown;
    try { parsed = JSON.parse(text); } catch (e: any) { return { ok: false, error: `Not valid JSON: ${e?.message ?? e}` }; }
    if (!Array.isArray(parsed)) return { ok: false, error: "Sections must be a JSON array [ ... ]." };
    for (let i = 0; i < parsed.length; i++) {
      const s = parsed[i];
      if (!s || typeof s !== "object" || Array.isArray(s)) return { ok: false, error: `Section ${i + 1} must be an object.` };
      if (typeof s.kind !== "string" || !WORKBOOK_KINDS.includes(s.kind)) {
        return { ok: false, error: `Section ${i + 1}: "kind" must be one of ${WORKBOOK_KINDS.join(", ")}.` };
      }
      const need = WORKBOOK_REQUIRED[s.kind];
      for (const [field, type] of need) {
        const v = s[field];
        if (type === "string" ? typeof v !== "string" : !Array.isArray(v)) {
          return { ok: false, error: `Section ${i + 1} (${s.kind}): "${field}" must be a ${type === "string" ? "string" : "JSON array"}.` };
        }
      }
    }
    return { ok: true, sections: parsed };
  }

  async function handleSave() {
    const parsed = parseSections(form.workbook_sections);
    if (!parsed.ok) { setSectionsError(parsed.error); setActiveTab("workbook"); return; }
    setSectionsError(null);
    setSaving(true);
    const te = {
      ...lesson.teaching_extra,
      introduction: form.intro,
      confession: form.confession,
      closing_prayer: form.closing_prayer,
      activity_note: form.activity_note,
      think_about_it: form.think_about_it,
      video_description: form.video_description,
    };
    if (form.song_title || form.song_lyrics) {
      te.song = { ...(lesson.teaching_extra?.song ?? {}), title: form.song_title, lyrics: form.song_lyrics };
    }
    await onSave({
      youtube_url:      form.youtube_url.trim() || null,
      memory_verse:     form.memory_verse,
      memory_verse_ref: form.memory_verse_ref,
      life_application: form.life_application,
      bible_teaching:   form.bible_teaching.split("\n").map((s: string) => s.trim()).filter(Boolean),
      key_points:       form.key_points.split("\n").map((s: string) => s.trim()).filter(Boolean),
      workbook: {
        ...lesson.workbook,
        activity:   form.workbook_activity,
        prompt:     form.workbook_prompt,
        prayerGuide:form.workbook_prayerGuide,
        sections:   parsed.sections,
      },
      teaching_extra: te,
    });
    setSaving(false);
  }

  const inputCls = "w-full bg-slate-800 border border-slate-600 focus:border-indigo-500 rounded-xl px-4 py-3 text-sm text-slate-100 outline-none transition placeholder-slate-500";
  const labelCls = "block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5";

  const tabs: [typeof activeTab, string][] = [["video","🎬 Video"], ["content","📖 Content"], ["workbook","✏️ Workbook"], ["extra","💡 Extras"]];

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 z-50 flex items-center justify-center p-4" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="bg-slate-900 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col border border-slate-700">

        {/* Header */}
        <div className="flex items-start justify-between px-6 py-4 border-b border-slate-700">
          <div>
            <p className="text-xs text-slate-500 uppercase tracking-widest">{weekTitle}</p>
            <div className="flex items-center gap-2 mt-1">
              <h2 className="text-white font-black text-lg">Edit Lesson</h2>
              <Badge label={`Ages ${lesson.age_group}`} color={AGE_COLORS[lesson.age_group]} />
            </div>
          </div>
          <button onClick={onClose} className="text-slate-500 hover:text-white text-xl font-bold transition">✕</button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-700 px-4">
          {tabs.map(([t, label]) => (
            <button key={t} onClick={() => setActiveTab(t)}
              className={`px-4 py-3 text-xs font-black transition ${
                activeTab === t ? "border-b-2 border-indigo-500 text-indigo-400" : "text-slate-500 hover:text-slate-300"
              }`}>
              {label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">

          {activeTab === "video" && (
            <>
              <div>
                <label className={labelCls}>YouTube Video URL</label>
                <input value={form.youtube_url} onChange={set("youtube_url")}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className={inputCls} />
                <p className="text-xs text-slate-500 mt-1.5">Paste the full YouTube URL. Leave blank if no video yet.</p>
              </div>
              <div>
                <label className={labelCls}>Video Description</label>
                <textarea value={form.video_description} onChange={set("video_description")} rows={3}
                  placeholder="Short description shown below the video..."
                  className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Think About It (one question per line)</label>
                <textarea value={form.think_about_it} onChange={set("think_about_it")} rows={4}
                  placeholder="What did you learn from the video?"
                  className={inputCls} />
              </div>
            </>
          )}

          {activeTab === "content" && (
            <>
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className={labelCls}>Memory Verse</label>
                  <input value={form.memory_verse} onChange={set("memory_verse")} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Reference</label>
                  <input value={form.memory_verse_ref} onChange={set("memory_verse_ref")} placeholder="John 3:16" className={inputCls} />
                </div>
              </div>
              <div>
                <label className={labelCls}>Introduction</label>
                <textarea value={form.intro} onChange={set("intro")} rows={3} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Bible Teaching Points (one per line)</label>
                <textarea value={form.bible_teaching} onChange={set("bible_teaching")} rows={4}
                  placeholder="God loves us&#10;Jesus died for us&#10;We can trust God"
                  className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Key Points (one per line)</label>
                <textarea value={form.key_points} onChange={set("key_points")} rows={3} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Life Application</label>
                <textarea value={form.life_application} onChange={set("life_application")} rows={3} className={inputCls} />
              </div>
            </>
          )}

          {activeTab === "workbook" && (
            <>
              <div>
                <label className={labelCls}>Activity Title</label>
                <input value={form.workbook_activity} onChange={set("workbook_activity")} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Activity Prompt / Instructions</label>
                <textarea value={form.workbook_prompt} onChange={set("workbook_prompt")} rows={3} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Prayer Guide</label>
                <textarea value={form.workbook_prayerGuide} onChange={set("workbook_prayerGuide")} rows={3} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Workbook Sections (JSON)</label>
                <textarea value={form.workbook_sections} onChange={(e) => { setSectionsError(null); set("workbook_sections")(e); }}
                  rows={12} spellCheck={false}
                  placeholder={'[\n  { "kind": "draw", "title": "Draw", "prompt": "Draw a time you obeyed." },\n  { "kind": "prayer", "text": "Dear God, ..." }\n]'}
                  className={`${inputCls} font-mono text-xs ${sectionsError ? "border-red-500" : ""}`} />
                {sectionsError
                  ? <p className="text-xs text-red-400 mt-1.5 font-semibold">{sectionsError}</p>
                  : <p className="text-xs text-slate-500 mt-1.5">
                      Array of sections rendered on the workbook page, in order. Kinds: {WORKBOOK_KINDS.join(", ")}.
                      Leave empty to use the age-group default built from the fields above.
                    </p>}
              </div>
              <div>
                <label className={labelCls}>Activity Note (shown in Teaching Outline)</label>
                <input value={form.activity_note} onChange={set("activity_note")} className={inputCls} />
              </div>
            </>
          )}

          {activeTab === "extra" && (
            <>
              <div>
                <label className={labelCls}>Confession</label>
                <textarea value={form.confession} onChange={set("confession")} rows={2} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Closing Prayer</label>
                <textarea value={form.closing_prayer} onChange={set("closing_prayer")} rows={3} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Song Title</label>
                <input value={form.song_title} onChange={set("song_title")} placeholder="Leave blank if no song" className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Song Lyrics (use parentheses for chorus lines)</label>
                <textarea value={form.song_lyrics} onChange={set("song_lyrics")} rows={8}
                  placeholder="(Chorus)&#10;God is good&#10;All the time"
                  className={inputCls} />
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-700 flex items-center justify-between">
          <p className="text-xs text-slate-500">Changes are saved immediately to the database.</p>
          <div className="flex gap-3">
            <button onClick={onClose}
              className="px-4 py-2 rounded-xl text-sm font-bold text-slate-400 hover:text-white transition">
              Cancel
            </button>
            <button onClick={handleSave} disabled={saving}
              className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-black px-5 py-2 rounded-xl text-sm transition">
              {saving ? "Saving…" : "Save Changes"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── Main super admin client ─── */
export default function SuperAdminClient() {
  const searchParams = useSearchParams();
  const api = process.env.NEXT_PUBLIC_API_URL;

  const [authed, setAuthed] = useState(false);
  const [tab, setTab] = useState<Tab>("churches");
  const [resetRequests, setResetRequests] = useState<any[]>([]);
  const [copiedReset, setCopiedReset] = useState("");
  const [showAddWeek, setShowAddWeek] = useState(false);
  const [wf, setWf] = useState({ title: "", theme: "", bigTruth: "" });
  const [wfErr, setWfErr] = useState("");
  const [wfLoading, setWfLoading] = useState(false);

  // Profile settings
  const [pf, setPf] = useState({ name: "", email: "", currentPassword: "", newPassword: "", confirmPassword: "" });
  const [pfErr, setPfErr] = useState("");
  const [pfOk,  setPfOk]  = useState("");
  const [pfLoading, setPfLoading] = useState(false);

  // Super admins (all have equal powers)
  const [admins, setAdmins] = useState<{ id: string; name: string; email: string; createdAt: string; isYou: boolean }[]>([]);
  const [showAddAdmin, setShowAddAdmin] = useState(false);
  const [af, setAf] = useState({ name: "", email: "", password: "" });
  const [afErr, setAfErr] = useState("");
  const [afLoading, setAfLoading] = useState(false);

  // Login form
  const [email, setEmail] = useState("");
  const [pass, setPass]   = useState("");
  const [loginErr, setLoginErr] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  // Setup form (shown if no super admin exists yet)
  const [setupMode, setSetupMode] = useState(false);
  const [setupName, setSetupName] = useState("");
  const [setupEmail, setSetupEmail] = useState("");
  const [setupPass, setSetupPass]   = useState("");
  const [setupSecret, setSetupSecret] = useState("");
  const [setupErr, setSetupErr]     = useState("");
  const [settingUp, setSettingUp]    = useState(false);

  // Data
  const [churches, setChurches] = useState<any[]>([]);
  const [weeks,    setWeeks]    = useState<any[]>([]);
  const [lessons,  setLessons]  = useState<any[]>([]);
  const [editLesson, setEditLesson] = useState<any>(null);
  const [editWeekTitle, setEditWeekTitle] = useState("");
  const [saveFeedback, setSaveFeedback] = useState("");

  const tok = () => localStorage.getItem("kss_sa_token") ?? "";

  function logout(message?: string) {
    localStorage.removeItem("kss_sa_token");
    setAuthed(false);
    if (message) setLoginErr(message);
  }

  /**
   * Authenticated fetch for /superadmin/data/*. A 401 (expired / invalid token) is never swallowed:
   * it signs the super admin out and shows the server's message on the login screen.
   */
  async function saFetch(path: string, init: RequestInit = {}): Promise<Response> {
    const r = await fetch(`${api}${path}`, {
      ...init,
      headers: { ...(init.body ? { "Content-Type": "application/json" } : {}), ...(init.headers ?? {}), Authorization: `Bearer ${tok()}` },
    });
    if (r.status === 401) {
      let msg = "Session expired — please sign in again.";
      try { const d = await r.clone().json(); if (d?.error) msg = `${d.error} — please sign in again.`; } catch {}
      logout(msg);
    }
    return r;
  }

  useEffect(() => {
    const t = localStorage.getItem("kss_sa_token");
    if (t) {
      try {
        const p = JSON.parse(atob(t.split(".")[1]));
        if (p.role === "superadmin" && p.exp > Math.floor(Date.now() / 1000)) {
          setAuthed(true); return;
        }
      } catch {}
      localStorage.removeItem("kss_sa_token");
    }
    // Use GET /check — never POST with dummy data. It returns { needsSetup: boolean }.
    fetch(`${api}/superadmin/check`)
      .then(r => (r.ok ? r.json() : Promise.reject(new Error(`check failed: ${r.status}`))))
      .then((d: any) => setSetupMode(d?.needsSetup === true))
      .catch(() => setSetupMode(false));
  }, []);

  async function fetchResetRequests() {
    const r = await saFetch(`/superadmin/data/reset-requests`);
    if (r.ok) setResetRequests(await r.json());
  }

  useEffect(() => {
    if (!authed) return;
    fetchChurches(); fetchLessons(); fetchResetRequests();
  }, [authed]);

  async function doLogin(e: React.FormEvent) {
    e.preventDefault(); setLoggingIn(true); setLoginErr("");
    try {
      const r = await fetch(`${api}/superadmin/login`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password: pass }),
      });
      const d = await r.json();
      if (!r.ok) { setLoginErr(d.error ?? "Invalid credentials"); return; }
      localStorage.setItem("kss_sa_token", d.token);
      setPf(f => ({ ...f, name: d.name ?? "", email: d.email ?? "" }));
      setAuthed(true);
    } catch {
      setLoginErr("Network error — check your connection.");
    } finally {
      setLoggingIn(false);
    }
  }

  async function doSetup(e: React.FormEvent) {
    e.preventDefault(); setSetupErr("");
    if (setupPass.length < 8) { setSetupErr("Password must be at least 8 characters"); return; }
    if (!setupSecret.trim()) { setSetupErr("Setup secret is required (the SETUP_SECRET configured on the API)"); return; }
    setSettingUp(true);
    try {
      const r = await fetch(`${api}/superadmin/setup`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Setup-Secret": setupSecret.trim() },
        body: JSON.stringify({ name: setupName, email: setupEmail, password: setupPass }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) {
        const msg: string = d.error ?? `Setup failed (${r.status})`;
        if (r.status === 403 && /already completed/i.test(msg)) {
          // A super admin exists now — switch to the sign-in form.
          setSetupMode(false);
          setLoginErr("Setup has already been completed. Sign in with the existing super admin account.");
          return;
        }
        if (r.status === 403 && /invalid setup secret/i.test(msg)) { setSetupErr("Invalid setup secret. It must match the SETUP_SECRET set on the API."); return; }
        if (r.status === 403 && /not enabled/i.test(msg)) { setSetupErr("Setup is not enabled on this server — set the SETUP_SECRET on the API (wrangler secret) and try again."); return; }
        if (r.status === 429) { setSetupErr("Too many attempts — wait a minute and try again."); return; }
        setSetupErr(msg);
        return;
      }
      localStorage.setItem("kss_sa_token", d.token);
      setPf(f => ({ ...f, name: d.name ?? "", email: d.email ?? "" }));
      setSetupSecret("");
      setAuthed(true);
    } catch {
      setSetupErr("Network error — check your connection.");
    } finally {
      setSettingUp(false);
    }
  }

  async function fetchAdmins() {
    const r = await saFetch(`/superadmin/data/admins`);
    if (r.ok) setAdmins(await r.json());
  }

  async function addAdmin(e: React.FormEvent) {
    e.preventDefault(); setAfErr("");
    if (af.password.length < 8) { setAfErr("Password must be at least 8 characters"); return; }
    setAfLoading(true);
    try {
      const r = await saFetch(`/superadmin/data/admins`, { method: "POST", body: JSON.stringify(af) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { setAfErr(d.error ?? `Failed (${r.status})`); return; }
      setShowAddAdmin(false); setAf({ name: "", email: "", password: "" });
      fetchAdmins(); setSaveFeedback(`${d.name} added as super admin ✓`);
      setTimeout(() => setSaveFeedback(""), 3000);
    } catch { setAfErr("Network error"); }
    finally { setAfLoading(false); }
  }

  async function removeAdmin(a: { id: string; name: string; email: string }) {
    if (!confirm(`Remove ${a.name} (${a.email}) as a super admin? They will be signed out immediately.`)) return;
    try {
      const r = await saFetch(`/superadmin/data/admins/${encodeURIComponent(a.id)}`, { method: "DELETE" });
      if (r.ok) { setSaveFeedback(`${a.name} removed`); setTimeout(() => setSaveFeedback(""), 3000); }
      else if (r.status !== 401) {
        const d = await r.json().catch(() => ({}));
        setSaveFeedback(`Remove failed — ${d.error ?? r.status}`); setTimeout(() => setSaveFeedback(""), 4000);
      }
    } catch {
      setSaveFeedback("Remove failed — network error"); setTimeout(() => setSaveFeedback(""), 4000);
    }
    fetchAdmins();
  }

  async function fetchChurches() {
    const r = await saFetch(`/superadmin/data/churches`);
    if (r.ok) setChurches(await r.json());
  }

  async function fetchLessons() {
    const [wr, lr] = await Promise.all([
      saFetch(`/superadmin/data/weeks`),
      saFetch(`/superadmin/data/lessons`),
    ]);
    if (wr.ok) setWeeks(await wr.json());
    if (lr.ok) setLessons(await lr.json());
  }

  async function openEditor(weekId: number, ageGroup: string) {
    const r = await saFetch(`/superadmin/data/lessons/${weekId}/${encodeURIComponent(ageGroup)}`);
    if (!r.ok) return;
    const data = await r.json();
    const week = weeks.find((w: any) => w.id === weekId);
    setEditWeekTitle(week ? `Week ${weekId} — ${week.title}` : `Week ${weekId}`);
    setEditLesson(data);
  }

  async function saveLesson(data: any) {
    try {
      const r = await saFetch(`/superadmin/data/lessons/${editLesson.week_id}/${encodeURIComponent(editLesson.age_group)}`, {
        method: "PUT",
        body: JSON.stringify(data),
      });
      if (r.ok) {
        setSaveFeedback("Saved ✓");
        setTimeout(() => setSaveFeedback(""), 3000);
        setEditLesson(null);
        fetchLessons();
      } else {
        const d = await r.json().catch(() => ({}));
        setSaveFeedback(`Save failed — ${d.error ?? r.status}`);
        setTimeout(() => setSaveFeedback(""), 4000);
      }
    } catch {
      setSaveFeedback("Save failed — network error");
      setTimeout(() => setSaveFeedback(""), 4000);
    }
  }

  async function addWeek(e: React.FormEvent) {
    e.preventDefault(); setWfLoading(true); setWfErr("");
    try {
      const r = await saFetch(`/superadmin/data/weeks`, {
        method: "POST",
        body: JSON.stringify(wf),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { setWfErr(d.error ?? "Failed"); return; }
      setShowAddWeek(false); setWf({ title: "", theme: "", bigTruth: "" });
      fetchLessons(); setSaveFeedback(`Week ${d.weekId} created ✓`);
      setTimeout(() => setSaveFeedback(""), 3000);
    } catch { setWfErr("Network error"); }
    finally { setWfLoading(false); }
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault(); setPfErr(""); setPfOk(""); setPfLoading(true);
    if (pf.newPassword && pf.newPassword !== pf.confirmPassword) {
      setPfErr("New passwords do not match"); setPfLoading(false); return;
    }
    if (pf.newPassword && pf.newPassword.length < 8) {
      setPfErr("New password must be at least 8 characters"); setPfLoading(false); return;
    }
    try {
      const body: any = {};
      if (pf.name.trim())  body.name  = pf.name.trim();
      if (pf.email.trim()) body.email = pf.email.trim();
      if (pf.newPassword)  { body.newPassword = pf.newPassword; body.currentPassword = pf.currentPassword; }
      const r = await saFetch(`/superadmin/data/profile`, {
        method: "PUT",
        body: JSON.stringify(body),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { setPfErr(d.error ?? "Failed"); return; }
      setPfOk("Profile updated successfully!");
      setPf(f => ({ ...f, name: d.name ?? f.name, email: d.email ?? f.email, currentPassword: "", newPassword: "", confirmPassword: "" }));
      setTimeout(() => setPfOk(""), 3000);
    } catch { setPfErr("Network error"); }
    finally { setPfLoading(false); }
  }

  /* ── Not logged in ── */
  if (!authed) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          {/* Logo area */}
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-indigo-900">
              <span className="text-3xl">⚙️</span>
            </div>
            <h1 className="text-white font-black text-2xl">The Growing Disciples</h1>
            <p className="text-slate-400 text-sm mt-1">Super Admin Portal</p>
          </div>

          <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden">
            <div className="bg-indigo-600 px-6 py-3">
              <p className="text-white font-black text-sm uppercase tracking-widest">
                {setupMode ? "🔧 First-Time Setup" : "🔐 Admin Sign In"}
              </p>
            </div>

            <div className="p-6">
              {setupMode ? (
                <form onSubmit={doSetup} className="space-y-4">
                  <p className="text-slate-400 text-xs bg-slate-800 rounded-xl px-4 py-3">
                    No super admin exists yet. Create the first one. You will need the setup secret
                    (<code className="text-slate-300">SETUP_SECRET</code>) configured on the API.
                  </p>
                  {[
                    ["Your Name", setupName, setSetupName, "text", "Admin Name", undefined],
                    ["Email", setupEmail, setSetupEmail, "email", "admin@littledisciples.app", undefined],
                    ["Password (min 8 characters)", setupPass, setSetupPass, "password", "••••••••", 8],
                    ["Setup secret", setupSecret, setSetupSecret, "password", "Value of SETUP_SECRET on the API", undefined],
                  ].map(([label, val, setter, type, ph, minLen]: any) => (
                    <div key={label}>
                      <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase tracking-wider">{label}</label>
                      <input type={type} value={val} onChange={(e) => setter(e.target.value)}
                        placeholder={ph} required minLength={minLen} autoComplete={type === "password" ? "off" : undefined}
                        className="w-full bg-slate-800 border border-slate-700 focus:border-indigo-500 rounded-xl px-4 py-3 text-white text-sm outline-none transition" />
                    </div>
                  ))}
                  {setupErr && <p className="text-red-400 text-sm bg-red-900 bg-opacity-30 rounded-xl px-4 py-2">{setupErr}</p>}
                  <button type="submit" disabled={settingUp}
                    className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-black py-3 rounded-xl transition">
                    {settingUp ? "Creating…" : "Create Super Admin →"}
                  </button>
                </form>
              ) : (
                <form onSubmit={doLogin} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase tracking-wider">Email</label>
                    <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                      placeholder="admin@littledisciples.app" required
                      className="w-full bg-slate-800 border border-slate-700 focus:border-indigo-500 rounded-xl px-4 py-3 text-white text-sm outline-none transition" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase tracking-wider">Password</label>
                    <input type="password" value={pass} onChange={(e) => setPass(e.target.value)}
                      placeholder="••••••••" required
                      className="w-full bg-slate-800 border border-slate-700 focus:border-indigo-500 rounded-xl px-4 py-3 text-white text-sm outline-none transition" />
                  </div>
                  {loginErr && <p className="text-red-400 text-sm bg-red-900 bg-opacity-30 rounded-xl px-4 py-2">{loginErr}</p>}
                  <button type="submit" disabled={loggingIn}
                    className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-black py-3 rounded-xl transition">
                    {loggingIn ? "Signing in…" : "Sign In →"}
                  </button>
                </form>
              )}
            </div>
          </div>
          <p className="text-center text-slate-600 text-xs mt-6">The Growing Disciples Platform Admin</p>
        </div>
      </div>
    );
  }

  /* ── Dashboard ── */
  return (
    <div className="min-h-screen bg-slate-950 font-sans">

      {/* Top bar */}
      <header className="bg-slate-900 border-b border-slate-800 px-6 py-3 flex items-center gap-4 sticky top-0 z-10">
        <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center flex-shrink-0">
          <span className="text-sm">⚙️</span>
        </div>
        <div className="flex-1">
          <h1 className="text-white font-black text-sm">The Growing Disciples — Platform Admin</h1>
          <p className="text-slate-500 text-xs">Manage churches, lessons & content</p>
        </div>
        {saveFeedback && (
          <span className="text-green-400 text-xs font-bold bg-green-900 bg-opacity-30 px-3 py-1.5 rounded-xl">{saveFeedback}</span>
        )}
        <button onClick={() => logout()}
          className="text-xs font-bold text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-xl transition">
          Sign out
        </button>
      </header>

      {/* Tabs */}
      <div className="bg-slate-900 border-b border-slate-800 px-6 flex gap-2">
        {(["churches","lessons","resets","admins","settings"] as Tab[]).map((t, i) => (
          <button key={t} onClick={() => { setTab(t); if (t === "resets") fetchResetRequests(); if (t === "admins") fetchAdmins(); }}
            className={`py-3 px-4 text-sm font-bold transition border-b-2 relative ${
              tab === t ? "border-indigo-500 text-indigo-400" : "border-transparent text-slate-500 hover:text-slate-300"
            }`}>
            {["🏛 Churches", "📚 Lessons", "🔑 Resets", "🛡 Admins", "⚙️ Settings"][i]}
            {i === 2 && resetRequests.length > 0 && (
              <span className="absolute -top-0.5 -right-1 w-4 h-4 bg-red-500 rounded-full text-white text-xs flex items-center justify-center font-black">
                {resetRequests.length}
              </span>
            )}
          </button>
        ))}
      </div>

      <main className="p-6 max-w-6xl mx-auto">

        {/* ── CHURCHES ── */}
        {tab === "churches" && (
          <div>
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-white font-black text-xl">Registered Churches</h2>
                <p className="text-slate-400 text-sm mt-0.5">{churches.length} churches using The Growing Disciples</p>
              </div>
              <button onClick={fetchChurches}
                className="text-xs font-bold text-slate-400 hover:text-white bg-slate-800 px-3 py-2 rounded-xl transition">
                ↻ Refresh
              </button>
            </div>

            <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-800">
                    {["Church", "Admin / Pastor", "Classes", "Teachers", "Students", "Joined", ""].map((h, i) => (
                      <th key={i} className="text-left px-5 py-3 text-xs font-black text-slate-500 uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {churches.length === 0 ? (
                    <tr><td colSpan={7} className="py-12 text-center text-slate-600 text-sm">No churches registered yet.</td></tr>
                  ) : churches.map((ch: any) => (
                    <tr key={ch.id} className="hover:bg-slate-800 transition">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 bg-indigo-600 rounded-xl flex items-center justify-center text-white font-black text-sm flex-shrink-0">
                            {ch.name?.[0]?.toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="text-white font-bold text-sm">{ch.name}</p>
                            {/* Slug + subdomain link — only rendered when GET /superadmin/data/churches includes `slug` */}
                            {ch.slug && (
                              <a href={churchUrl(ch.slug)} target="_blank" rel="noopener noreferrer"
                                className="text-indigo-400 hover:text-indigo-300 text-xs font-mono truncate block">
                                {ch.slug}.thegrowingdisciples.com ↗
                              </a>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-slate-300 text-sm font-semibold">{ch.admin_name ?? "—"}</p>
                        <p className="text-slate-500 text-xs">{ch.admin_email ?? "—"}</p>
                      </td>
                      <td className="px-5 py-4"><span className="text-white font-black text-base">{ch.class_count ?? 0}</span></td>
                      <td className="px-5 py-4"><span className="text-white font-black text-base">{ch.teacher_count ?? 0}</span></td>
                      <td className="px-5 py-4"><span className="text-white font-black text-base">{ch.student_count ?? 0}</span></td>
                      <td className="px-5 py-4 text-slate-500 text-xs">{ch.created_at?.split("T")[0] ?? ch.created_at?.split(" ")[0]}</td>
                      <td className="px-5 py-4 text-right">
                        <button
                          onClick={async () => {
                            if (!confirm(`Delete "${ch.name}" and ALL its data (teachers, students, classes)? This cannot be undone.`)) return;
                            const r = await saFetch(`/superadmin/data/churches/${ch.id}`, { method: "DELETE" });
                            if (r.ok) { setSaveFeedback(`"${ch.name}" deleted`); setTimeout(() => setSaveFeedback(""), 3000); fetchChurches(); }
                            else { const d = await r.json().catch(() => ({})); setSaveFeedback(`Delete failed — ${d.error ?? r.status}`); setTimeout(() => setSaveFeedback(""), 4000); }
                          }}
                          className="text-xs font-bold text-red-400 hover:text-red-300 border border-red-800 hover:border-red-600 px-3 py-1.5 rounded-lg transition">
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── RESET REQUESTS ── */}
        {tab === "resets" && (
          <div>
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-white font-black text-xl">Password Reset Requests</h2>
                <p className="text-slate-400 text-sm mt-0.5">
                  Verify the person's identity, then copy and share the link via a trusted channel (WhatsApp, phone, etc).
                </p>
              </div>
              <button onClick={fetchResetRequests}
                className="text-xs font-bold text-slate-400 hover:text-white bg-slate-800 px-3 py-2 rounded-xl transition">
                ↻ Refresh
              </button>
            </div>

            {copiedReset && (
              <div className="bg-green-900 bg-opacity-40 border border-green-700 rounded-xl px-4 py-3 mb-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-green-400 text-xs font-black mb-0.5">✓ Link copied — share it securely with the user</p>
                  <p className="text-green-300 text-xs font-mono break-all opacity-70">{copiedReset}</p>
                </div>
                <button onClick={() => setCopiedReset("")} className="text-green-400 text-sm flex-shrink-0">✕</button>
              </div>
            )}

            <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden">
              {resetRequests.length === 0 ? (
                <div className="py-12 text-center">
                  <p className="text-4xl mb-3">🔑</p>
                  <p className="text-slate-400 text-sm font-semibold">No pending reset requests</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-800">
                  {resetRequests.map((r: any) => {
                    const resetUrl = `${typeof window !== "undefined" ? window.location.origin : "https://thegrowingdisciples.com"}/reset-password?token=${r.token}`;
                    const expiresIn = Math.max(0, Math.round((r.expires_at - Date.now() / 1000) / 60));
                    return (
                      <div key={r.id} className="px-6 py-4 flex items-start gap-4">
                        <div className="w-10 h-10 bg-amber-600 rounded-xl flex items-center justify-center text-white font-black text-base flex-shrink-0">
                          {r.teacher_name?.[0]?.toUpperCase() ?? "?"}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-white font-bold text-sm">{r.teacher_name}</p>
                            <span className={`text-xs font-black px-2 py-0.5 rounded-full ${r.role === "admin" ? "bg-amber-900 text-amber-400" : "bg-slate-700 text-slate-300"}`}>
                              {r.role === "admin" ? "Church Admin" : "Teacher"}
                            </span>
                          </div>
                          <p className="text-slate-400 text-xs">{r.teacher_email}</p>
                          <p className="text-slate-500 text-xs mt-0.5">{r.church_name} · Expires in {expiresIn} min</p>
                        </div>
                        <button
                          onClick={() => {
                            navigator.clipboard.writeText(resetUrl).catch(() => {});
                            setCopiedReset(resetUrl);
                          }}
                          className="flex-shrink-0 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs px-4 py-2 rounded-xl transition">
                          📋 Copy Link
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <p className="text-slate-600 text-xs mt-4 text-center">
              🔒 These links are only visible here. Never shared publicly. Links expire after 1 hour.
            </p>
          </div>
        )}

        {/* ── LESSONS ── */}
        {tab === "lessons" && (
          <div>
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-white font-black text-xl">Lesson Content</h2>
                <p className="text-slate-400 text-sm mt-0.5">Click any cell to edit. Video URLs are highlighted in yellow.</p>
              </div>
              <button onClick={() => { setShowAddWeek(true); setWfErr(""); }}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-black text-sm px-4 py-2 rounded-xl transition">
                + New Week
              </button>
            </div>

            <div className="space-y-4">
              {weeks.map((week: any) => (
                <div key={week.id} className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden">
                  <div className="bg-slate-800 px-5 py-3 flex items-center gap-3">
                    <div className="w-8 h-8 bg-indigo-600 rounded-xl flex items-center justify-center text-white font-black text-sm flex-shrink-0">
                      {week.id}
                    </div>
                    <div>
                      <p className="text-white font-black text-sm">{week.title}</p>
                      <p className="text-slate-500 text-xs">{week.theme}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-slate-800">
                    {AGE_GROUPS.map((ag) => {
                      const lesson = lessons.find((l: any) => l.week_id === week.id && l.age_group === ag);
                      const hasVideo = !!lesson?.youtube_url;
                      return (
                        <button key={ag} onClick={() => lesson && openEditor(week.id, ag)}
                          className="flex flex-col items-start p-4 hover:bg-slate-800 transition text-left group">
                          <Badge label={`Ages ${ag}`} color={AGE_COLORS[ag]} />
                          <div className="mt-3 flex items-center gap-2">
                            <span className={`text-xs font-bold ${hasVideo ? "text-yellow-400" : "text-slate-600"}`}>
                              {hasVideo ? "🎬 Video set" : "📺 No video"}
                            </span>
                          </div>
                          {lesson?.memory_verse_ref && (
                            <p className="text-slate-500 text-xs mt-1 truncate w-full">{lesson.memory_verse_ref}</p>
                          )}
                          <span className="mt-2 text-indigo-500 text-xs font-bold opacity-0 group-hover:opacity-100 transition">Edit →</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── SUPER ADMINS ── */}
        {tab === "admins" && (
          <div>
            <div className="flex items-center justify-between mb-5 gap-3">
              <div>
                <h2 className="text-white font-black text-xl">Super Admins</h2>
                <p className="text-slate-400 text-sm mt-0.5">Everyone listed here has full, equal access to this panel.</p>
              </div>
              <div className="flex gap-2 flex-shrink-0">
                <button onClick={fetchAdmins}
                  className="text-xs font-bold text-slate-400 hover:text-white bg-slate-800 px-3 py-2 rounded-xl transition">
                  ↻ Refresh
                </button>
                <button onClick={() => { setShowAddAdmin(true); setAfErr(""); }}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-black text-sm px-4 py-2 rounded-xl transition">
                  + Add super admin
                </button>
              </div>
            </div>

            <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-800">
                    {["Name", "Email", "Added", ""].map((h, i) => (
                      <th key={i} className="text-left px-5 py-3 text-xs font-black text-slate-500 uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {admins.length === 0 ? (
                    <tr><td colSpan={4} className="py-12 text-center text-slate-600 text-sm">Loading…</td></tr>
                  ) : admins.map((a) => {
                    const onlyOne = admins.length <= 1;
                    return (
                      <tr key={a.id} className="hover:bg-slate-800 transition">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 bg-indigo-600 rounded-xl flex items-center justify-center text-white font-black text-sm flex-shrink-0">
                              {a.name?.[0]?.toUpperCase() ?? "?"}
                            </div>
                            <p className="text-white font-bold text-sm">{a.name}</p>
                            {a.isYou && <Badge label="You" color="bg-indigo-700" />}
                          </div>
                        </td>
                        <td className="px-5 py-4 text-slate-300 text-sm">{a.email}</td>
                        <td className="px-5 py-4 text-slate-500 text-xs">{a.createdAt?.split("T")[0]?.split(" ")[0]}</td>
                        <td className="px-5 py-4 text-right">
                          {!a.isYou && (
                            <button
                              onClick={() => removeAdmin(a)}
                              disabled={onlyOne}
                              title={onlyOne ? "At least one super admin must remain" : `Remove ${a.name}`}
                              className="text-xs font-bold text-red-400 hover:text-red-300 border border-red-800 hover:border-red-600 disabled:opacity-40 disabled:cursor-not-allowed px-3 py-1.5 rounded-lg transition">
                              Remove
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <p className="text-slate-600 text-xs mt-4 text-center">
              🔒 You can't remove your own account. A removed super admin is signed out immediately.
            </p>
          </div>
        )}

        {/* ── SETTINGS ── */}
        {tab === "settings" && (
          <div className="max-w-lg">
            <div className="mb-5">
              <h2 className="text-white font-black text-xl">Account Settings</h2>
              <p className="text-slate-400 text-sm mt-0.5">Update your super admin email, name or password.</p>
            </div>

            <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden">
              <div className="bg-slate-800 px-6 py-3">
                <p className="text-slate-300 text-xs font-black uppercase tracking-widest">Profile</p>
              </div>
              <form onSubmit={saveProfile} className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase tracking-wider">Name</label>
                    <input value={pf.name} onChange={e => setPf(f => ({...f, name: e.target.value}))}
                      placeholder="Admin name"
                      className="w-full bg-slate-800 border border-slate-600 focus:border-indigo-500 rounded-xl px-4 py-3 text-sm text-slate-100 outline-none transition" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase tracking-wider">Email</label>
                    <input type="email" value={pf.email} onChange={e => setPf(f => ({...f, email: e.target.value}))}
                      placeholder="admin@email.com"
                      className="w-full bg-slate-800 border border-slate-600 focus:border-indigo-500 rounded-xl px-4 py-3 text-sm text-slate-100 outline-none transition" />
                  </div>
                </div>

                <div className="border-t border-slate-700 pt-4">
                  <p className="text-xs font-black text-slate-500 uppercase tracking-widest mb-3">Change Password (optional)</p>
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase tracking-wider">Current Password</label>
                      <input type="password" value={pf.currentPassword} onChange={e => setPf(f => ({...f, currentPassword: e.target.value}))}
                        placeholder="Required only if changing password"
                        className="w-full bg-slate-800 border border-slate-600 focus:border-indigo-500 rounded-xl px-4 py-3 text-sm text-slate-100 outline-none transition" />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase tracking-wider">New Password</label>
                        <input type="password" value={pf.newPassword} onChange={e => setPf(f => ({...f, newPassword: e.target.value}))}
                          placeholder="Min 8 characters"
                          className="w-full bg-slate-800 border border-slate-600 focus:border-indigo-500 rounded-xl px-4 py-3 text-sm text-slate-100 outline-none transition" />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase tracking-wider">Confirm</label>
                        <input type="password" value={pf.confirmPassword} onChange={e => setPf(f => ({...f, confirmPassword: e.target.value}))}
                          placeholder="Repeat new password"
                          className="w-full bg-slate-800 border border-slate-600 focus:border-indigo-500 rounded-xl px-4 py-3 text-sm text-slate-100 outline-none transition" />
                      </div>
                    </div>
                  </div>
                </div>

                {pfErr && <p className="text-red-400 text-sm bg-red-900 bg-opacity-30 rounded-xl px-4 py-3">{pfErr}</p>}
                {pfOk  && <p className="text-green-400 text-sm bg-green-900 bg-opacity-30 rounded-xl px-4 py-3 font-bold">{pfOk}</p>}

                <button type="submit" disabled={pfLoading}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-black py-3 rounded-xl text-sm transition">
                  {pfLoading ? "Saving…" : "Save Changes"}
                </button>
              </form>
            </div>
          </div>
        )}
      </main>

      {/* Add Week modal */}
      {showAddWeek && (
        <div className="fixed inset-0 bg-black bg-opacity-70 z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 rounded-2xl shadow-2xl w-full max-w-md border border-slate-700">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-700">
              <h2 className="text-white font-black text-lg">Add New Week</h2>
              <button onClick={() => setShowAddWeek(false)} className="text-slate-500 hover:text-white text-xl font-bold">✕</button>
            </div>
            <form onSubmit={addWeek} className="p-6 space-y-4">
              <p className="text-slate-400 text-xs bg-slate-800 rounded-xl px-4 py-3">
                Creates the week + placeholder lessons for all 4 age groups. Edit lesson content afterwards.
              </p>
              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase tracking-wider">Week Title</label>
                <input value={wf.title} onChange={(e) => setWf(f => ({...f, title: e.target.value}))}
                  placeholder="e.g. God's Love Never Fails" required
                  className="w-full bg-slate-800 border border-slate-600 focus:border-indigo-500 rounded-xl px-4 py-3 text-sm text-slate-100 outline-none transition" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase tracking-wider">Theme / Scripture Reference</label>
                <input value={wf.theme} onChange={(e) => setWf(f => ({...f, theme: e.target.value}))}
                  placeholder="e.g. Romans 8:38-39" required
                  className="w-full bg-slate-800 border border-slate-600 focus:border-indigo-500 rounded-xl px-4 py-3 text-sm text-slate-100 outline-none transition" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase tracking-wider">Big Truth (optional)</label>
                <input value={wf.bigTruth} onChange={(e) => setWf(f => ({...f, bigTruth: e.target.value}))}
                  placeholder="God's love is unconditional and eternal"
                  className="w-full bg-slate-800 border border-slate-600 focus:border-indigo-500 rounded-xl px-4 py-3 text-sm text-slate-100 outline-none transition" />
              </div>
              {wfErr && <p className="text-red-400 text-sm bg-red-900 bg-opacity-30 rounded-xl px-4 py-2">{wfErr}</p>}
              <div className="flex gap-3 pt-1">
                <button type="button" onClick={() => setShowAddWeek(false)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-600 text-sm font-bold text-slate-400 hover:text-white transition">
                  Cancel
                </button>
                <button type="submit" disabled={wfLoading}
                  className="flex-1 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-black py-2.5 rounded-xl text-sm transition">
                  {wfLoading ? "Creating…" : "Create Week"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add super admin modal */}
      {showAddAdmin && (
        <div className="fixed inset-0 bg-black bg-opacity-70 z-50 flex items-center justify-center p-4">
          <div role="dialog" aria-modal="true" aria-label="Add super admin" className="bg-slate-900 rounded-2xl shadow-2xl w-full max-w-md border border-slate-700">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-700">
              <h2 className="text-white font-black text-lg">Add Super Admin</h2>
              <button onClick={() => setShowAddAdmin(false)} aria-label="Close" className="text-slate-500 hover:text-white text-xl font-bold">✕</button>
            </div>
            <form onSubmit={addAdmin} className="p-6 space-y-4">
              <p className="text-slate-400 text-xs bg-slate-800 rounded-xl px-4 py-3">
                The new super admin gets full, equal access to this panel — including adding and removing other super admins.
              </p>
              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase tracking-wider">Name</label>
                <input value={af.name} onChange={(e) => setAf(f => ({...f, name: e.target.value}))}
                  placeholder="Full name" required
                  className="w-full bg-slate-800 border border-slate-600 focus:border-indigo-500 rounded-xl px-4 py-3 text-sm text-slate-100 outline-none transition" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase tracking-wider">Email</label>
                <input type="email" value={af.email} onChange={(e) => setAf(f => ({...f, email: e.target.value}))}
                  placeholder="name@email.com" required
                  className="w-full bg-slate-800 border border-slate-600 focus:border-indigo-500 rounded-xl px-4 py-3 text-sm text-slate-100 outline-none transition" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase tracking-wider">Temporary Password</label>
                <input type="text" value={af.password} onChange={(e) => setAf(f => ({...f, password: e.target.value}))}
                  placeholder="Min 8 characters" required minLength={8} autoComplete="off" spellCheck={false}
                  className="w-full bg-slate-800 border border-slate-600 focus:border-indigo-500 rounded-xl px-4 py-3 text-sm text-slate-100 font-mono outline-none transition" />
                <p className="text-xs text-slate-500 mt-1.5">Share it privately; they can change it in Profile after signing in.</p>
              </div>
              {afErr && <p className="text-red-400 text-sm bg-red-900 bg-opacity-30 rounded-xl px-4 py-2">{afErr}</p>}
              <div className="flex gap-3 pt-1">
                <button type="button" onClick={() => setShowAddAdmin(false)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-600 text-sm font-bold text-slate-400 hover:text-white transition">
                  Cancel
                </button>
                <button type="submit" disabled={afLoading}
                  className="flex-1 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-black py-2.5 rounded-xl text-sm transition">
                  {afLoading ? "Adding…" : "Add Super Admin"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Lesson editor modal */}
      {editLesson && (
        <LessonEditor
          lesson={editLesson}
          weekTitle={editWeekTitle}
          onClose={() => setEditLesson(null)}
          onSave={saveLesson}
        />
      )}
    </div>
  );
}
