"use client";

import { useEffect, useState } from "react";
import { Copy, Eye, Pencil, Plus, Search, UserMinus } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { api } from "@/lib/api";
import type { User } from "@/lib/types";

export default function EmployeesPage() {
  const [employees, setEmployees] = useState<User[]>([]);
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [temporaryPassword, setTemporaryPassword] = useState("");
  const [error, setError] = useState("");
  const [selectedEmployee, setSelectedEmployee] = useState<User | null>(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    employeeId: "",
    fullName: "",
    email: "",
    phone: "",
    department: "",
    designation: "",
  });

  const load = async (value = "") => {
    const employees = await api<User[]>(`/employees${value ? `?search=${encodeURIComponent(value)}` : ""}`);
    setEmployees(employees);
  };

  useEffect(() => {
    // Employee data is loaded from the external API after mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, []);

  const createEmployee = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    try {
      const result = await api<{ employee: User; temporaryPassword: string }>("/employees", {
        method: "POST",
        body: JSON.stringify(form),
      });
      setTemporaryPassword(result.temporaryPassword);
      setForm({ employeeId: "", fullName: "", email: "", phone: "", department: "", designation: "" });
      await load(search);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to create employee");
    }
  };

  const startEditing = (employee: User) => {
    setSelectedEmployee(employee);
    setForm({
      employeeId: employee.employeeId ?? "",
      fullName: employee.fullName,
      email: employee.email,
      phone: employee.phone ?? "",
      department: employee.department ?? "",
      designation: employee.designation ?? "",
    });
    setEditing(true);
    setTemporaryPassword("");
    setError("");
    setOpen(true);
  };

  const updateEmployee = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedEmployee) return;
    setError("");
    try {
      await api<User>(`/employees/${selectedEmployee.id}`, {
        method: "PATCH",
        body: JSON.stringify(form),
      });
      setOpen(false);
      setEditing(false);
      setSelectedEmployee(null);
      await load(search);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to update employee");
    }
  };

  const deactivate = async (employee: User) => {
    if (!window.confirm(`Deactivate ${employee.fullName}?`)) return;
    await api(`/employees/${employee.id}/deactivate`, { method: "PATCH" });
    await load(search);
  };

  return (
    <AppShell>
      <div className="flex items-center justify-between">
        <div><p className="text-sm font-medium text-blue-600">People</p><h1 className="mt-1 text-3xl font-semibold tracking-tight">Employees</h1></div>
        <button onClick={() => { setOpen(true); setEditing(false); setSelectedEmployee(null); setTemporaryPassword(""); setError(""); setForm({ employeeId: "", fullName: "", email: "", phone: "", department: "", designation: "" }); }} className="flex h-11 items-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white shadow-lg shadow-blue-200"><Plus size={18} />Add employee</button>
      </div>
      <div className="mt-7 overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 p-4">
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-3 text-slate-400" size={18} />
            <input value={search} onChange={(event) => { setSearch(event.target.value); void load(event.target.value); }} placeholder="Search employees..." className="h-10 w-full rounded-lg border border-slate-200 pl-10 pr-3 text-sm outline-none focus:border-blue-500" />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3 font-medium">Employee</th><th className="px-5 py-3 font-medium">ID</th><th className="px-5 py-3 font-medium">Department</th><th className="px-5 py-3 font-medium">Status</th><th className="px-5 py-3 font-medium text-right">Action</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {employees.map((employee) => (
                <tr key={employee.id}>
                  <td className="px-5 py-4"><p className="text-sm font-semibold">{employee.fullName}</p><p className="mt-0.5 text-xs text-slate-500">{employee.email}</p></td>
                  <td className="px-5 py-4 text-sm text-slate-600">{employee.employeeId}</td>
                  <td className="px-5 py-4"><p className="text-sm">{employee.department}</p><p className="text-xs text-slate-500">{employee.designation}</p></td>
                  <td className="px-5 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-medium ${employee.isActive ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{employee.isActive ? "Active" : "Inactive"}</span></td>
                  <td className="px-5 py-4 text-right">
                    <button onClick={() => setSelectedEmployee(employee)} title="View profile" className="rounded-lg p-2 text-slate-400 hover:bg-blue-50 hover:text-blue-600"><Eye size={18} /></button>
                    {employee.isActive && (
                      <>
                        <button onClick={() => startEditing(employee)} title="Edit employee" className="rounded-lg p-2 text-slate-400 hover:bg-blue-50 hover:text-blue-600"><Pencil size={18} /></button>
                        <button onClick={() => void deactivate(employee)} title="Deactivate" className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"><UserMinus size={18} /></button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {employees.length === 0 && <p className="py-12 text-center text-sm text-slate-500">No employees found.</p>}
        </div>
      </div>

      {open && (
        <div className="fixed inset-0 z-40 grid place-items-center bg-slate-950/40 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            {temporaryPassword ? (
              <div>
                <h2 className="text-xl font-semibold">Employee created</h2>
                <p className="mt-2 text-sm text-slate-500">Share this one-time temporary password with the employee.</p>
                <div className="mt-5 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3"><code className="flex-1 break-all text-sm">{temporaryPassword}</code><button onClick={() => void navigator.clipboard.writeText(temporaryPassword)} className="rounded p-2 text-amber-700"><Copy size={18} /></button></div>
                <button onClick={() => { setOpen(false); setSelectedEmployee(null); }} className="mt-5 h-11 w-full rounded-lg bg-slate-900 text-sm font-semibold text-white">Done</button>
              </div>
            ) : (
              <form onSubmit={editing ? updateEmployee : createEmployee}>
                <div className="flex items-center justify-between"><h2 className="text-xl font-semibold">{editing ? "Edit employee" : "Add employee"}</h2><button type="button" onClick={() => { setOpen(false); setSelectedEmployee(null); setEditing(false); }} className="text-slate-400">×</button></div>
                {error && <div className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  {[
                    ["employeeId", "Employee ID", "EMP-001"],
                    ["fullName", "Full name", "Jane Doe"],
                    ["email", "Email", "jane@lesshr.com"],
                    ["phone", "Phone", "+923001234567"],
                    ["department", "Department", "Engineering"],
                    ["designation", "Designation", "Engineer"],
                  ].map(([key, label, placeholder]) => (
                    <label key={key} className="text-sm font-medium text-slate-700">{label}<input required value={form[key as keyof typeof form]} onChange={(event) => setForm({ ...form, [key]: event.target.value })} placeholder={placeholder} className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-3 font-normal outline-none focus:border-blue-500" /></label>
                  ))}
                </div>
                <button className="mt-6 h-11 w-full rounded-lg bg-blue-600 text-sm font-semibold text-white">{editing ? "Save changes" : "Create employee"}</button>
              </form>
            )}
          </div>
        </div>
      )}
      {selectedEmployee && !open && (
        <div className="fixed inset-0 z-40 grid place-items-center bg-slate-950/40 p-4">
          <section className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-blue-600">Employee profile</p>
                <h2 className="mt-1 text-xl font-semibold">{selectedEmployee.fullName}</h2>
                <p className="text-sm text-slate-500">{selectedEmployee.designation ?? "No designation"}</p>
              </div>
              <button onClick={() => setSelectedEmployee(null)} aria-label="Close employee profile" className="text-xl text-slate-400">×</button>
            </div>
            <dl className="mt-6 grid gap-4 sm:grid-cols-2">
              {[
                ["Employee ID", selectedEmployee.employeeId],
                ["Email", selectedEmployee.email],
                ["Phone", selectedEmployee.phone],
                ["Department", selectedEmployee.department],
                ["Designation", selectedEmployee.designation],
                ["Status", selectedEmployee.isActive ? "Active" : "Inactive"],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</dt>
                  <dd className="mt-1 text-sm font-medium text-slate-900">{value || "—"}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-6 flex justify-end gap-2">
              <button onClick={() => setSelectedEmployee(null)} className="h-10 rounded-lg border border-slate-300 px-4 text-sm font-medium">Close</button>
              {selectedEmployee.isActive && <button onClick={() => startEditing(selectedEmployee)} className="h-10 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white">Edit employee</button>}
            </div>
          </section>
        </div>
      )}
    </AppShell>
  );
}
