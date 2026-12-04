"use client";

import Link from "next/link";
import { type ReactNode, useEffect, useState, useTransition } from "react";
import { type Contact, type QA, SITE_ICONS, type Site, type WeekHours } from "@/sites/types";
import { duplicateSite, removeSite, saveSettings } from "../actions";
import { button, input, quiet } from "../ui";
import { Install } from "./install";

// While editing, an answer can switch between text and an automatic reply.
type Entry = Omit<QA, "answer" | "action"> & { answer?: string; action?: "open-status" | "contact" };
type Draft = Omit<Site, "qa"> & { qa: Entry[] };

const TABS = ["Business", "Look", "Fixed Q&A", "AI", "Contact", "Install"] as const;
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const OPEN = { open: "09:00", close: "17:00" };

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block text-sm font-semibold">
      {label}
      {hint && <span className="block font-normal text-slate-600">{hint}</span>}
      {children}
    </label>
  );
}

/** A text box with one item per line. */
function Lines({ value, onChange, rows = 2 }: { value?: string[]; onChange: (lines: string[]) => void; rows?: number }) {
  return (
    <textarea
      rows={rows}
      className={input}
      value={(value ?? []).join("\n")}
      onChange={(e) => onChange(e.target.value.split("\n"))}
    />
  );
}

