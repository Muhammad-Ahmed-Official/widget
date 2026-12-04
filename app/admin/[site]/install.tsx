"use client";

import { type ReactNode, useState } from "react";
import { input, quiet } from "../ui";

const STORAGE_KEY = "chat-server-address";
const PLATFORMS = ["WordPress", "Shopify", "Other website"] as const;

function Code({ children }: { children: string }) {
  const [copied, setCopied] = useState("");
  return (
    <div className="my-2">
      <pre className="overflow-x-auto rounded-xl bg-slate-900 p-4 text-sm text-white">{children}</pre>
      <button className={`${quiet} mt-2`} onClick={() => navigator.clipboard.writeText(children).then(() => setCopied(children))}>
        {copied === children ? "Copied" : "Copy"}
      </button>
    </div>
  );
}

function Step({ number, title, children }: { number: number; title: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5">
      <h3 className="text-lg font-bold">{number}. {title}</h3>
      <div className="mt-2 space-y-3">{children}</div>
    </section>
  );
}

const Steps = ({ children }: { children: ReactNode }) => <ol className="list-decimal space-y-2 pl-5">{children}</ol>;

// Only shown after a click, so the browser's storage is always available.
export function Install({ id, live, domains }: { id: string; live: boolean; domains: string[] }) {
  const [address, setAddress] = useState(() => localStorage.getItem(STORAGE_KEY) ?? "");
  const [platform, setPlatform] = useState<(typeof PLATFORMS)[number]>("WordPress");
  const server = address.trim().replace(/\/+$/, "") || "https://your-project.vercel.app";
  const code = `<script>window.ChatWidgetConfig = { site: "${id}", api: "${server}" };</script>\n<script src="${server}/widget.js" async></script>`;

  return (
    <>
      <section>
        <h3 className="text-lg font-bold">How it works</h3>
        <p className="mt-1">
          You add a small piece of code to the website once, and the chat button appears on its pages. When a visitor asks
          something, your fixed Q&A answers first. If there is no match, the AI answers from your business information. If
          the AI isn’t sure, the visitor sees your contact options.
        </p>
        <p className="mt-2">Changes you save here later show up on the website without adding the code again.</p>
      </section>

      <Step number={1} title="Put this project online">
        <p>Do this once. All your chatbots use the same address.</p>
        <details>
          <summary className="cursor-pointer font-semibold">Show me how</summary>
          <div className="mt-2">
            <Steps>
              <li>Upload this project to GitHub, then import it at vercel.com/new.</li>
              <li>In the Vercel project, open Storage and connect an Upstash Redis database.</li>
              <li>In Settings, open Environment Variables. Add <code>AI_PROVIDER</code> and your AI key, such as <code>GROQ_API_KEY</code>.</li>
              <li>Deploy again so the new settings are used.</li>
              <li>Copy the database address and token from Vercel into the <code>.env</code> file on this computer, then restart <code>npm run dev</code>.</li>
            </Steps>
            <p className="mt-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-2">
              Chatbots made before the last step stay on this computer and are not copied online. Connect the database before
              you set up your real chatbots.
            </p>
          </div>
        </details>
        <label className="block text-sm font-semibold">
          Your online address
          <input
            type="url"
            placeholder="https://your-project.vercel.app"
            className={input}
            value={address}
            onChange={(event) => {
              setAddress(event.target.value);
              localStorage.setItem(STORAGE_KEY, event.target.value);
            }}
          />
        </label>
      </Step>

      <Step number={2} title="Get this chatbot ready">
        <ul className="space-y-1">
          <li>
            <b className={domains.length ? "text-green-700" : "text-amber-700"}>{domains.length ? "Done" : "To do"}</b>{" "}
            {domains.length ? `Works on ${domains.join(", ")}` : "Add the website address in the Business tab"}
          </li>
          <li>
            <b className={live ? "text-green-700" : "text-amber-700"}>{live ? "Done" : "To do"}</b>{" "}
            {live ? "Switched on" : "Tick “Switched on” at the top, then Save"}
          </li>
        </ul>
      </Step>

      <Step number={3} title="Add it to the website">
        <div className="flex flex-wrap gap-2">
          {PLATFORMS.map((name) => (
            <button
              key={name}
              aria-pressed={platform === name}
              onClick={() => setPlatform(name)}
              className={`${quiet} aria-pressed:border-slate-900 aria-pressed:bg-slate-100`}
            >
              {name}
            </button>
          ))}
        </div>

        {platform === "WordPress" && (
          <Steps>
            <li>On this computer, open the project’s <code>integrations</code> folder. Right-click the <code>wordpress</code> folder and compress it to a ZIP file.</li>
            <li>In WordPress, open Plugins, Add New Plugin, then Upload Plugin. Choose the ZIP file, install it and activate it.</li>
            <li>Open Settings, then AI Chat Widget. Enter these details and save.<Code>{`Server address: ${server}\nChatbot id: ${id}`}</Code></li>
          </Steps>
        )}
        {platform === "Shopify" && (
          <Steps>
            <li>In Shopify, open Online Store, then Themes.</li>
            <li>Next to your theme, open the three-dot menu and choose Edit code.</li>
            <li>Open <code>theme.liquid</code> in the Layout folder and find <code>{"</body>"}</code> near the end.</li>
            <li>Paste this code on the line above it, then save.<Code>{code}</Code></li>
            <li>If you change theme later, add the code to the new theme too.</li>
          </Steps>
        )}
        {platform === "Other website" && (
          <Steps>
            <li>Open the website’s HTML or its “custom code” setting.</li>
            <li>Paste this code just before <code>{"</body>"}</code>, then save and publish.<Code>{code}</Code></li>
          </Steps>
        )}
      </Step>

      <Step number={4} title="Check that it works">
        <p>Open the website and look for the chat button in the bottom corner. Ask one of your fixed questions, then one that isn’t in the list.</p>
        <p className="font-semibold">If the chat button doesn’t appear:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>Check that both items in step 2 say Done.</li>
          <li>Wait a minute, then refresh the page.</li>
          <li>If the website uses a caching plugin, clear its cache.</li>
          <li>Check that the online address in step 1 is correct.</li>
        </ul>
      </Step>
    </>
  );
}
