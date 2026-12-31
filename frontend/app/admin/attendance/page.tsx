"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { api } from "@/lib/api";
import type { User } from "@/lib/types";

interface ReportDay {
  date: string;
  sessions: Array<{ id: string; checkInAt: string; checkOutAt: string | null; hoursWorked: number }>;
  totalHours: number;
}

interface AttendanceReport {
  employee: User;
  month: string;
  dailyBreakdown: ReportDay[];
  totalHoursWorked: number;
}

export default function AdminAttendancePage() {
  const [employees, setEmployees] = useState<User[]>([]);
  const [employeeId, setEmployeeId] = useState("");
  const [month, setMonth] = useState("");
  const [report, setReport] = useState<AttendanceReport | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    // The month default is set after hydration to avoid unstable prerender values.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMonth(new Date().toISOString().slice(0, 7));
    void api<User[]>("/employees")
      .then((data) => {
        setEmployees(data);
        if (data[0]) setEmployeeId(data[0].id);
      })
      .catch(() => setEmployees([]));
  }, []);

  const loadReport = async () => {
    if (!employeeId) return;
    setError("");
    try {
      const data = await api<AttendanceReport>(
        `/attendance/reports?employeeId=${encodeURIComponent(employeeId)}&month=${encodeURIComponent(month)}`,
      );
      setReport(data);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to load report");
      setReport(null);
    }
  };

  return (
    <AppShell>
      <h1 className="text-3xl font-semibold tracking-tight">Attendance reports</h1>
      <div className="mt-6 flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <label className="text-xs font-medium text-slate-500">
          Employee
          <select value={employeeId} onChange={(event) => setEmployeeId(event.target.value)} className="mt-1 block h-10 min-w-56 rounded-lg border border-slate-300 px-3 text-sm text-slate-900">
            {employees.map((employee) => <option key={employee.id} value={employee.id}>{employee.fullName} ({employee.employeeId})</option>)}
          </select>
        </label>
        <label className="text-xs font-medium text-slate-500">
          Month
          <input type="month" value={month} onChange={(event) => setMonth(event.target.value)} className="mt-1 block h-10 rounded-lg border border-slate-300 px-3 text-sm text-slate-900" />
        </label>
        <button onClick={() => void loadReport()} className="h-10 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white">Generate report</button>
      </div>
      {error && <div className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      {report && (
        <section className="mt-5 overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div><h2 className="font-semibold">{report.employee.fullName}</h2><p className="text-xs text-slate-500">{report.month}</p></div>
            <div className="text-right"><p className="text-2xl font-semibold">{report.totalHoursWorked}</p><p className="text-xs text-slate-500">total hours</p></div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-5 py-3">Date</th><th className="px-5 py-3">Daily sessions</th><th className="px-5 py-3 text-right">Hours</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {report.dailyBreakdown.filter((day) => day.sessions.length > 0).map((day) => (
                  <tr key={day.date}>
                    <td className="px-5 py-4 text-sm">{day.date}</td>
                    <td className="px-5 py-4">
                      <div className="space-y-2">
                        {day.sessions.map((session) => (
                          <div key={session.id} className="text-sm">
                            <span>{new Date(session.checkInAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                            <span className="mx-2 text-slate-400">to</span>
                            <span>{session.checkOutAt ? new Date(session.checkOutAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "In progress"}</span>
                            <span className="ml-2 text-xs text-slate-500">({session.hoursWorked} hrs)</span>
                          </div>
                        ))}
                      </div>
                    </td>
                    <td className="px-5 py-4 text-right text-sm font-semibold">{day.totalHours}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {report.dailyBreakdown.every((day) => day.sessions.length === 0) && <p className="py-10 text-center text-sm text-slate-500">No attendance recorded for this month.</p>}
        </section>
      )}
    </AppShell>
  );
}
