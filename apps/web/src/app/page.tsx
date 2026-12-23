"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { getChurchSlugFromHost, churchUrl } from "@/lib/subdomain";
import { ChurchLoginClient } from "./church-login/ChurchLoginClient";
import { LogoMark, Wordmark } from "@/components/brand/Logo";
import { Sunburst, MascotHill, AgeBadgeRow, ValuesStrip } from "@/components/marketing/Sunburst";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { Notice } from "@/components/ui/Notice";
import { IconTick, IconMail } from "@/components/icons";
import { takeReturnTo } from "@/lib/auth";

/* ─── PRICING CARD (single launch plan — no billing yet) ─── */
const LAUNCH_FEATURES = [
  "12 lessons — 3 weeks × 4 age groups (0–4, 5–9, 10–12, 13–19)",
  "Bible teaching, memory verse, key points and a workbook activity for every lesson",
  "Unlimited teachers",
  "Up to 4 classes",
  "Weekly attendance per class",
  "Lesson-completion tracking and attendance reports",
  "Parent magic links — lessons at home, no login needed",
];

function PricingCard({ onGetStarted }: { onGetStarted: () => void }) {
  return (
    <div className="relative bg-ld-surface rounded-ld shadow-ld border-2 border-ld-primary p-5 pt-7 md:p-7 md:pt-8">
      <Badge color="purple" className="absolute -top-3 left-1/2 -translate-x-1/2 shadow">Free during launch</Badge>
      <div className="grid gap-6 md:grid-cols-[200px_1fr]">
        <div>
          <Badge color="new">Launch plan</Badge>
          <div className="flex items-baseline gap-1.5 mt-2">
            <span className="font-display font-bold text-[40px] leading-none text-ld-text">$0</span>
            <span className="text-xs text-[#6B5E85] font-bold">/ while we launch</span>
          </div>
          <p className="text-xs text-[#6B5E85] font-semibold mt-2 leading-snug">One plan, every feature, every church. No card, no trial clock.</p>
        </div>
        <ul className="grid sm:grid-cols-2 gap-x-5 gap-y-2">
          {LAUNCH_FEATURES.map((f) => (
            <li key={f} className="flex items-start gap-2 text-[13px] text-ld-text font-semibold">
              <IconTick className="w-4 h-4 mt-0.5 flex-none text-ld-age-5-9" />
              <span>{f}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="mt-5 flex flex-col sm:flex-row sm:items-center gap-3">
        <Button onClick={onGetStarted} className="w-full sm:w-auto">Get started: register your church</Button>
        <p className="text-xs text-[#6B5E85] font-semibold">Paid plans are coming later. Churches that join during launch keep launch pricing.</p>
      </div>
    </div>
  );
}

/* ─── PAGE ─── */
export default function Home() {
  const [subdomainSlug, setSubdomainSlug] = useState<string | null | undefined>(undefined);
  useEffect(() => { setSubdomainSlug(getChurchSlugFromHost()); }, []);
  if (subdomainSlug === undefined) return <div className="min-h-screen bg-ld-bg" />;
  if (subdomainSlug) return <ChurchLoginClient slug={subdomainSlug} />;
  return <MarketingHome />;
}

type AuthTab = "login" | "signup" | "forgot";

function MarketingHome() {
  const router = useRouter();
  const [tab, setTab] = useState<AuthTab>("signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [church, setChurch] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [resetLink, setResetLink] = useState("");

  const registerPanelRef = useRef<HTMLDivElement>(null);
  const registerNameRef  = useRef<HTMLInputElement>(null);
  const loginEmailRef    = useRef<HTMLInputElement>(null);

  function switchTab(next: AuthTab) { setTab(next); setError(""); setResetLink(""); }

  function scrollToCard() {
    registerPanelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  /* "Get Started" in the pricing section: switch to the Register tab, scroll to it and focus the first field. */
  function goToRegister() {
    switchTab("signup");
    // The signup form mounts on the next render; scroll/focus once it exists.
    setTimeout(() => {
      scrollToCard();
      registerNameRef.current?.focus({ preventScroll: true });
    }, 50);
  }

  function goToLogin() {
    switchTab("login");
    setTimeout(() => {
      scrollToCard();
      loginEmailRef.current?.focus({ preventScroll: true });
    }, 50);
  }

  /* /#login opens the Sign in tab (used by links in emails); /#register opens Register. */
  useEffect(() => {
    const apply = () => {
      const h = window.location.hash;
      if (h === "#login") goToLogin();
      else if (h === "#register") goToRegister();
    };
    apply();
    window.addEventListener("hashchange", apply);
    return () => window.removeEventListener("hashchange", apply);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError("");
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Login failed");
      const slug = data.slug ?? data.teacher?.slug ?? "";
      if (slug) {
        window.location.href = churchUrl(slug, `/dashboard#token=${encodeURIComponent(data.token)}`);
      } else {
        localStorage.setItem("kss_token", data.token);
        router.push(takeReturnTo() ?? "/dashboard");
      }
    } catch (err: any) { setError(err.message); setLoading(false); }
  }

  async function handleForgot(e: React.FormEvent) {
    e.preventDefault(); setLoading(true); setError(""); setResetLink("");
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed");
      // Signal success — link is ONLY visible to super admin, not here
      setResetLink("submitted");
    } catch (err: any) { setError(err.message); }
    finally { setLoading(false); }
  }

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError("");
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, church, email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Registration failed");
      const slug = data.slug ?? data.teacher?.slug ?? "";
      if (slug) {
        window.location.href = churchUrl(slug, `/dashboard#token=${encodeURIComponent(data.token)}`);
      } else {
        localStorage.setItem("kss_token", data.token);
        router.push("/dashboard");
      }
    } catch (err: any) { setError(err.message); setLoading(false); }
  }

  const errorBox = error ? <Notice kind="err">{error}</Notice> : null;

  return (
    <main className="min-h-screen bg-ld-bg text-ld-text font-body overflow-x-hidden">

      {/* ── Top nav ── */}
      <header className="bg-ld-surface border-b border-ld-text/[.06]">
        <div className="max-w-[1180px] mx-auto px-4 md:px-10 py-2.5 flex items-center gap-2.5">
          <LogoMark className="w-8 h-8 md:w-9 md:h-9" />
          <Wordmark className="text-base md:text-lg" />
          <nav aria-label="Primary" className="ml-auto flex items-center gap-2 md:gap-5">
            <a href="#pricing" className="hidden md:inline text-sm font-bold text-ld-text hover:text-ld-primary rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-ld-primary/50">Pricing</a>
            <Button variant="secondary" size="sm" onClick={goToLogin}>Sign in</Button>
            <Button size="sm" onClick={goToRegister} className="hidden sm:inline-flex">Register free</Button>
          </nav>
        </div>
      </header>

      {/* ── Sunrise hero ── */}
      <Sunburst>
        <div className="max-w-[1180px] mx-auto px-4 md:px-10 pt-6 md:pt-10">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-9 items-start">

            {/* Copy + mascots */}
            <div className="min-w-0">
              <Badge color="gray" className="!bg-white/75 !text-ld-text">Little Disciples curriculum · ages 0–19</Badge>
              <h1 className="font-display font-bold text-[32px] leading-[1.08] sm:text-[42px] lg:text-[50px] mt-3 max-w-[560px]">
                Walking with Jesus, every Sunday.
              </h1>
              <p className="font-semibold text-[15px] sm:text-[17px] mt-3 max-w-[520px]">
                Ready-to-teach lessons, printable workbooks and videos for four age groups. Built for small churches. Free while we launch.
              </p>
              <AgeBadgeRow className="mt-4" />

              {/* Desktop CTA + verse */}
              <div className="hidden lg:flex items-center gap-4 mt-5">
                <Button size="lg" onClick={goToRegister}>Register your church</Button>
                <span className="text-sm font-bold">“Train up a child in the way he should go…” · Proverbs 22:6</span>
              </div>
              {/* Phone CTA: scrolls to the card below the hero */}
              <Button size="lg" onClick={goToRegister} className="lg:hidden w-full mt-4 rounded-[14px]">Register your church, free</Button>

              <MascotHill className="mt-5 lg:mt-6 -mx-4 md:-mx-10 lg:mx-0" />
            </div>

            {/* Auth card (desktop: hero right column; phone: below the hill) */}
            <div id="register" ref={registerPanelRef} className="scroll-mt-4 pb-6 lg:pb-10 -mt-2 lg:mt-0">
              <div className="bg-ld-surface rounded-ld shadow-ld p-4 sm:p-5">
                {tab !== "forgot" && (
                  <div role="tablist" aria-label="Sign in or register" className="flex bg-ld-primary-soft rounded-ld-sm p-1 gap-1">
                    {([["login", "Sign in"], ["signup", "Register church"]] as const).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        role="tab"
                        aria-selected={tab === id}
                        onClick={() => switchTab(id)}
                        className={`flex-1 py-2 rounded-[9px] font-display font-semibold text-[13px] transition focus:outline-none focus-visible:ring-2 focus-visible:ring-ld-primary/50
                          ${tab === id ? "bg-ld-primary text-white shadow" : "text-ld-primary hover:bg-white/60"}`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                )}

                {tab === "forgot" ? (
                  <div className="mt-3">
                    <button type="button" onClick={() => switchTab("login")} className="text-sm text-[#6B5E85] hover:text-ld-primary font-bold rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-ld-primary/50">
                      ← Back to sign in
                    </button>
                    <h2 className="font-display font-bold text-[22px] mt-2">Reset your password</h2>
                    <p className="text-[13px] text-[#6B5E85] font-semibold mt-0.5">Enter your email and we'll send you a reset link.</p>

                    {resetLink === "submitted" ? (
                      <div className="mt-4 text-center space-y-3">
                        <div className="w-14 h-14 bg-ld-age-5-9-soft text-ld-age-5-9 rounded-full grid place-items-center mx-auto"><IconMail className="w-7 h-7" /></div>
                        <p className="font-display font-semibold text-lg">Check your email</p>
                        <p className="text-[#6B5E85] text-sm font-semibold leading-relaxed">
                          If that email is registered, we've sent you a reset link. It expires in 1 hour. Check your inbox (and spam folder).
                        </p>
                        <Button onClick={() => { setTab("login"); setResetLink(""); setEmail(""); }} className="w-full">Back to sign in</Button>
                      </div>
                    ) : (
                      <form onSubmit={handleForgot} className="mt-4 space-y-3">
                        <Input label="Email address" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="your@email.com" required autoComplete="email" />
                        <Notice kind="info">We'll email a secure reset link to the address on file. The link expires in 1 hour.</Notice>
                        {errorBox}
                        <Button type="submit" loading={loading} className="w-full" size="lg">Send reset link</Button>
                      </form>
                    )}
                  </div>
                ) : tab === "login" ? (
                  <div className="mt-4">
                    <h2 className="font-display font-bold text-[22px]">Welcome back</h2>
                    <p className="text-[13px] text-[#6B5E85] font-semibold mt-0.5">Admins and teachers, sign in with your email.</p>
                    <form onSubmit={handleLogin} className="mt-3.5 space-y-2.5">
                      <Input ref={loginEmailRef} label="Email address" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="your@email.com" required autoComplete="email" />
                      <Input label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required autoComplete="current-password" />
                      {errorBox}
                      <Button type="submit" loading={loading} className="w-full mt-1" size="lg">Sign in</Button>
                    </form>
                    <p className="text-center text-xs text-[#6B5E85] font-semibold mt-3">
                      New church?{" "}
                      <button type="button" onClick={() => switchTab("signup")} className="text-ld-primary font-extrabold hover:underline rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-ld-primary/50">Register free</button>
                      {" · "}
                      <button type="button" onClick={() => switchTab("forgot")} className="text-ld-primary font-extrabold hover:underline rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-ld-primary/50">Forgot password?</button>
                    </p>
                  </div>
                ) : (
                  <div className="mt-4">
                    <h2 className="font-display font-bold text-[22px]">Register your church</h2>
                    <p className="text-[13px] text-[#6B5E85] font-semibold mt-0.5">Creates an admin account. Add teachers from the dashboard.</p>
                    <form onSubmit={handleSignup} className="mt-3.5 space-y-2.5">
                      <div className="grid grid-cols-2 gap-2.5">
                        <Input ref={registerNameRef} label="Your name" type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Pastor Grace" required autoComplete="name" />
                        <Input label="Church name" type="text" value={church} onChange={(e) => setChurch(e.target.value)} placeholder="Grace Chapel" required autoComplete="organization" />
                      </div>
                      <Input label="Email address" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="pastor@church.com" required autoComplete="email" />
                      <Input label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Min 8 characters" required autoComplete="new-password" />
                      {errorBox}
                      <Button type="submit" variant="success" loading={loading} className="w-full mt-1" size="lg">Register church</Button>
                    </form>
                    <p className="text-center text-xs text-[#6B5E85] font-semibold mt-3">
                      Already registered?{" "}
                      <button type="button" onClick={() => switchTab("login")} className="text-ld-primary font-extrabold hover:underline rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-ld-primary/50">Sign in</button>
                      {" · "}
                      <button type="button" onClick={() => switchTab("forgot")} className="text-ld-primary font-extrabold hover:underline rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-ld-primary/50">Forgot password?</button>
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </Sunburst>

      {/* ── Launch offer ── */}
      <section id="pricing" className="bg-ld-surface px-4 md:px-10 py-9 md:py-10 scroll-mt-4">
        <div className="max-w-[1180px] mx-auto">
          <div className="text-center">
            <p className="text-[11px] font-extrabold uppercase tracking-[.12em] text-ld-primary">Pricing</p>
            <h2 className="font-display font-bold text-[26px] md:text-[30px] mt-1">Free during launch</h2>
            <p className="text-sm text-[#6B5E85] font-semibold mt-1">No plans to pick and nothing to pay. Register your church and start teaching this Sunday.</p>
          </div>
          <div className="max-w-[820px] mx-auto mt-6">
            <PricingCard onGetStarted={goToRegister} />
          </div>
        </div>
      </section>

      <ValuesStrip />
    </main>
  );
}
