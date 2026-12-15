import { cookies } from "next/headers";
import { siteUrl } from "./security";

export type CookieChoice = "essential" | "analytics";

const consentCookie = "mn-cookie-choice";
export const analyticsCookie = "av-guest";

export async function cookieChoice(): Promise<CookieChoice | undefined> {
  const value = (await cookies()).get(consentCookie)?.value;
  return value === "essential" || value === "analytics" ? value : undefined;
}

export async function saveCookieChoice(choice: CookieChoice) {
  const jar = await cookies();
  const options = { path: "/", httpOnly: true, sameSite: "lax", secure: siteUrl().protocol === "https:" } as const;
  jar.set(consentCookie, choice, { ...options, maxAge: 180 * 24 * 60 * 60 });
  if (choice === "essential") jar.set(analyticsCookie, "", { ...options, maxAge: 0 });
}
