"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Clock3, LogIn, LogOut } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { TodayAttendance } from "@/lib/types";

export default function EmployeeDashboard() {
  const { user } = useAuth();
  const router = useRouter();
  const [today, setToday] = useState<TodayAttendance | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user && user.role !== "employee") router.replace("/admin/dashboard");
  }, [user, router]);

  const load = useCallback(async () => {
    if (user?.role === "employee") {
      const data = await api<TodayAttendance>("/attendance/today");
      setToday(data);
    }
  }, [user]);

  useEffect(() => {
    // Today's attendance is synchronized from the API after authentication.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const toggleAttendance = async () => {
    setBusy(true);
    try {
      await api(today?.isCheckedIn ? "/attendance/check-out" : "/attendance/check-in", { method: "POST" });
      await load();
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell>
      <p className="text-sm font-medium text-blue-600">My workspace</p>
      <h1 className="mt-1 text-3xl font-semibold tracking-tight">Good morning, {user?.fullName.split(" ")[0]}</h1>
      <div className="mt-8 grid gap-5 lg:grid-cols-[1fr_340px]">
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-start justify-between">
            <div><p className="text-sm text-slate-500">Today&apos;s status</p><h2 className="mt-2 text-xl font-semibold">{today?.isCheckedIn ? "Checked in" : "Not checked in"}</h2></div>
            <span className={`h-3 w-3 rounded-full ${today?.isCheckedIn ? "bg-emerald-500" : "bg-slate-300"}`} />
          </div>
          <button onClick={() => void toggleAttendance()} disabled={busy} className={`mt-8 flex h-14 w-full items-center justify-center gap-3 rounded-xl text-sm font-semibold text-white disabled:opacity-60 ${today?.isCheckedIn ? "bg-slate-900" : "bg-blue-600"}`}>
            {today?.isCheckedIn ? <LogOut size={20} /> : <LogIn size={20} />}
            {busy ? "Updating..." : today?.isCheckedIn ? "Check out" : "Check in"}
          </button>
        </section>
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center gap-2 text-slate-500"><Clock3 size={18} /><p className="text-sm font-medium">Today</p></div>
          <p className="mt-4 text-3xl font-semibold">{today?.sessions.length ?? 0}</p>
          <p className="mt-1 text-sm text-slate-500">work session{(today?.sessions.length ?? 0) === 1 ? "" : "s"}</p>
        </section>
      </div>
      <section className="mt-5 rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-5 py-4"><h2 className="font-semibold">Today&apos;s sessions</h2></div>
        <div className="divide-y divide-slate-100">
          {today?.sessions.map((session) => (
            <div key={session.id} className="flex items-center justify-between px-5 py-4">
              <div><p className="text-sm font-semibold">{new Date(session.checkInAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</p><p className="text-xs text-slate-500">Check-in</p></div>
              <div className="text-right"><p className="text-sm font-semibold">{session.checkOutAt ? new Date(session.checkOutAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "Active"}</p><p className="text-xs text-slate-500">Check-out</p></div>
            </div>
          ))}
          {!today?.sessions.length && <p className="py-10 text-center text-sm text-slate-500">No sessions recorded today.</p>}
        </div>
      </section>
    </AppShell>
  );
}
