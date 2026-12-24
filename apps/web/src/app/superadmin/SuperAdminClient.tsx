"use client";
import { useEffect, useState } from "react";
import { LessonVideoField, isYoutubeLink, VideoMode } from "./LessonVideoField";
import { churchUrl, churchHostLabel, rootUrl } from "@/lib/subdomain";
import { AppShell, NavItem, initialsOf } from "@/components/shell/AppShell";
import { LogoLockup } from "@/components/brand/Logo";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";
import { AgeBadge, Badge } from "@/components/ui/Badge";
import { Notice } from "@/components/ui/Notice";
import { Modal } from "@/components/ui/Modal";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { Table, Th, Td, TableScroll } from "@/components/ui/Table";
import { ageBorderTop } from "@/components/ui/ageStyles";
import {
  IconChurch, IconBook, IconKey, IconTeam, IconGear, IconPlus, IconLink, IconLock, IconPlay, IconTrash,
} from "@/components/icons";

const AGE_GROUPS = ["0-4", "5-9", "10-12", "13-19"];

type Tab = "churches" | "lessons" | "resets" | "admins" | "settings";

/* Workbook section schema (mirrors WorkbookSection in @kss/types) — used to validate the editor's JSON. */
const WORKBOOK_KINDS = ["trace", "match", "draw", "colour", "fill", "checklist", "prayer", "reflect", "write"];
const WORKBOOK_REQUIRED: Record<string, [string, "string" | "array"][]> = {
  trace: [], match: [["pairs", "array"]], draw: [["prompt", "string"]], colour: [["prompt", "string"]],
  fill: [["sentences", "array"]], checklist: [["items", "array"]], prayer: [["text", "string"]],
  reflect: [["questions", "array"]], write: [["prompt", "string"]],
};

const MUTED = "text-[#6B5E85]";

