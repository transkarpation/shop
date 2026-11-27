import Link from "next/link";

import { LoginForm } from "./login-form";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string; registered?: string }>;
}) {
  const { callbackUrl, registered } = await searchParams;

  return (
    <div className="mx-auto max-w-sm">
      <h1 className="mb-6 text-2xl font-bold">Вхід</h1>
      {registered && (
        <p className="mb-4 rounded-lg bg-green-50 p-3 text-sm text-green-800">
          Акаунт створено. Тепер увійдіть.
        </p>
      )}
      <LoginForm callbackUrl={callbackUrl} />
      <p className="mt-4 text-sm text-neutral-600">
        Немає акаунта?{" "}
        <Link href="/register" className="underline">Зареєструватися</Link>
      </p>
    </div>
  );
}