function move<T>(items: T[], from: number, to: number) {
  const next = [...items];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

export function Editor({ saved, timezones }: { saved: Site; timezones: string[] }) {
  const [site, setSite] = useState<Draft>(saved);
  const [tab, setTab] = useState<(typeof TABS)[number]>("Business");
  const [errors, setErrors] = useState<string[]>([]);
  const [dirty, setDirty] = useState(false);
  const [newest, setNewest] = useState("");
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, [dirty]);

  const set = (change: Partial<Draft>) => {
    setSite((current) => ({ ...current, ...change }));
    setDirty(true);
  };
  const setQA = (index: number, change: Partial<Entry>) =>
    set({ qa: site.qa.map((entry, i) => (i === index ? { ...entry, ...change } : entry)) });
  const setContact = (index: number, change: Partial<Contact>) =>
    set({ contacts: site.contacts.map((contact, i) => (i === index ? { ...contact, ...change } : contact)) });
  const setDay = (index: number, day: WeekHours[number]) =>
    set({ hours: site.hours?.map((old, i) => (i === index ? day : old)) as WeekHours });

  const save = () =>
    startTransition(async () => {
      const result = await saveSettings(site);
      if ("errors" in result) return setErrors(result.errors);
      setErrors([]);
      setSite(result.site);
      setDirty(false);
    });

  const blanks = new Set(JSON.stringify(site).match(/<<[^<>]*>>/g)).size;

  return (
    <div className="mx-auto max-w-7xl px-6 py-8">
      <header className="flex flex-wrap items-center gap-4">
        <div className="min-w-0 flex-1">
          <Link href="/admin" className="text-sm text-slate-600 hover:underline">All chatbots</Link>
          <h1 className="truncate text-2xl font-bold">{site.name || "Untitled"}</h1>
        </div>
        <label className="flex cursor-pointer items-center gap-2 font-semibold">
          <input
            type="checkbox"
            className="size-5 accent-green-700"
            checked={site.enabled}
            onChange={(e) => set({ enabled: e.target.checked })}
          />
          Switched on
        </label>
        <button className={button} disabled={pending || !dirty} onClick={save}>
          {pending ? "Saving…" : dirty ? "Save" : "Saved"}
        </button>
      </header>

      {errors.length > 0 && (
        <ul role="alert" className="mt-4 rounded-xl border border-red-300 bg-red-50 px-5 py-3 text-red-800">
          {errors.map((error) => <li key={error}>{error}</li>)}
        </ul>
      )}
      {blanks > 0 && (
        <p className="mt-4 rounded-xl border border-amber-300 bg-amber-50 px-5 py-3">
          {blanks === 1 ? "1 blank" : `${blanks} blanks`} left to fill in. Look for text like {"<<your prices>>"} under
          Fixed Q&A and AI.
        </p>
      )}

      <div className="mt-6 grid items-start gap-8 xl:grid-cols-[minmax(0,1fr)_500px]">
        <div>
          <nav className="flex flex-wrap gap-1 border-b border-slate-300">
            {TABS.map((name) => (
              <button
                key={name}
                aria-current={tab === name ? "page" : undefined}
                onClick={() => setTab(name)}
                className={`-mb-px cursor-pointer border-b-2 px-3 py-2 font-semibold ${
                  tab === name ? "border-slate-900" : "border-transparent text-slate-600 hover:text-slate-900"
                }`}
              >
                {name}
              </button>
            ))}
          </nav>

          <div className="mt-6 space-y-5">
            {tab === "Business" && (
              <>
                <Field label="Business name">
                  <input className={input} value={site.name} onChange={(e) => set({ name: e.target.value })} />
                </Field>
                <Field
                  label="Website addresses"
                  hint="One per line, such as yourshop.com. The chatbot only works on these websites."
                >
                  <Lines value={site.domains} onChange={(domains) => set({ domains })} />
                </Field>
                <Field label="Timezone">
                  <select className={input} value={site.timezone} onChange={(e) => set({ timezone: e.target.value })}>
                    {timezones.map((zone) => <option key={zone}>{zone}</option>)}
                  </select>
                </Field>
                <label className="flex items-center gap-2 text-sm font-semibold">
                  <input
                    type="checkbox"
                    checked={Boolean(site.hours)}
                    onChange={(e) => set({ hours: e.target.checked ? [null, OPEN, OPEN, OPEN, OPEN, OPEN, null] : null })}
                  />
                  This business has opening hours
                </label>
                {site.hours?.map((day, i) => (
                  <div key={DAYS[i]} className="flex h-10 items-center gap-3 text-sm">
                    <label className="flex w-32 items-center gap-2">
                      <input type="checkbox" checked={Boolean(day)} onChange={(e) => setDay(i, e.target.checked ? OPEN : null)} />
                      {DAYS[i]}
                    </label>
                    {day ? (
                      <>
                        <input
                          type="time"
                          aria-label={`${DAYS[i]} opens`}
                          className={`${input} max-w-32`}
                          value={day.open}
                          onChange={(e) => setDay(i, { ...day, open: e.target.value })}
                        />
                        to
                        <input
                          type="time"
                          aria-label={`${DAYS[i]} closes`}
                          className={`${input} max-w-32`}
                          value={day.close}
                          onChange={(e) => setDay(i, { ...day, close: e.target.value })}
                        />
                      </>
                    ) : (
                      <span className="text-slate-600">Closed</span>
                    )}
                  </div>
                ))}
              </>
            )}

            {tab === "Look" && (
              <>
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Main colour" hint="White text must be readable on it.">
                    <input
                      type="color"
                      className={`${input} h-11`}
                      value={site.theme.primary}
                      onChange={(e) => set({ theme: { ...site.theme, primary: e.target.value } })}
                    />
                  </Field>
                  <Field label="Second colour" hint="The main colour fades into this one.">
                    <input
                      type="color"
                      className={`${input} h-11`}
                      value={site.theme.secondary}
                      onChange={(e) => set({ theme: { ...site.theme, secondary: e.target.value } })}
                    />
                  </Field>
                  <Field label="Icon">
                    <select
                      className={`${input} capitalize`}
                      value={site.icon}
                      onChange={(e) => set({ icon: e.target.value as Site["icon"] })}
                    >
                      {SITE_ICONS.map((icon) => <option key={icon}>{icon}</option>)}
                    </select>
                  </Field>
                  <Field label="Position">
                    <select
                      className={input}
                      value={site.position}
                      onChange={(e) => set({ position: e.target.value as Site["position"] })}
                    >
                      <option value="right">Bottom right</option>
                      <option value="left">Bottom left</option>
                    </select>
                  </Field>
                </div>
                <Field label="Logo link" hint="Optional square image, starting with https://. Replaces the icon.">
                  <input type="url" className={input} value={site.logoUrl} onChange={(e) => set({ logoUrl: e.target.value })} />
                </Field>
                <Field label="Button text">
                  <input className={input} maxLength={30} value={site.launcher} onChange={(e) => set({ launcher: e.target.value })} />
                </Field>
                <Field label="Status line">
                  <input className={input} maxLength={50} value={site.status} onChange={(e) => set({ status: e.target.value })} />
                </Field>
                <Field label="Welcome messages" hint="One per line, up to four.">
                  <Lines rows={4} value={site.greeting} onChange={(greeting) => set({ greeting })} />
                </Field>
              </>
            )}

            {tab === "Fixed Q&A" && (
              <>
                <p className="text-slate-600">These answers are sent straight away, without using the AI.</p>
                {site.qa.map((entry, i) => (
                  <details key={entry.id} open={entry.id === newest} className="rounded-xl border border-slate-200 bg-white">
                    <summary className="cursor-pointer px-5 py-3 font-semibold">{entry.question || "New question"}</summary>
                    <div className="space-y-4 border-t border-slate-200 p-5">
                      <Field label="Question">
                        <input className={input} value={entry.question} onChange={(e) => setQA(i, { question: e.target.value })} />
                      </Field>
                      <Field label="Reply with">
                        <select
                          className={input}
                          value={entry.action ?? "text"}
                          onChange={(e) =>
                            setQA(i, { action: e.target.value === "text" ? undefined : (e.target.value as Entry["action"]) })
                          }
                        >
                          <option value="text">My answer</option>
                          <option value="open-status">Whether we are open now</option>
                          <option value="contact">The contact options</option>
                        </select>
                      </Field>
                      {!entry.action && (
                        <Field label="Answer">
                          <textarea
                            rows={3}
                            className={input}
                            value={entry.answer ?? ""}
                            onChange={(e) => setQA(i, { answer: e.target.value })}
                          />
                        </Field>
                      )}
                      <Field label="Other ways to ask it" hint="One per line.">
                        <Lines rows={3} value={entry.aliases} onChange={(aliases) => setQA(i, { aliases })} />
                      </Field>
                      <Field
                        label="Only on these pages"
                        hint="Optional, one per line: /menu for one page, /shop/* for a section."
                      >
                        <Lines rows={1} value={entry.pages} onChange={(pages) => setQA(i, { pages })} />
                      </Field>
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="mr-auto flex items-center gap-2 text-sm font-semibold">
                          <input type="checkbox" checked={Boolean(entry.chip)} onChange={(e) => setQA(i, { chip: e.target.checked })} />
                          Show as a quick button
                        </label>
                        <button className={quiet} disabled={i === 0} onClick={() => set({ qa: move(site.qa, i, i - 1) })}>
                          Move up
                        </button>
                        <button
                          className={quiet}
                          disabled={i === site.qa.length - 1}
                          onClick={() => set({ qa: move(site.qa, i, i + 1) })}
                        >
                          Move down
                        </button>
                        <button className={quiet} onClick={() => set({ qa: site.qa.filter((_, n) => n !== i) })}>Remove</button>
                      </div>
                    </div>
                  </details>
                ))}
                <button
                  className={quiet}
                  onClick={() => {
                    const id = crypto.randomUUID().slice(0, 8);
                    setNewest(id);
                    set({ qa: [...site.qa, { id, question: "", answer: "" }] });
                  }}
                >
                  Add a question
                </button>
              </>
            )}

            {tab === "AI" && (
              <>
                <Field
                  label="Instructions"
                  hint="How the AI should behave. {{business_name}} and {{website}} are filled in for you."
                >
                  <textarea
                    rows={7}
                    maxLength={4000}
                    className={input}
                    value={site.instructions}
                    onChange={(e) => set({ instructions: e.target.value })}
                  />
                </Field>
                <Field
                  label="Business information"
                  hint="Products, prices, delivery, returns, policies. The AI only answers from this and your fixed Q&A."
                >
                  <textarea
                    rows={16}
                    maxLength={20000}
                    className={input}
                    value={site.knowledge}
                    onChange={(e) => set({ knowledge: e.target.value })}
                  />
                </Field>
                <p className="text-sm text-slate-600">
                  The AI is always told not to guess, and to offer your contact options when it isn’t sure.
                  {site.type === "dental" &&
                    " For dental clinics it is also told never to diagnose, and to send urgent problems to the clinic."}
                </p>
              </>
            )}

            {tab === "Contact" && (
              <>
                {site.contacts.map((contact, i) => (
                  <div key={i} className="grid gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-2">
                    <Field label="Type">
                      <select
                        className={input}
                        value={contact.icon}
                        onChange={(e) => setContact(i, { icon: e.target.value as Contact["icon"], href: "" })}
                      >
                        <option value="phone">Phone</option>
                        <option value="mail">Email</option>
                        <option value="message">Link (WhatsApp, booking page)</option>
                      </select>
                    </Field>
                    <Field label="Title">
                      <input className={input} value={contact.label} onChange={(e) => setContact(i, { label: e.target.value })} />
                    </Field>
                    <Field
                      label={
                        contact.icon === "phone" ? "Phone number" : contact.icon === "mail" ? "Email address" : "Short description"
                      }
                    >
                      <input className={input} value={contact.detail} onChange={(e) => setContact(i, { detail: e.target.value })} />
                    </Field>
                    {contact.icon === "message" && (
                      <Field label="Link">
                        <input
                          type="url"
                          placeholder="https://"
                          className={input}
                          value={contact.href}
                          onChange={(e) => setContact(i, { href: e.target.value })}
                        />
                      </Field>
                    )}
                    <div className="sm:col-span-2">
                      <button className={quiet} onClick={() => set({ contacts: site.contacts.filter((_, n) => n !== i) })}>
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
                <button
                  className={quiet}
                  onClick={() => set({ contacts: [...site.contacts, { icon: "phone", label: "Call us", detail: "", href: "" }] })}
                >
                  Add a contact option
                </button>
                <Field
                  label="Send “Leave a message” to"
                  hint="Optional webhook link from a service such as Zapier or Make. The form is hidden when this is empty."
                >
                  <input
                    type="url"
                    placeholder="https://"
                    className={input}
                    value={site.webhook}
                    onChange={(e) => set({ webhook: e.target.value })}
                  />
                </Field>
              </>
            )}

            {tab === "Install" && <Install id={site.id} live={saved.enabled} domains={saved.domains} />}
          </div>

          <footer className="mt-10 flex gap-2 border-t border-slate-300 pt-5">
            <button
              className={quiet}
              disabled={pending || dirty}
              onClick={() => startTransition(async () => setErrors([await duplicateSite(site.id)]))}
            >
              Duplicate
            </button>
            <button
              className={`${quiet} text-red-700`}
              disabled={pending}
              onClick={() => {
                if (confirm(`Delete ${site.name}? This cannot be undone.`)) startTransition(() => removeSite(site.id));
              }}
            >
              Delete
            </button>
          </footer>
        </div>

        <section className="xl:sticky xl:top-6">
          <h2 className="text-sm font-semibold">Preview of saved settings</h2>
          <iframe
            key={site.revision}
            title="Chatbot preview"
            src={`/preview/${site.id}`}
            className="mt-2 h-[740px] w-full rounded-2xl border border-slate-200 bg-white"
          />
        </section>
      </div>
    </div>
  );
}
