"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { api } from "~/trpc/react";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const register = api.auth.register.useMutation({
    onSuccess: () => router.push("/login?registered=1"),
  });

  const fieldError = (f: keyof typeof form) =>
    register.error?.data?.zodError?.fieldErrors[f]?.[0];

  return (
    <div className="mx-auto max-w-sm">
      <h1 className="mb-6 text-2xl font-bold">Sign up</h1>
      <form
        className="card space-y-4 p-6"
        onSubmit={(e) => {
          e.preventDefault();
          register.mutate(form);
        }}
      >
        {(["name", "email", "password"] as const).map((f) => (
          <div key={f}>
            <label className="label" htmlFor={f}>
              {{ name: "Name", email: "Email", password: "Password (8+ characters)" }[f]}
            </label>
            <input
              id={f}
              type={f === "password" ? "password" : f === "email" ? "email" : "text"}
              required
              className="input"
              value={form[f]}
              onChange={(e) => setForm({ ...form, [f]: e.target.value })}
            />
            {fieldError(f) && <p className="mt-1 text-xs text-red-600">{fieldError(f)}</p>}
          </div>
        ))}
        {register.error && !register.error.data?.zodError && (
          <p className="text-sm text-red-600">{register.error.message}</p>
        )}
        <button className="btn w-full" disabled={register.isPending}>
          {register.isPending ? "Creating…" : "Create account"}
        </button>
      </form>
      <p className="mt-4 text-sm text-neutral-600">
        Already have an account? <Link href="/login" className="underline">Sign in</Link>
      </p>
    </div>
  );
}
