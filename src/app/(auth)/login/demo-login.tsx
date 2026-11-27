"use client";

import { useActionState } from "react";

import { type DEMO_ACCOUNTS } from "~/server/db/demo-accounts";
import { demoLoginAction } from "../actions";

type Account = Pick<(typeof DEMO_ACCOUNTS)[number], "key" | "name" | "email" | "role" | "note">;

export function DemoLogin({
  accounts,
  callbackUrl,
}: {
  accounts: readonly Account[];
  callbackUrl?: string;
}) {
  const [error, action, pending] = useActionState(demoLoginAction, null);

  const groups = [
    { title: "Sellers", list: accounts.filter((a) => a.role === "seller") },
    { title: "Buyers", list: accounts.filter((a) => a.role === "buyer") },
  ];

  return (
    <div className="card space-y-4 p-6">
      <div>
        <h2 className="font-semibold">Demo sign-in</h2>
        <p className="text-xs text-neutral-500">Sign in as a test account in one click</p>
      </div>
      {groups.map((g) => (
        <div key={g.title} className="space-y-2">
          <p className="text-xs font-medium uppercase tracking-wide text-neutral-500">{g.title}</p>
          {g.list.map((a) => (
            <form key={a.key} action={action}>
              <input type="hidden" name="account" value={a.key} />
              {callbackUrl && <input type="hidden" name="callbackUrl" value={callbackUrl} />}
              <button
                disabled={pending}
                className="flex w-full items-center justify-between gap-3 rounded-lg border border-neutral-200 px-3 py-2 text-left text-sm transition hover:border-neutral-900 hover:bg-neutral-50 disabled:opacity-50"
              >
                <span>
                  <span className="block font-medium">{a.name}</span>
                  <span className="block text-xs text-neutral-500">{a.email}</span>
                </span>
                <span className="shrink-0 text-xs text-neutral-500">{a.note}</span>
              </button>
            </form>
          ))}
        </div>
      ))}
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
