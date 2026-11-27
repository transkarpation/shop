"use server";

import { AuthError } from "next-auth";

import { signIn } from "~/server/auth";

export async function loginAction(
  _prev: string | null,
  formData: FormData,
): Promise<string | null> {
  try {
    await signIn("credentials", {
      email: formData.get("email"),
      password: formData.get("password"),
      redirectTo: (formData.get("callbackUrl") as string) || "/",
    });
    return null;
  } catch (error) {
    // signIn кидає NEXT_REDIRECT при успіху — його треба пробросити далі
    if (error instanceof AuthError) return "Невірний email або пароль";
    throw error;
  }
}
