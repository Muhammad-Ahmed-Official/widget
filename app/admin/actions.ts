"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { requireSettings } from "@/lib/settings";
import { deleteSite, getSite, saveSite } from "@/lib/store";
import { parseSite } from "@/lib/validate";
import { SITE_TYPES, type Site } from "@/sites/types";
import { siteFromTemplate } from "@/templates";

/** Saves a new chatbot under a free id based on its name, then opens it. */
async function create(site: Site): Promise<string> {
  const slug = site.name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 34)
    .replace(/^-|-$/g, "");
  const base = slug.length > 1 ? slug : "chatbot";
  for (let n = 1; n <= 50; n++) {
    const result = parseSite({ ...site, id: n === 1 ? base : `${base}-${n}`, revision: 0 });
    if (result.errors) return result.errors[0];
    if (await saveSite(result.site)) redirect(`/admin/${result.site.id}`);
  }
  return "Choose a different name.";
}

export async function createSite(_previous: string | null, form: FormData) {
  requireSettings();
  const type = SITE_TYPES.find((item) => item === form.get("type")) ?? "general";
  const name = String(form.get("name") ?? "").trim();
  return create(siteFromTemplate(type, "new", name, String(form.get("timezone") || "UTC")));
}

/** Leaves out anything that would send one client's visitors or messages to another. */
export async function duplicateSite(id: string) {
  requireSettings();
  const site = await getSite(id);
  if (!site) return "This chatbot no longer exists.";
  const name = `${site.name.slice(0, 53)} (copy)`;
  return create({ ...site, name, enabled: false, domains: [], contacts: [], webhook: "" });
}

export async function saveSettings(input: unknown): Promise<{ errors: string[] } | { site: Site }> {
  requireSettings();
  const result = parseSite(input);
  if (result.errors) return { errors: result.errors };
  // Revision 0 is only for new chatbots, so a deleted one cannot come back by saving an old tab.
  const saved = result.site.revision > 0 ? await saveSite(result.site) : null;
  if (!saved) {
    return { errors: ["Someone else changed or deleted this chatbot. Copy your edits, then reload the page."] };
  }
  refresh();
  return { site: saved };
}

export async function removeSite(id: string) {
  requireSettings();
  await deleteSite(id);
  redirect("/admin");
}
