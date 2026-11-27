import { redirect } from "next/navigation";

import { auth } from "~/server/auth";

/** Для серверних сторінок: редірект на /login, якщо користувач не увійшов */
export async function requireSession(callbackUrl: string) {
  const session = await auth();
  if (!session?.user) redirect(`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`);
  return session;
}
