"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Clock3, UserCheck, Users } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { User } from "@/lib/types";

export default function AdminDashboard() {
  const { user } = useAuth();
  const router = useRouter();
  const [employees, setEmployees] = useState<User[]>([]);

  useEffect(() => {
    if (user && user.role !== "admin") router.replace("/employee/dashboard");
  }, [user, router]);

  useEffect(() => {
    if (user?.role === "admin") void api<User[]>("/employees").then(setEmployees).catch(() => setEmployees([]));
  }, [user]);

  const active = employees.filter((employee) => employee.isActive).length;

  return (
    <AppShell>
      <div>
        <p className="text-sm font-medium text-blue-600">Administration</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">Good to have you back, {user?.fullName.split(" ")[0]}</h1>
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {[
            { label: "Total employees", value: employees.length, icon: Users, color: "bg-blue-50 text-blue-600" },
            { label: "Active employees", value: active, icon: UserCheck, color: "bg-emerald-50 text-emerald-600" },
            { label: "Inactive employees", value: employees.length - active, icon: Clock3, color: "bg-amber-50 text-amber-600" },
          ].map((stat) => (
            <div key={stat.label} className="rounded-xl border border-slate-200 bg-white p-5">
              <div className={`grid h-10 w-10 place-items-center rounded-lg ${stat.color}`}><stat.icon size={20} /></div>
              <p className="mt-5 text-sm text-slate-500">{stat.label}</p>
              <p className="mt-1 text-3xl font-semibold">{stat.value}</p>
            </div>
          ))}
        </div>
        <div className="mt-6 rounded-xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <h2 className="font-semibold">Recent employees</h2>
            <button onClick={() => router.push("/admin/employees")} className="text-sm font-semibold text-blue-600">View all</button>
          </div>
          <div className="divide-y divide-slate-100">
            {employees.slice(0, 5).map((employee) => (
              <div key={employee.id} className="flex items-center justify-between px-5 py-4">
                <div className="flex items-center gap-3">
                  <div className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-sm font-bold">{employee.fullName.slice(0, 1)}</div>
                  <div><p className="text-sm font-semibold">{employee.fullName}</p><p className="text-xs text-slate-500">{employee.employeeId} · {employee.department}</p></div>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${employee.isActive ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{employee.isActive ? "Active" : "Inactive"}</span>
              </div>
            ))}
            {employees.length === 0 && <p className="px-5 py-8 text-center text-sm text-slate-500">No employees found.</p>}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
