import { redirect } from "next/navigation";

import { auth } from "~/server/auth";

/** For server pages: redirect to /login when the user is not signed in */
export async function requireSession(callbackUrl: string) {
  const session = await auth();
  if (!session?.user) redirect(`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`);
  return session;
}
