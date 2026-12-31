"use client";

import { useCallback, useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { api } from "@/lib/api";
import type { AttendanceSession } from "@/lib/types";

export default function AttendancePage() {
  const [sessions, setSessions] = useState<AttendanceSession[]>([]);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const load = useCallback(async () => {
    const params = new URLSearchParams();
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    const data = await api<AttendanceSession[]>(`/attendance/history${params.size ? `?${params}` : ""}`);
    setSessions(data);
  }, [from, to]);

  useEffect(() => {
    // Attendance data is loaded from the external API after mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  return (
    <AppShell>
      <h1 className="text-3xl font-semibold tracking-tight">My attendance</h1>
      <div className="mt-6 flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <label className="text-xs font-medium text-slate-500">From<input type="date" value={from} onChange={(event) => setFrom(event.target.value)} className="mt-1 block h-10 rounded-lg border border-slate-300 px-3 text-sm text-slate-900" /></label>
        <label className="text-xs font-medium text-slate-500">To<input type="date" value={to} onChange={(event) => setTo(event.target.value)} className="mt-1 block h-10 rounded-lg border border-slate-300 px-3 text-sm text-slate-900" /></label>
        <button onClick={() => void load()} className="h-10 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white">Filter</button>
      </div>
      <div className="mt-5 overflow-hidden rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-5 py-3">Date</th><th className="px-5 py-3">Check-in</th><th className="px-5 py-3">Check-out</th><th className="px-5 py-3">Status</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {sessions.map((session) => (
              <tr key={session.id}>
                <td className="px-5 py-4 text-sm">{new Date(session.checkInAt).toLocaleDateString()}</td>
                <td className="px-5 py-4 text-sm">{new Date(session.checkInAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</td>
                <td className="px-5 py-4 text-sm">{session.checkOutAt ? new Date(session.checkOutAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "—"}</td>
                <td className="px-5 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-medium ${session.checkOutAt ? "bg-slate-100 text-slate-600" : "bg-emerald-50 text-emerald-700"}`}>{session.checkOutAt ? "Complete" : "Active"}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
        {sessions.length === 0 && <p className="py-12 text-center text-sm text-slate-500">No attendance records found.</p>}
      </div>
    </AppShell>
  );
}
