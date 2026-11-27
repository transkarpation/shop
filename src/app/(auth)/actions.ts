"use server";

import { AuthError } from "next-auth";

import { signIn } from "~/server/auth";
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from "~/server/db/demo-accounts";
import { isDemoLoginEnabled } from "~/server/demo";

export async function loginAction(
  _prev: string | null,
  formData: FormData,
): Promise<string | null> {
  try {
    await signIn("credentials", {
      email: formData.get("email"),
      password: formData.get("password"),
      redirectTo: safeRedirect(formData.get("callbackUrl")),
    });
    return null;
  } catch (error) {
    // On success signIn throws NEXT_REDIRECT, which must be rethrown
    if (error instanceof AuthError) return "Invalid email or password";
    throw error;
  }
}

/** One-click sign-in as a demo account (only when demo login is enabled) */
export async function demoLoginAction(
  _prev: string | null,
  formData: FormData,
): Promise<string | null> {
  if (!isDemoLoginEnabled()) return "Demo sign-in is disabled";

  const account = DEMO_ACCOUNTS.find((a) => a.key === formData.get("account"));
  if (!account) return "Unknown demo account";

  try {
    await signIn("credentials", {
      email: account.email,
      password: DEMO_PASSWORD,
      redirectTo: safeRedirect(formData.get("callbackUrl"), account.role === "seller" ? "/dashboard" : "/"),
    });
    return null;
  } catch (error) {
    if (error instanceof AuthError) return "Demo account not found. Run pnpm db:seed";
    throw error;
  }
}

/** Allow only same-site paths to prevent open redirects */
function safeRedirect(value: FormDataEntryValue | null, fallback = "/") {
  return typeof value === "string" && value.startsWith("/") && !value.startsWith("//")
    ? value
    : fallback;
}