/* ─── Lesson editor modal ─── */
function LessonEditor({
  lesson, weekTitle, onClose, onSave, onVideoChange, getToken, onExpired,
}: {
  lesson: any; weekTitle: string; onClose: () => void; onSave: (data: any) => Promise<void>;
  onVideoChange: () => void; getToken: () => string; onExpired: () => void;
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
  const [videoPath, setVideoPath] = useState<string | null>(lesson.video_path ?? null);
  const [videoMode, setVideoMode] = useState<VideoMode>(!lesson.video_path && lesson.youtube_url ? "youtube" : "upload");
  const [linkError, setLinkError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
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

  function handleClose() {
    if (uploading && !window.confirm("The video is still uploading. Close and cancel the upload?")) return;
    onClose();
  }

  async function handleSave() {
    const link = form.youtube_url.trim();
    if (videoMode === "youtube" && link && !isYoutubeLink(link)) {
      setLinkError("That doesn't look like a YouTube video link.");
      setActiveTab("video");
      return;
    }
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
    try {
      await onSave({
        // Only touch the link when it is the chosen source; uploads save themselves.
        ...(videoMode === "youtube" ? { youtube_url: link || null } : {}),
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
    } finally {
      setSaving(false);
    }
  }

  const tabs: [typeof activeTab, string][] = [["video", "Video"], ["content", "Content"], ["workbook", "Workbook"], ["extra", "Extras"]];

  return (
    <Modal
      open
      onClose={handleClose}
      size="lg"
      eyebrow={weekTitle}
      title={<span className="inline-flex items-center gap-2 flex-wrap">Edit lesson <AgeBadge value={lesson.age_group} /></span>}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className={`text-xs font-semibold ${MUTED}`}>Text and links go live when you press Save changes.</p>
          <div className="flex gap-2 ml-auto">
            <Button variant="ghost" onClick={handleClose}>Cancel</Button>
            <Button onClick={handleSave} loading={saving} disabled={uploading}>Save changes</Button>
          </div>
        </div>
      }
    >
      {/* Section switcher (scrolls sideways on narrow screens) */}
      <div role="tablist" aria-label="Lesson fields" className="flex gap-1 bg-ld-primary-soft rounded-ld-sm p-1 overflow-x-auto -mt-1 mb-4">
        {tabs.map(([t, label]) => {
          const on = activeTab === t;
          return (
            <button key={t} type="button" role="tab" aria-selected={on} onClick={() => setActiveTab(t)}
              className={`flex-1 min-w-max px-3 py-1.5 rounded-[9px] text-[13px] font-display font-semibold whitespace-nowrap transition focus:outline-none focus-visible:ring-2 focus-visible:ring-ld-primary/50
                ${on ? "bg-ld-primary text-white shadow" : "text-ld-primary hover:bg-white/60"}`}>
              {label}
            </button>
          );
        })}
      </div>

      <div className="space-y-4">
        {/* Stays mounted so a running upload survives switching sections */}
        <div hidden={activeTab !== "video"} className="space-y-4">
            <LessonVideoField
              mode={videoMode} onMode={(m) => { setVideoMode(m); setLinkError(null); }}
              link={form.youtube_url} onLink={(v) => { setLinkError(null); setForm(f => ({ ...f, youtube_url: v })); }} linkError={linkError}
              videoPath={videoPath}
              onVideoPath={(path) => { setVideoPath(path); if (path) setForm(f => ({ ...f, youtube_url: "" })); onVideoChange(); }}
              uploadUrl={`${process.env.NEXT_PUBLIC_API_URL}/superadmin/data/lessons/${lesson.week_id}/${encodeURIComponent(lesson.age_group)}/video`}
              getToken={getToken} onExpired={onExpired} onBusy={setUploading}
            />
            <Textarea label="Video description" value={form.video_description} onChange={set("video_description")} rows={3}
              placeholder="Short description shown below the video..." />
            <Textarea label="Think about it (one question per line)" value={form.think_about_it} onChange={set("think_about_it")} rows={4}
              placeholder="What did you learn from the video?" />
        </div>

        {activeTab === "content" && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <Input label="Memory verse" value={form.memory_verse} onChange={set("memory_verse")} />
              </div>
              <Input label="Reference" value={form.memory_verse_ref} onChange={set("memory_verse_ref")} placeholder="John 3:16" />
            </div>
            <Textarea label="Introduction" value={form.intro} onChange={set("intro")} rows={3} />
            <Textarea label="Bible teaching points (one per line)" value={form.bible_teaching} onChange={set("bible_teaching")} rows={4}
              placeholder={"God loves us\nJesus died for us\nWe can trust God"} />
            <Textarea label="Key points (one per line)" value={form.key_points} onChange={set("key_points")} rows={3} />
            <Textarea label="Life application" value={form.life_application} onChange={set("life_application")} rows={3} />
          </>
        )}

        {activeTab === "workbook" && (
          <>
            <Input label="Activity title" value={form.workbook_activity} onChange={set("workbook_activity")} />
            <Textarea label="Activity prompt / instructions" value={form.workbook_prompt} onChange={set("workbook_prompt")} rows={3} />
            <Textarea label="Prayer guide" value={form.workbook_prayerGuide} onChange={set("workbook_prayerGuide")} rows={3} />
            <div>
              <Textarea label="Workbook sections (JSON)" value={form.workbook_sections}
                onChange={(e) => { setSectionsError(null); set("workbook_sections")(e); }}
                rows={12} spellCheck={false}
                aria-invalid={sectionsError ? true : undefined}
                placeholder={'[\n  { "kind": "draw", "title": "Draw", "prompt": "Draw a time you obeyed." },\n  { "kind": "prayer", "text": "Dear God, ..." }\n]'}
                className={`font-mono text-xs ${sectionsError ? "!border-red-400" : ""}`} />
              {sectionsError
                ? <p role="alert" className="text-xs text-red-600 mt-1.5 font-semibold">{sectionsError}</p>
                : <p className={`text-xs font-semibold mt-1.5 ${MUTED}`}>
                    Array of sections rendered on the workbook page, in order. Kinds: {WORKBOOK_KINDS.join(", ")}.
                    Leave empty to use the age-group default built from the fields above.
                  </p>}
            </div>
            <Input label="Activity note (shown in the teaching outline)" value={form.activity_note} onChange={set("activity_note")} />
          </>
        )}

        {activeTab === "extra" && (
          <>
            <Textarea label="Confession" value={form.confession} onChange={set("confession")} rows={2} />
            <Textarea label="Closing prayer" value={form.closing_prayer} onChange={set("closing_prayer")} rows={3} />
            <Input label="Song title" value={form.song_title} onChange={set("song_title")} placeholder="Leave blank if no song" />
            <Textarea label="Song lyrics (use parentheses for chorus lines)" value={form.song_lyrics} onChange={set("song_lyrics")} rows={8}
              placeholder={"(Chorus)\nGod is good\nAll the time"} />
          </>
        )}
      </div>
    </Modal>
  );
}

/* ─── Main super admin client ─── */
export default function SuperAdminClient() {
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
  const [adminsLoaded, setAdminsLoaded] = useState(false);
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
  const [feedback, setFeedback] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const tok = () => localStorage.getItem("kss_sa_token") ?? "";

  function flash(text: string, kind: "ok" | "err" = "ok") {
    setFeedback({ kind, text });
    setTimeout(() => setFeedback(f => (f?.text === text ? null : f)), kind === "ok" ? 3000 : 5000);
  }

  function logout(message?: string) {
    localStorage.removeItem("kss_sa_token");
    setAuthed(false);
    setPf({ name: "", email: "", currentPassword: "", newPassword: "", confirmPassword: "" });
    setAdmins([]); setAdminsLoaded(false);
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
      let msg = "Session expired. Please sign in again.";
      try { const d = await r.clone().json(); if (d?.error) msg = `${d.error}. Please sign in again.`; } catch {}
      logout(msg);
    }
    return r;
  }

  useEffect(() => {
    const t = localStorage.getItem("kss_sa_token");
    if (t) {
      try {
        const p = JSON.parse(atob(t.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function fetchResetRequests() {
    const r = await saFetch(`/superadmin/data/reset-requests`);
    if (r.ok) setResetRequests(await r.json());
  }

  /**
   * Loads the super admin list. The entry with `isYou` also fills the Settings profile when it is
   * empty, so Name / Email show after a reload (a restored token carries no name).
   */
  async function fetchAdmins() {
    try {
      const r = await saFetch(`/superadmin/data/admins`);
      if (!r.ok) return;
      const list: typeof admins = await r.json();
      setAdmins(Array.isArray(list) ? list : []);
      const you = Array.isArray(list) ? list.find(a => a.isYou) : undefined;
      if (you) setPf(f => ({ ...f, name: f.name || you.name || "", email: f.email || you.email || "" }));
    } catch { /* network error: keep what we have */ }
    finally { setAdminsLoaded(true); }
  }

  useEffect(() => {
    if (!authed) return;
    fetchChurches(); fetchLessons(); fetchResetRequests(); fetchAdmins();
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
      setLoginErr("Network error. Check your connection.");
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
        if (r.status === 403 && /not enabled/i.test(msg)) { setSetupErr("Setup is not enabled on this server. Set the SETUP_SECRET on the API (wrangler secret) and try again."); return; }
        if (r.status === 429) { setSetupErr("Too many attempts. Wait a minute and try again."); return; }
        setSetupErr(msg);
        return;
      }
      localStorage.setItem("kss_sa_token", d.token);
      setPf(f => ({ ...f, name: d.name ?? "", email: d.email ?? "" }));
      setSetupSecret("");
      setAuthed(true);
    } catch {
      setSetupErr("Network error. Check your connection.");
    } finally {
      setSettingUp(false);
    }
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
      fetchAdmins(); flash(`${d.name} added as super admin`);
    } catch { setAfErr("Network error"); }
    finally { setAfLoading(false); }
  }

  async function removeAdmin(a: { id: string; name: string; email: string }) {
    if (!confirm(`Remove ${a.name} (${a.email}) as a super admin? They will be signed out immediately.`)) return;
    try {
      const r = await saFetch(`/superadmin/data/admins/${encodeURIComponent(a.id)}`, { method: "DELETE" });
      if (r.ok) flash(`${a.name} removed`);
      else if (r.status !== 401) {
        const d = await r.json().catch(() => ({}));
        flash(`Remove failed: ${d.error ?? r.status}`, "err");
      }
    } catch {
      flash("Remove failed: network error", "err");
    }
    fetchAdmins();
  }

  async function deleteChurch(ch: any) {
    if (!confirm(`Delete "${ch.name}" and ALL its data (teachers, students, classes)? This cannot be undone.`)) return;
    try {
      const r = await saFetch(`/superadmin/data/churches/${ch.id}`, { method: "DELETE" });
      if (r.ok) { flash(`"${ch.name}" deleted`); fetchChurches(); }
      else if (r.status !== 401) { const d = await r.json().catch(() => ({})); flash(`Delete failed: ${d.error ?? r.status}`, "err"); }
    } catch { flash("Delete failed: network error", "err"); }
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
    setEditWeekTitle(week ? `Week ${weekId} · ${week.title}` : `Week ${weekId}`);
    setEditLesson(data);
  }

  async function saveLesson(data: any) {
    try {
      const r = await saFetch(`/superadmin/data/lessons/${editLesson.week_id}/${encodeURIComponent(editLesson.age_group)}`, {
        method: "PUT",
        body: JSON.stringify(data),
      });
      if (r.ok) {
        flash("Lesson saved");
        setEditLesson(null);
        fetchLessons();
      } else if (r.status !== 401) {
        const d = await r.json().catch(() => ({}));
        flash(`Save failed: ${d.error ?? r.status}`, "err");
      }
    } catch {
      flash("Save failed: network error", "err");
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
      fetchLessons(); flash(`Week ${d.weekId} created`);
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
      setPfOk("Profile updated.");
      setPf(f => ({ ...f, name: d.name ?? f.name, email: d.email ?? f.email, currentPassword: "", newPassword: "", confirmPassword: "" }));
      setTimeout(() => setPfOk(""), 3000);
    } catch { setPfErr("Network error"); }
    finally { setPfLoading(false); }
  }

  /* ── Not logged in ── */
  if (!authed) {
    return (
      <main className="min-h-screen bg-ld-bg text-ld-text font-body flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <div className="text-center mb-6">
            <LogoLockup className="h-14 w-auto mx-auto" />
            <p className={`text-sm font-bold mt-2 ${MUTED}`}>Super admin portal</p>
          </div>

          <Card padding={false} className="overflow-hidden">
            <div className="bg-ld-primary px-5 py-3 flex items-center gap-2 text-white">
              <IconLock className="w-4 h-4" />
              <h1 className="font-display font-semibold text-[15px]">{setupMode ? "First-time setup" : "Admin sign in"}</h1>
            </div>

            <div className="p-5">
              {setupMode ? (
                <form onSubmit={doSetup} className="space-y-3">
                  <Notice kind="info">
                    No super admin exists yet. Create the first one. You will need the setup secret
                    (<code className="font-mono">SETUP_SECRET</code>) configured on the API.
                  </Notice>
                  <Input label="Your name" value={setupName} onChange={e => setSetupName(e.target.value)} placeholder="Admin name" required autoComplete="name" />
                  <Input label="Email" type="email" value={setupEmail} onChange={e => setSetupEmail(e.target.value)} placeholder="you@example.com" required autoComplete="email" />
                  <Input label="Password (min 8 characters)" type="password" value={setupPass} onChange={e => setSetupPass(e.target.value)} placeholder="••••••••" required minLength={8} autoComplete="new-password" />
                  <Input label="Setup secret" type="password" value={setupSecret} onChange={e => setSetupSecret(e.target.value)} placeholder="Value of SETUP_SECRET on the API" required autoComplete="off" />
                  {setupErr && <Notice kind="err">{setupErr}</Notice>}
                  <Button type="submit" size="lg" loading={settingUp} className="w-full">Create super admin</Button>
                </form>
              ) : (
                <form onSubmit={doLogin} className="space-y-3">
                  <Input label="Email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" required autoComplete="email" />
                  <Input label="Password" type="password" value={pass} onChange={e => setPass(e.target.value)} placeholder="••••••••" required autoComplete="current-password" />
                  {loginErr && <Notice kind="err">{loginErr}</Notice>}
                  <Button type="submit" size="lg" loading={loggingIn} className="w-full">Sign in</Button>
                </form>
              )}
            </div>
          </Card>
          <p className={`text-center text-xs font-semibold mt-5 ${MUTED}`}>The Growing Disciples platform admin</p>
        </div>
      </main>
    );
  }

  /* ── Dashboard ── */
  function navigate(t: Tab) {
    setTab(t);
    if (t === "resets") fetchResetRequests();
    if (t === "admins") fetchAdmins();
  }

  const nav: NavItem<Tab>[] = [
    { id: "churches", label: "Churches", icon: <IconChurch />, badge: churches.length || undefined },
    { id: "lessons",  label: "Lessons",  icon: <IconBook /> },
    { id: "resets",   label: "Resets",   icon: <IconKey />, badge: resetRequests.length || undefined },
    { id: "admins",   label: "Admins",   icon: <IconTeam /> },
    { id: "settings", label: "Settings", icon: <IconGear /> },
  ];

  return (
    <AppShell
      nav={nav}
      active={tab}
      onNavigate={navigate}
      church="Platform"
      role="Super admin"
      userName={pf.name || null}
      userEmail={pf.email || null}
      onSignOut={() => logout()}
    >
      <div className="space-y-4">
        {feedback && (
          <Notice kind={feedback.kind} onClose={() => setFeedback(null)}>{feedback.text}</Notice>
        )}

        {/* ── CHURCHES ── */}
        {tab === "churches" && (
          <>
            <PageHeader
              title="Registered churches"
              subtitle={`${churches.length} church${churches.length === 1 ? "" : "es"} using The Growing Disciples`}
              actions={<Button variant="secondary" size="sm" onClick={fetchChurches}>Refresh</Button>}
            />
            {churches.length === 0 ? (
              <EmptyState mascot="10-12" title="No churches registered yet" />
            ) : (
              <Card padding={false}>
                <TableScroll>
                  <Table className="min-w-[720px]">
                    <thead>
                      <tr>
                        <Th className="pl-4 md:pl-5">Church</Th>
                        <Th>Admin / pastor</Th>
                        <Th className="text-center">Classes</Th>
                        <Th className="text-center">Teachers</Th>
                        <Th className="text-center">Students</Th>
                        <Th>Joined</Th>
                        <Th className="pr-4 md:pr-5"><span className="sr-only">Actions</span></Th>
                      </tr>
                    </thead>
                    <tbody>
                      {churches.map((ch: any) => (
                        <tr key={ch.id} className="hover:bg-ld-bg/60">
                          <Td className="pl-4 md:pl-5">
                            <div className="flex items-center gap-3">
                              <span aria-hidden="true" className="w-9 h-9 rounded-ld-sm bg-ld-primary-soft text-ld-primary grid place-items-center font-extrabold text-sm flex-none">
                                {initialsOf(ch.name, "?")}
                              </span>
                              <div className="min-w-0">
                                <p className="font-extrabold text-ld-text">{ch.name}</p>
                                {ch.slug && (
                                  <a href={churchUrl(ch.slug)} target="_blank" rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-xs font-bold text-ld-primary hover:underline rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-ld-primary/50">
                                    <IconLink className="w-3 h-3" />{churchHostLabel(ch.slug)}
                                    <span className="sr-only"> (opens in a new tab)</span>
                                  </a>
                                )}
                              </div>
                            </div>
                          </Td>
                          <Td>
                            <p className="font-bold">{ch.admin_name ?? "—"}</p>
                            <p className={`text-xs font-semibold ${MUTED}`}>{ch.admin_email ?? "—"}</p>
                          </Td>
                          <Td className="text-center font-display font-semibold text-base">{ch.class_count ?? 0}</Td>
                          <Td className="text-center font-display font-semibold text-base">{ch.teacher_count ?? 0}</Td>
                          <Td className="text-center font-display font-semibold text-base">{ch.student_count ?? 0}</Td>
                          <Td className={`text-xs font-semibold whitespace-nowrap ${MUTED}`}>{ch.created_at?.split("T")[0]?.split(" ")[0]}</Td>
                          <Td className="pr-4 md:pr-5 text-right">
                            <Button variant="ghost" size="sm" className="!text-red-700 hover:!bg-red-50" onClick={() => deleteChurch(ch)}>
                              <IconTrash className="w-3.5 h-3.5" /> Delete
                            </Button>
                          </Td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </TableScroll>
              </Card>
            )}
          </>
        )}

        {/* ── RESET REQUESTS ── */}
        {tab === "resets" && (
          <>
            <PageHeader
              title="Password reset requests"
              subtitle="Verify the person's identity, then copy the link and share it through a trusted channel (WhatsApp, phone, etc.)."
              actions={<Button variant="secondary" size="sm" onClick={fetchResetRequests}>Refresh</Button>}
            />

            {copiedReset && (
              <Notice kind="ok" onClose={() => setCopiedReset("")}>
                <p className="font-extrabold">Link copied. Share it securely with the user.</p>
                <p className="text-xs font-mono break-all opacity-80 mt-0.5">{copiedReset}</p>
              </Notice>
            )}

            {resetRequests.length === 0 ? (
              <EmptyState icon={<span className="w-14 h-14 rounded-full bg-ld-primary-soft text-ld-primary grid place-items-center"><IconKey className="w-7 h-7" /></span>} title="No pending reset requests" />
            ) : (
              <Card padding={false}>
                <ul className="divide-y divide-ld-text/[.07]">
                  {resetRequests.map((r: any) => {
                    const resetUrl = `${rootUrl("/reset-password")}?token=${encodeURIComponent(r.token)}`;
                    const expiresIn = Math.max(0, Math.round((r.expires_at - Date.now() / 1000) / 60));
                    return (
                      <li key={r.id} className="px-4 md:px-5 py-4 flex flex-wrap sm:flex-nowrap items-start gap-3">
                        <span aria-hidden="true" className="w-10 h-10 rounded-full bg-ld-accent text-ld-text grid place-items-center font-extrabold text-sm flex-none">
                          {initialsOf(r.teacher_name, "?")}
                        </span>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-extrabold">{r.teacher_name}</p>
                            <Badge color={r.role === "admin" ? "warn" : "soft"}>{r.role === "admin" ? "Church admin" : "Teacher"}</Badge>
                          </div>
                          <p className={`text-xs font-semibold break-all ${MUTED}`}>{r.teacher_email}</p>
                          <p className={`text-xs font-semibold mt-0.5 ${MUTED}`}>{r.church_name} · Expires in {expiresIn} min</p>
                        </div>
                        <Button size="sm" className="w-full sm:w-auto" onClick={() => {
                          navigator.clipboard.writeText(resetUrl).catch(() => {});
                          setCopiedReset(resetUrl);
                        }}>
                          <IconLink className="w-3.5 h-3.5" /> Copy link
                        </Button>
                      </li>
                    );
                  })}
                </ul>
              </Card>
            )}

            <p className={`text-xs font-semibold text-center ${MUTED}`}>
              These links are only visible here and are never shared publicly. Links expire after 1 hour.
            </p>
          </>
        )}

        {/* ── LESSONS ── */}
        {tab === "lessons" && (
          <>
            <PageHeader
              title="Lesson content"
              subtitle="Pick an age group in any week to edit its lesson."
              actions={<Button size="sm" onClick={() => { setShowAddWeek(true); setWfErr(""); }}><IconPlus className="w-3.5 h-3.5" /> New week</Button>}
            />

            <div className="space-y-3.5">
              {weeks.map((week: any) => (
                <Card key={week.id} padding={false} className="overflow-hidden">
                  <div className="px-4 md:px-5 py-3 flex items-center gap-3 border-b border-ld-text/[.07]">
                    <span className="w-9 h-9 rounded-ld-sm bg-ld-primary text-white grid place-items-center font-display font-bold text-[15px] flex-none">{week.id}</span>
                    <div className="min-w-0">
                      <h3 className="font-display font-semibold text-[17px] leading-tight truncate">{week.title}</h3>
                      {week.theme && <p className={`text-xs font-semibold truncate ${MUTED}`}>{week.theme}</p>}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 p-3 md:p-4">
                    {AGE_GROUPS.map((ag) => {
                      const lesson = lessons.find((l: any) => l.week_id === week.id && l.age_group === ag);
                      const hasVideo = !!(lesson?.video_path || lesson?.youtube_url);
                      return (
                        <button key={ag} type="button" disabled={!lesson} onClick={() => lesson && openEditor(week.id, ag)}
                          aria-label={`Edit week ${week.id}, ages ${ag}`}
                          className={`group text-left bg-white rounded-ld-sm border border-ld-text/10 border-t-[5px] ${ageBorderTop[ag]} p-3 transition
                            hover:shadow-ld hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0 disabled:hover:shadow-none
                            focus:outline-none focus-visible:ring-2 focus-visible:ring-ld-primary/50`}>
                          <AgeBadge value={ag} />
                          <p className={`mt-2.5 flex items-center gap-1.5 text-xs font-extrabold ${hasVideo ? "text-[#256B2A]" : MUTED}`}>
                            <IconPlay className="w-3 h-3" /> {hasVideo ? "Video set" : "No video"}
                          </p>
                          {lesson?.memory_verse_ref && (
                            <p className={`text-xs font-semibold mt-1 truncate ${MUTED}`}>{lesson.memory_verse_ref}</p>
                          )}
                          <span className="mt-2 block text-xs font-extrabold text-ld-primary opacity-70 group-hover:opacity-100">Edit →</span>
                        </button>
                      );
                    })}
                  </div>
                </Card>
              ))}
            </div>
          </>
        )}

        {/* ── SUPER ADMINS ── */}
        {tab === "admins" && (
          <>
            <PageHeader
              title="Super admins"
              subtitle="Everyone listed here has full, equal access to this panel."
              actions={<>
                <Button variant="secondary" size="sm" onClick={fetchAdmins}>Refresh</Button>
                <Button size="sm" onClick={() => { setShowAddAdmin(true); setAfErr(""); }}><IconPlus className="w-3.5 h-3.5" /> Add super admin</Button>
              </>}
            />

            <Card padding={false}>
              <TableScroll>
                <Table className="min-w-[560px]">
                  <thead>
                    <tr>
                      <Th className="pl-4 md:pl-5">Name</Th>
                      <Th>Email</Th>
                      <Th>Added</Th>
                      <Th className="pr-4 md:pr-5"><span className="sr-only">Actions</span></Th>
                    </tr>
                  </thead>
                  <tbody>
                    {admins.length === 0 ? (
                      <tr><Td colSpan={4} className={`py-10 text-center font-semibold ${MUTED}`}>{adminsLoaded ? "No super admins found." : "Loading…"}</Td></tr>
                    ) : admins.map((a) => {
                      const onlyOne = admins.length <= 1;
                      return (
                        <tr key={a.id} className="hover:bg-ld-bg/60">
                          <Td className="pl-4 md:pl-5">
                            <div className="flex items-center gap-3">
                              <span aria-hidden="true" className="w-9 h-9 rounded-full bg-ld-accent text-ld-text grid place-items-center font-extrabold text-xs flex-none">
                                {initialsOf(a.name, "?")}
                              </span>
                              <span className="font-extrabold">{a.name}</span>
                              {a.isYou && <Badge color="soft">You</Badge>}
                            </div>
                          </Td>
                          <Td className="font-semibold">{a.email}</Td>
                          <Td className={`text-xs font-semibold whitespace-nowrap ${MUTED}`}>{a.createdAt?.split("T")[0]?.split(" ")[0]}</Td>
                          <Td className="pr-4 md:pr-5 text-right">
                            {!a.isYou && (
                              <Button variant="ghost" size="sm" className="!text-red-700 hover:!bg-red-50"
                                onClick={() => removeAdmin(a)} disabled={onlyOne}
                                title={onlyOne ? "At least one super admin must remain" : `Remove ${a.name}`}>
                                Remove
                              </Button>
                            )}
                          </Td>
                        </tr>
                      );
                    })}
                  </tbody>
                </Table>
              </TableScroll>
            </Card>

            <p className={`text-xs font-semibold text-center ${MUTED}`}>
              You can&rsquo;t remove your own account. A removed super admin is signed out immediately.
            </p>
          </>
        )}

        {/* ── SETTINGS ── */}
        {tab === "settings" && (
          <>
            <PageHeader title="Account settings" subtitle="Update your super admin name, email or password." />
            <Card className="max-w-lg">
              <form onSubmit={saveProfile} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input label="Name" value={pf.name} onChange={e => setPf(f => ({ ...f, name: e.target.value }))} placeholder="Admin name" autoComplete="name" />
                  <Input label="Email" type="email" value={pf.email} onChange={e => setPf(f => ({ ...f, email: e.target.value }))} placeholder="you@example.com" autoComplete="email" />
                </div>

                <fieldset className="border-t border-ld-text/10 pt-4 space-y-3">
                  <legend className={`text-[11px] font-extrabold uppercase tracking-[.08em] pr-2 ${MUTED}`}>Change password (optional)</legend>
                  <Input label="Current password" type="password" value={pf.currentPassword} onChange={e => setPf(f => ({ ...f, currentPassword: e.target.value }))}
                    placeholder="Required only if changing password" autoComplete="current-password" />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input label="New password" type="password" value={pf.newPassword} onChange={e => setPf(f => ({ ...f, newPassword: e.target.value }))}
                      placeholder="Min 8 characters" autoComplete="new-password" />
                    <Input label="Confirm" type="password" value={pf.confirmPassword} onChange={e => setPf(f => ({ ...f, confirmPassword: e.target.value }))}
                      placeholder="Repeat new password" autoComplete="new-password" />
                  </div>
                </fieldset>

                {pfErr && <Notice kind="err">{pfErr}</Notice>}
                {pfOk  && <Notice kind="ok">{pfOk}</Notice>}

                <Button type="submit" loading={pfLoading} className="w-full">Save changes</Button>
              </form>
            </Card>
          </>
        )}
      </div>

      {/* Add week modal */}
      <Modal open={showAddWeek} onClose={() => setShowAddWeek(false)} title="Add new week">
        <form onSubmit={addWeek} className="space-y-3">
          <Notice kind="info">Creates the week and placeholder lessons for all 4 age groups. Edit the lesson content afterwards.</Notice>
          <Input label="Week title" value={wf.title} onChange={e => setWf(f => ({ ...f, title: e.target.value }))} placeholder="e.g. God's Love Never Fails" required />
          <Input label="Theme / scripture reference" value={wf.theme} onChange={e => setWf(f => ({ ...f, theme: e.target.value }))} placeholder="e.g. Romans 8:38-39" required />
          <Input label="Big truth (optional)" value={wf.bigTruth} onChange={e => setWf(f => ({ ...f, bigTruth: e.target.value }))} placeholder="God's love is unconditional and eternal" />
          {wfErr && <Notice kind="err">{wfErr}</Notice>}
          <div className="flex gap-2 pt-1">
            <Button variant="secondary" className="flex-1" onClick={() => setShowAddWeek(false)}>Cancel</Button>
            <Button type="submit" className="flex-1" loading={wfLoading}>Create week</Button>
          </div>
        </form>
      </Modal>

      {/* Add super admin modal */}
      <Modal open={showAddAdmin} onClose={() => setShowAddAdmin(false)} title="Add super admin">
        <form onSubmit={addAdmin} className="space-y-3">
          <Notice kind="warn">The new super admin gets full, equal access to this panel, including adding and removing other super admins.</Notice>
          <Input label="Name" value={af.name} onChange={e => setAf(f => ({ ...f, name: e.target.value }))} placeholder="Full name" required />
          <Input label="Email" type="email" value={af.email} onChange={e => setAf(f => ({ ...f, email: e.target.value }))} placeholder="you@example.com" required />
          <div>
            <Input label="Temporary password" type="text" value={af.password} onChange={e => setAf(f => ({ ...f, password: e.target.value }))}
              placeholder="Min 8 characters" required minLength={8} autoComplete="off" spellCheck={false} className="font-mono" />
            <p className={`text-xs font-semibold mt-1.5 ${MUTED}`}>Share it privately; they can change it in Settings after signing in.</p>
          </div>
          {afErr && <Notice kind="err">{afErr}</Notice>}
          <div className="flex gap-2 pt-1">
            <Button variant="secondary" className="flex-1" onClick={() => setShowAddAdmin(false)}>Cancel</Button>
            <Button type="submit" className="flex-1" loading={afLoading}>Add super admin</Button>
          </div>
        </form>
      </Modal>

      {/* Lesson editor modal */}
      {editLesson && (
        <LessonEditor
          lesson={editLesson}
          weekTitle={editWeekTitle}
          onClose={() => setEditLesson(null)}
          onSave={saveLesson}
          onVideoChange={fetchLessons}
          getToken={tok}
          onExpired={() => logout("Session expired. Please sign in again.")}
        />
      )}
    </AppShell>
  );
}
