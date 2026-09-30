"use client";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { LogoMark, Wordmark } from "@/components/brand/Logo";
import { Mascot } from "@/components/brand/Mascot";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Notice } from "@/components/ui/Notice";
import { IconTick } from "@/components/icons";

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-ld-bg text-ld-text font-body flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center text-center mb-6">
          <LogoMark className="w-14 h-14 mb-2" />
          <Wordmark className="text-xl" />
        </div>
        {children}
      </div>
    </div>
  );
}

export default function ResetPasswordClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";

  const [newPassword, setNewPassword] = useState("");
  const [confirm,     setConfirm]     = useState("");
  const [loading,     setLoading]     = useState(false);
  const [error,       setError]       = useState("");
  const [done,        setDone]        = useState(false);

  const api = process.env.NEXT_PUBLIC_API_URL;

  async function handleReset(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (newPassword !== confirm) { setError("Passwords do not match"); return; }
    if (newPassword.length < 8)  { setError("Password must be at least 8 characters"); return; }
    setLoading(true);
    try {
      const res = await fetch(`${api}/auth/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed");
      setDone(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  if (!token) return (
    <Frame>
      <div className="bg-ld-surface rounded-ld shadow-ld p-6 text-center">
        <Mascot age="10-12" className="w-20 mx-auto mb-3" decorative />
        <p className="font-display font-semibold text-lg">Invalid reset link</p>
        <p className="text-[#6B5E85] text-sm font-semibold mt-1 mb-5">This link is missing the reset token.</p>
        <Button onClick={() => router.push("/#login")} className="w-full">Back to sign in</Button>
      </div>
    </Frame>
  );

  return (
    <Frame>
      <div className="bg-ld-surface rounded-ld shadow-ld overflow-hidden">
        <div className="bg-ld-primary px-6 py-3">
          <p className="text-white font-display font-semibold text-sm tracking-[.02em]">Set a new password</p>
        </div>

        <div className="p-5 sm:p-6">
          {done ? (
            <div className="text-center space-y-4">
              <div className="w-14 h-14 bg-ld-age-5-9-soft text-ld-age-5-9 rounded-full grid place-items-center mx-auto"><IconTick className="w-7 h-7" /></div>
              <div>
                <p className="font-display font-semibold text-lg">Password updated!</p>
                <p className="text-[#6B5E85] text-sm font-semibold mt-1">You can now sign in with your new password.</p>
              </div>
              <Button onClick={() => router.push("/#login")} className="w-full" size="lg">Go to sign in</Button>
            </div>
          ) : (
            <form onSubmit={handleReset} className="space-y-3">
              <Input label="New password" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Min 8 characters" required autoComplete="new-password" />
              <Input label="Confirm password" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Repeat new password" required autoComplete="new-password" />
              {error && <Notice kind="err">{error}</Notice>}
              <Button type="submit" loading={loading} className="w-full" size="lg">Set new password</Button>
              <button type="button" onClick={() => router.push("/#login")} className="w-full text-sm text-[#6B5E85] hover:text-ld-primary font-bold py-2 rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-ld-primary/50">
                Cancel, back to sign in
              </button>
            </form>
          )}
        </div>
      </div>
    </Frame>
  );
}
