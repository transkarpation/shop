import { env } from "~/env";

/** Demo quick login: always on in dev, in production only with DEMO_LOGIN=true */
export function isDemoLoginEnabled() {
  return env.NODE_ENV !== "production" || env.DEMO_LOGIN === "true";
}
