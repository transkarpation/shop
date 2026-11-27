import Link from "next/link";

import { DEMO_ACCOUNTS } from "~/server/db/demo-accounts";
import { isDemoLoginEnabled } from "~/server/demo";
import { DemoLogin } from "./demo-login";
import { LoginForm } from "./login-form";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string; registered?: string }>;
}) {
  const { callbackUrl, registered } = await searchParams;
  const demo = isDemoLoginEnabled();

  return (
    <div className={`mx-auto grid gap-8 ${demo ? "max-w-3xl md:grid-cols-2" : "max-w-sm"}`}>
      <div>
        <h1 className="mb-6 text-2xl font-bold">Sign in</h1>
        {registered && (
          <p className="mb-4 rounded-lg bg-green-50 p-3 text-sm text-green-800">
            Account created. You can sign in now.
          </p>
        )}
        <LoginForm callbackUrl={callbackUrl} />
        <p className="mt-4 text-sm text-neutral-600">
          No account yet?{" "}
          <Link href="/register" className="underline">Sign up</Link>
        </p>
      </div>

      {demo && (
        <div className="md:pt-14">
          <DemoLogin accounts={DEMO_ACCOUNTS} callbackUrl={callbackUrl} />
        </div>
      )}
    </div>
  );
}
