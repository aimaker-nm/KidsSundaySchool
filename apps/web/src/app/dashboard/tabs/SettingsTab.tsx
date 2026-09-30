"use client";
import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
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
    if (pwd.next.length < 6) return setPwdErr("Password must be at least 6 characters");
    setPwdLoading(true);
    try {
      await api.put("/teacher/password", { currentPassword: pwd.current, newPassword: pwd.next });
      setPwdOk("Password updated.");
      setPwd({ current: "", next: "", confirm: "" });
    } catch (e: any) { setPwdErr(e.message); }
    finally { setPwdLoading(false); }
  }

  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      <Card>
        <h3 className="font-black text-gray-900 mb-3">Church Profile</h3>
        <form onSubmit={saveChurch} className="space-y-3">
          <Input label="Church name" value={churchName} onChange={e => setChurchName(e.target.value)} />
          {chErr && <p className="text-red-600 text-sm font-semibold">{chErr}</p>}
          {chOk && <p className="text-green-700 text-sm font-semibold">{chOk}</p>}
          <Button type="submit" loading={chLoading}>Save changes</Button>
        </form>
      </Card>

      <Card>
        <h3 className="font-black text-gray-900 mb-3">My Account</h3>
        <div className="space-y-1 text-sm mb-4">
          <p><span className="font-bold text-gray-500">Email:</span> {me?.email}</p>
          <p><span className="font-bold text-gray-500">Role:</span> {me?.role === "admin" ? "Church Admin" : me?.role}</p>
        </div>
        <form onSubmit={changePassword} className="space-y-3">
          <h4 className="text-xs font-black text-gray-500 uppercase tracking-wider">Change password</h4>
          <Input label="Current password" type="password" required value={pwd.current} onChange={e => setPwd(p => ({ ...p, current: e.target.value }))} />
          <Input label="New password" type="password" required value={pwd.next} onChange={e => setPwd(p => ({ ...p, next: e.target.value }))} />
          <Input label="Confirm new password" type="password" required value={pwd.confirm} onChange={e => setPwd(p => ({ ...p, confirm: e.target.value }))} />
          {pwdErr && <p className="text-red-600 text-sm font-semibold">{pwdErr}</p>}
          {pwdOk  && <p className="text-green-700 text-sm font-semibold">{pwdOk}</p>}
          <Button type="submit" loading={pwdLoading}>Update password</Button>
        </form>
      </Card>

      <Card>
        <Button variant="danger" onClick={onLogout} className="w-full md:w-auto">Sign out</Button>
      </Card>
    </div>
  );
}
