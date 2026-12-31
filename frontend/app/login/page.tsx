"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BriefcaseBusiness, Eye, EyeOff } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "@/lib/auth";
import { ApiError } from "@/lib/api";

const schema = z.object({
  email: z.email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});
type FormValues = z.infer<typeof schema>;

export default function LoginPage() {
  const router = useRouter();
  const { user, loading, login } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const form = useForm<FormValues>({ resolver: zodResolver(schema) });

  useEffect(() => {
    if (loading || !user) return;
    if (user.mustChangePassword) router.replace("/change-password");
    else if (user.role === "admin") router.replace("/admin/dashboard");
    else router.replace("/employee/dashboard");
  }, [loading, user, router]);

  const submit = async (values: FormValues) => {
    setError("");
    try {
      const response = await login(values.email, values.password);
      if (response.user.mustChangePassword) router.push("/change-password");
      else if (response.user.role === "admin") router.push("/admin/dashboard");
      else router.push("/employee/dashboard");
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Unable to sign in");
    }
  };

  return (
    <main className="grid min-h-screen grid-cols-1 bg-white lg:grid-cols-[1.1fr_0.9fr]">
      <section className="relative hidden overflow-hidden bg-slate-950 lg:block">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(59,130,246,0.35),_transparent_38%),linear-gradient(135deg,_#0f172a,_#1e293b)]" />
        <div className="relative flex h-full flex-col justify-between p-12 text-white">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-blue-600"><BriefcaseBusiness size={22} /></span>
            <span className="text-xl font-semibold">LessHR</span>
          </div>
          <div className="max-w-lg">
            <p className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-blue-300">People operations</p>
            <h1 className="text-5xl font-semibold leading-tight">A clearer way to manage every workday.</h1>
          </div>
          <p className="text-sm text-slate-400">Secure attendance and employee management for modern teams.</p>
        </div>
      </section>
      <section className="flex items-center justify-center p-6">
        <form onSubmit={form.handleSubmit(submit)} className="w-full max-w-md">
          <div className="mb-8 lg:hidden"><span className="grid h-11 w-11 place-items-center rounded-xl bg-blue-600 text-white"><BriefcaseBusiness size={22} /></span></div>
          <p className="text-sm font-semibold text-blue-600">Welcome back</p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight">Sign in to LessHR</h2>
          <p className="mt-2 text-sm text-slate-500">Use the account provided by your administrator.</p>
          {error && <div className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
          <label className="mt-8 block text-sm font-medium text-slate-700">Email address</label>
          <input type="email" autoComplete="email" className="mt-2 h-12 w-full rounded-lg border border-slate-300 px-4 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100" placeholder="you@company.com" {...form.register("email")} />
          {form.formState.errors.email && <p className="mt-1 text-xs text-red-600">{form.formState.errors.email.message}</p>}
          <label className="mt-5 block text-sm font-medium text-slate-700">Password</label>
          <div className="relative mt-2">
            <input type={showPassword ? "text" : "password"} autoComplete="current-password" className="h-12 w-full rounded-lg border border-slate-300 px-4 pr-12 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100" placeholder="Enter your password" {...form.register("password")} />
            <button type="button" onClick={() => setShowPassword((value) => !value)} className="absolute right-3 top-3 text-slate-400" aria-label="Toggle password visibility">{showPassword ? <EyeOff size={20} /> : <Eye size={20} />}</button>
          </div>
          {form.formState.errors.password && <p className="mt-1 text-xs text-red-600">{form.formState.errors.password.message}</p>}
          <button type="submit" disabled={form.formState.isSubmitting} className="mt-7 h-12 w-full rounded-lg bg-blue-600 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:bg-blue-700 disabled:opacity-60">{form.formState.isSubmitting ? "Signing in..." : "Sign in"}</button>
        </form>
      </section>
    </main>
  );
}
