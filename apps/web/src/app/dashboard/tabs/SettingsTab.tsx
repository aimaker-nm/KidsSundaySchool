"use client";
import { useState } from "react";
import { Card, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { FormMessage } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { api } from "@/lib/api";

export function SettingsTab({ church, me, onChurchUpdate, onLogout }: {
  church: any;
  me: any;
  onChurchUpdate: () => void;
  onLogout: () => void;
}) {
  const [churchName, setChurchName] = useState(church?.name ?? "");
  const [chErr, setChErr] = useState(""); const [chOk, setChOk] = useState(""); const [chLoading, setChLoading] = useState(false);

  const [pwd, setPwd] = useState({ current: "", next: "", confirm: "" });
  const [pwdErr, setPwdErr] = useState(""); const [pwdOk, setPwdOk] = useState(""); const [pwdLoading, setPwdLoading] = useState(false);

  async function saveChurch(e: React.FormEvent) {
    e.preventDefault(); setChLoading(true); setChErr(""); setChOk("");
    try {
      await api.put("/admin/church", { name: churchName });
      setChOk("Church name updated."); onChurchUpdate();
    } catch (e: any) { setChErr(e.message); }
    finally { setChLoading(false); }
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault(); setPwdErr(""); setPwdOk("");
    if (pwd.next !== pwd.confirm) return setPwdErr("New passwords do not match");
    if (pwd.next.length < 8) return setPwdErr("Password must be at least 8 characters");
    setPwdLoading(true);
    try {
      await api.put("/teacher/password", { currentPassword: pwd.current, newPassword: pwd.next });
      setPwdOk("Password updated.");
      setPwd({ current: "", next: "", confirm: "" });
    } catch (e: any) { setPwdErr(e.message); }
    finally { setPwdLoading(false); }
  }

  return (
    <div className="space-y-3.5">
      <PageHeader title="Settings" subtitle="Church profile and your account." />

      <div className="grid gap-3.5 lg:grid-cols-2 items-start">
        <Card>
          <CardTitle>Church profile</CardTitle>
          <form onSubmit={saveChurch} className="space-y-3 mt-3">
            <Input label="Church name" value={churchName} onChange={e => setChurchName(e.target.value)} />
            {chErr && <FormMessage kind="err">{chErr}</FormMessage>}
            {chOk && <FormMessage kind="ok">{chOk}</FormMessage>}
            <Button type="submit" loading={chLoading}>Save changes</Button>
          </form>
        </Card>

        <Card>
          <CardTitle>My account</CardTitle>
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm mt-3 mb-4">
            <dt className="font-bold text-[#6B5E85]">Email</dt><dd className="font-semibold break-all">{me?.email}</dd>
            <dt className="font-bold text-[#6B5E85]">Role</dt><dd className="font-semibold">{me?.role === "admin" ? "Church admin" : me?.role}</dd>
          </dl>
          <form onSubmit={changePassword} className="space-y-3">
            <h4 className="text-[11px] font-extrabold text-[#6B5E85] uppercase tracking-[.08em]">Change password</h4>
            <Input label="Current password" type="password" required autoComplete="current-password" value={pwd.current} onChange={e => setPwd(p => ({ ...p, current: e.target.value }))} />
            <Input label="New password" type="password" required autoComplete="new-password" value={pwd.next} onChange={e => setPwd(p => ({ ...p, next: e.target.value }))} />
            <Input label="Confirm new password" type="password" required autoComplete="new-password" value={pwd.confirm} onChange={e => setPwd(p => ({ ...p, confirm: e.target.value }))} />
            {pwdErr && <FormMessage kind="err">{pwdErr}</FormMessage>}
            {pwdOk  && <FormMessage kind="ok">{pwdOk}</FormMessage>}
            <Button type="submit" loading={pwdLoading}>Update password</Button>
          </form>
        </Card>
      </div>

      <Card className="flex items-center justify-between gap-3 flex-wrap">
        <p className="text-sm font-semibold text-[#6B5E85]">Signed in as {me?.email}</p>
        <Button variant="danger" onClick={onLogout}>Sign out</Button>
      </Card>
    </div>
  );
}
