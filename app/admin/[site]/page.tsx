import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireSettings } from "@/lib/settings";
import { getSite } from "@/lib/store";
import { Editor } from "./editor";

export const metadata: Metadata = { title: "Edit chatbot", description: "" };

export default function SitePage({ params }: PageProps<"/admin/[site]">) {
  requireSettings();
  return (
    <main className="min-h-dvh bg-slate-50 text-slate-900">
      <Suspense fallback={<p className="p-10">Loading…</p>}>
        <LoadSite params={params} />
      </Suspense>
    </main>
  );
}

async function LoadSite({ params }: Pick<PageProps<"/admin/[site]">, "params">) {
  const site = await getSite((await params).site);
  if (!site) notFound();
  const timezones = [...new Set([site.timezone, "UTC", ...Intl.supportedValuesOf("timeZone")])].sort();
  return <Editor key={site.id} saved={site} timezones={timezones} />;
}
