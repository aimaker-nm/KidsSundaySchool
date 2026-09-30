import { Suspense } from "react";
import SuperAdminClient from "./SuperAdminClient";

export default function SuperAdminPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <span className="text-slate-400 animate-pulse font-bold">Loading…</span>
      </div>
    }>
      <SuperAdminClient />
    </Suspense>
  );
}
