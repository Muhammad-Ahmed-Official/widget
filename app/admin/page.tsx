import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireSettings } from "@/lib/settings";
import { listSites } from "@/lib/store";
import { SITE_TYPES } from "@/sites/types";
import { templates } from "@/templates";
import { NewSite } from "./new-site";

export const metadata: Metadata = { title: "Chatbots", description: "" };

export default function AdminPage() {
  requireSettings();
  const options = SITE_TYPES.map((type) => ({
    type,
    label: templates[type].label,
    description: templates[type].description,
    color: templates[type].theme.primary,
  }));

  return (
    <main className="min-h-dvh bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-5xl px-6 py-10">
        <h1 className="text-2xl font-bold">Chatbots</h1>
        <Suspense fallback={<p className="mt-6">Loading…</p>}>
          <SiteList />
        </Suspense>
        <h2 className="mt-10 text-lg font-bold">New chatbot</h2>
        <NewSite options={options} />
      </div>
    </main>
  );
}

async function SiteList() {
  const sites = await listSites();
  if (!sites.length) return null;
  return (
    <ul className="mt-6 divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white">
      {sites.map((site) => (
        <li key={site.id}>
          <Link href={`/admin/${site.id}`} className="flex items-center gap-4 px-6 py-4 hover:bg-slate-50">
            <span className="size-9 rounded-lg" style={{ background: site.theme.primary }} />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{site.name}</span>
              <span className="block truncate text-sm text-slate-600">
                {templates[site.type].label} · {site.domains[0] ?? "no website yet"}
              </span>
            </span>
            <span className={`text-sm font-semibold ${site.enabled ? "text-green-700" : "text-slate-500"}`}>
              {site.enabled ? "On" : "Off"}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
