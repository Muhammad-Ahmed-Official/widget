import { notFound } from "next/navigation";

/** The settings pages have no login, so they only work on your own computer, never online. */
export const settingsAllowed = process.env.NODE_ENV !== "production";

/** Call this in every settings page and every action. */
export function requireSettings() {
  if (!settingsAllowed) notFound();
}

/** A chatbot that is switched off can still be tried in the settings page. */
export function isPreview(request: Request) {
  const referer = request.headers.get("referer");
  return settingsAllowed && referer !== null && URL.canParse(referer) && new URL(referer).pathname.startsWith("/preview/");
}
