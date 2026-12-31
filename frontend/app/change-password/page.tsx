"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/lib/auth";
import { api, ApiError } from "@/lib/api";

export default function ChangePasswordPage() {
  const router = useRouter();
  const { user, refreshUser, logout } = useAuth();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await api("/auth/change-password", {
        method: "POST",
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      await refreshUser();
      router.push(user?.role === "admin" ? "/admin/dashboard" : "/employee/dashboard");
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Unable to change password");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="grid min-h-screen place-items-center bg-slate-100 p-5">
      <form onSubmit={submit} className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-xl shadow-slate-200/50">
        <h1 className="text-2xl font-semibold">Change your password</h1>
        <p className="mt-2 text-sm text-slate-500">Your first sign-in requires a new password.</p>
        {error && <div className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
        <label className="mt-6 block text-sm font-medium">Temporary password</label>
        <input type="password" required value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} className="mt-2 h-12 w-full rounded-lg border border-slate-300 px-4 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100" />
        <label className="mt-5 block text-sm font-medium">New password</label>
        <input type="password" required minLength={12} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} className="mt-2 h-12 w-full rounded-lg border border-slate-300 px-4 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100" />
        <p className="mt-2 text-xs text-slate-500">Use at least 12 characters.</p>
        <button disabled={busy} className="mt-6 h-12 w-full rounded-lg bg-blue-600 text-sm font-semibold text-white disabled:opacity-60">{busy ? "Updating..." : "Update password"}</button>
        <button type="button" onClick={logout} className="mt-3 h-10 w-full text-sm font-medium text-slate-500 hover:text-slate-800">Sign out</button>
      </form>
    </main>
  );
}
