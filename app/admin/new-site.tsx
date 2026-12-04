"use client";

import { useActionState } from "react";
import { createSite } from "./actions";
import { button, input } from "./ui";

type Option = { type: string; label: string; description: string; color: string };

export function NewSite({ options }: { options: Option[] }) {
  const [error, action, pending] = useActionState((previous: string | null, form: FormData) => {
    form.set("timezone", Intl.DateTimeFormat().resolvedOptions().timeZone);
    return createSite(previous, form);
  }, null);

  return (
    <form action={action} className="mt-4 rounded-2xl border border-slate-200 bg-white p-6">
      <label className="block max-w-sm text-sm font-semibold">
        Business name
        <input name="name" required maxLength={60} className={input} />
      </label>
      <fieldset className="mt-5">
        <legend className="text-sm font-semibold">Template</legend>
        <div className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {options.map((option, i) => (
            <label
              key={option.type}
              className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-300 p-4 has-checked:border-slate-900 has-checked:bg-slate-50"
            >
              <input type="radio" name="type" value={option.type} defaultChecked={i === 0} className="accent-slate-900" />
              <span className="flex-1">
                <span className="block font-semibold">{option.label}</span>
                <span className="block text-sm text-slate-600">{option.description}</span>
              </span>
              <span className="size-5 rounded-full" style={{ background: option.color }} />
            </label>
          ))}
        </div>
      </fieldset>
      {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
      <button disabled={pending} className={`${button} mt-5`}>{pending ? "Creating…" : "Create chatbot"}</button>
    </form>
  );
}
