"use client";

import { useActionState } from "react";

import { loginAction } from "../actions";

export function LoginForm({ callbackUrl }: { callbackUrl?: string }) {
  const [error, action, pending] = useActionState(loginAction, null);

  return (
    <form action={action} className="card space-y-4 p-6">
      <input type="hidden" name="callbackUrl" value={callbackUrl ?? "/"} />
      <div>
        <label className="label" htmlFor="email">Email</label>
        <input id="email" name="email" type="email" required className="input" />
      </div>
      <div>
        <label className="label" htmlFor="password">Password</label>
        <input id="password" name="password" type="password" required className="input" />
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button className="btn w-full" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
