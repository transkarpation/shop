"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { api } from "~/trpc/react";

function slugify(s: string) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

export function NewStoreForm() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", slug: "", description: "", logoUrl: "" });
  const [slugTouched, setSlugTouched] = useState(false);

  const create = api.store.create.useMutation({
    onSuccess: (store) => router.push(`/dashboard/${store.slug}`),
  });
  const err = (f: keyof typeof form) => create.error?.data?.zodError?.fieldErrors[f]?.[0];

  return (
    <form
      className="card space-y-4 p-6"
      onSubmit={(e) => {
        e.preventDefault();
        create.mutate(form);
      }}
    >
      <div>
        <label className="label">Назва</label>
        <input
          className="input"
          required
          value={form.name}
          onChange={(e) =>
            setForm({
              ...form,
              name: e.target.value,
              slug: slugTouched ? form.slug : slugify(e.target.value),
            })
          }
        />
        {err("name") && <p className="mt-1 text-xs text-red-600">{err("name")}</p>}
      </div>
      <div>
        <label className="label">Адреса магазину</label>
        <div className="flex items-center gap-1 text-sm text-neutral-500">
          /stores/
          <input
            className="input"
            required
            value={form.slug}
            onChange={(e) => {
              setSlugTouched(true);
              setForm({ ...form, slug: e.target.value });
            }}
          />
        </div>
        {err("slug") && <p className="mt-1 text-xs text-red-600">{err("slug")}</p>}
      </div>
      <div>
        <label className="label">Опис</label>
        <textarea className="input" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
      </div>
      <div>
        <label className="label">URL логотипу (необов&apos;язково)</label>
        <input className="input" type="url" value={form.logoUrl} onChange={(e) => setForm({ ...form, logoUrl: e.target.value })} />
      </div>
      {create.error && !create.error.data?.zodError && (
        <p className="text-sm text-red-600">{create.error.message}</p>
      )}
      <button className="btn w-full" disabled={create.isPending}>
        {create.isPending ? "Створюємо…" : "Створити магазин"}
      </button>
    </form>
  );
}
