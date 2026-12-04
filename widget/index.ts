import type { PublicSite, Reply } from "../sites/types.ts";

// Filled in by scripts/build-widget.mjs.
declare const __CSS__: string;

type Message = { from: "bot" | "user"; text: string; at: number; contact?: boolean; greeting?: boolean };
type Config = { site?: string; api?: string; open?: boolean };
type Child = Node | string;

/** How long the typing dots show before each welcome message. */
const GREETING_DELAY_MS = 1100;

const page = window as Window & { ChatWidgetConfig?: Config; __chatWidgetLoaded?: boolean };

const ICONS = {
  chat: "M4 3h16a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H8l-6 4V5a2 2 0 0 1 2-2zM7.5 9.2a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8zM12 9.2a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8zM16.5 9.2a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8z",
  coffee: "M17 8h1a4 4 0 0 1 0 8h-1M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4zM8 2v2.5M12 2v2.5",
  tooth:
    "M12 5.5c-1.5-1.3-3-2-4.5-2C4.7 3.5 3 5.6 3 8.3c0 2.3 1 3.6 1.5 5.7.6 2.6.7 7 2.7 7 2.2 0 1.6-5.5 4.8-5.5s2.6 5.5 4.8 5.5c2 0 2.1-4.4 2.7-7 .5-2.1 1.5-3.4 1.5-5.7 0-2.7-1.7-4.8-4.5-4.8-1.5 0-3 .7-4.5 2z",
  shirt: "M8 3 3 6l2 5 2-1v11h10V10l2 1 2-5-5-3a4 4 0 0 1-8 0z",
  bag: "M6 8h12l1.2 13H4.8zM9 11V6a3 3 0 0 1 6 0v5",
  send: "M21.5 2.5 2.5 10.6l7.9 3 3 7.9z",
  close: "M18 6 6 18M6 6l12 12",
  user: "M20 21a8 8 0 0 0-16 0M12 13a5 5 0 1 0 0-10 5 5 0 0 0 0 10z",
  restart: "M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5",
  down: "m6 9 6 6 6-6",
  mail: "M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM2.5 7.5 12 13.5l9.5-6",
  message: "M21 11.5a8.5 8.5 0 0 1-12.4 7.5L3 21l2-5.6a8.5 8.5 0 1 1 16-3.9zM8.5 10h7M8.5 13.5h4.5",
  phone:
    "M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z",
};

function icon(name: keyof typeof ICONS) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  const path = document.createElementNS(ns, "path");
  const solid = name === "chat" || name === "send";
  const attributes = solid
    ? { fill: "currentColor", "fill-rule": "evenodd" }
    : { fill: "none", stroke: "currentColor", "stroke-width": "2", "stroke-linecap": "round", "stroke-linejoin": "round" };
  for (const [key, value] of Object.entries(attributes)) path.setAttribute(key, value);
  path.setAttribute("d", ICONS[name]);
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.append(path);
  return svg;
}

/** Creates an element. Text is always added as text, never as HTML. */
function h<K extends keyof HTMLElementTagNameMap>(tag: K, attributes: Record<string, string> = {}, ...children: Child[]) {
  const element = document.createElement(tag);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  element.append(...children);
  return element;
}

function iconButton(name: keyof typeof ICONS, label: string, onClick: () => void) {
  const button = h("button", { type: "button", "aria-label": label, title: label }, icon(name));
  button.addEventListener("click", onClick);
  return button;
}

function readConfig() {
  const current = document.currentScript as HTMLScriptElement | null;
  const script = current?.dataset.site
    ? current
    : document.querySelector<HTMLScriptElement>('script[data-site][src*="widget.js"]');
  const site = page.ChatWidgetConfig?.site || script?.dataset.site;
  const api = page.ChatWidgetConfig?.api || script?.src;
  return site && api ? { site, api: new URL(api, location.href).origin } : null;
}

function mount(site: PublicSite, api: string) {
  const storageKey = `chat-widget:${site.id}`;
  let messages: Message[] = [];
  let pending: AbortController | null = null;
  let greetings: string[] = [];
  let greetingTimer = 0;
  let greetingDots: HTMLElement | null = null;

  const host = h("div");
  const shadow = host.attachShadow({ mode: "open" });
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(__CSS__);
  shadow.adoptedStyleSheets = [sheet];

  function badge() {
    if (!site.logoUrl) return icon(site.icon);
    const logo = h("img", { src: site.logoUrl, alt: "" });
    logo.addEventListener("error", () => logo.replaceWith(site.initials));
    return logo;
  }
  const list = h("div", { class: "messages" });
  const announcer = h("div", { class: "sr", "aria-live": "polite" });
  const input = h("input", {
    type: "text", placeholder: "Type your message…", "aria-label": "Type your message", maxlength: "500", autocomplete: "off",
  });
  const send = h("button", { type: "submit", "aria-label": "Send" }, icon("send"));
  const composer = h("form", { class: "composer" }, input, send);
  const chips = h("div", { class: "chips" });
  for (const chip of site.chips) {
    const button = h("button", { type: "button" }, chip.label);
    button.addEventListener("click", () => ask(chip.label, chip.id));
    chips.append(button);
  }

  const contactId = site.contactId;
  const header = h(
    "div", { class: "header" },
    h("div", { class: "brand", "aria-hidden": "true" }, badge()),
    h("div", { class: "title" }, h("b", {}, site.name), h("span", {}, site.status)),
    ...(contactId ? [iconButton("user", "Talk to a person", () => ask("Talk to a person", contactId))] : []),
    iconButton("restart", "Start again", restart),
    iconButton("down", "Close chat", () => toggle(false)),
  );
  const panel = h(
    "div", { class: "panel", role: "dialog", "aria-label": `${site.name} chat`, tabindex: "-1" },
    header, list, chips, composer, announcer,
  );
  const launcher = h(
    "button", { class: "launcher", type: "button", "aria-label": site.launcher, "aria-expanded": "false" },
    h("span", { class: "icons" }, icon("chat"), icon("close")),
    h("span", { class: "label" }, site.launcher),
  );
  const root = h("div", { class: `root ${site.position}` }, panel, launcher);
  root.style.setProperty("--primary", site.theme.primary);
  root.style.setProperty("--secondary", site.theme.secondary);

  function toggle(open: boolean, focus = true) {
    root.classList.toggle("open", open);
    launcher.setAttribute("aria-expanded", String(open));
    launcher.setAttribute("aria-label", open ? "Close chat" : site.launcher);
    if (!open) return launcher.focus();
    if (!focus) return list.childElementCount ? undefined : greet();
    if (!messages.length && !greetings.length) greet();
    list.scrollTop = list.scrollHeight;
    // On phones, focusing the text box would open the keyboard over the chat.
    (matchMedia("(pointer: fine)").matches ? input : panel).focus();
  }

  function save() {
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(messages.slice(-50)));
    } catch {
      // Storage can be blocked. The chat still works without it.
    }
  }

  function addRow(from: Message["from"], content: HTMLElement) {
    const first = from === "bot" && !list.lastElementChild?.classList.contains("bot");
    const row = h("div", { class: `row ${from}${first ? " first" : ""}` }, content);
    if (first) row.prepend(h("div", { class: "avatar", "aria-hidden": "true" }, badge()));
    list.append(row);
    list.scrollTop = list.scrollHeight;
    return row;
  }

  function render(message: Message) {
    const time = new Date(message.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    addRow(message.from, h("div", { class: "bubble" }, message.text, h("time", {}, time)));
    if (message.contact && (site.contacts.length || site.leaveMessage)) addRow("bot", contactCard());
  }

  function add(message: Message) {
    messages.push(message);
    render(message);
    save();
  }

  function card(name: keyof typeof ICONS, label: string, detail: string): Child[] {
    return [h("span", { class: "tile" }, icon(name)), h("span", {}, h("b", {}, label), h("small", {}, detail))];
  }

  function contactCard() {
    const box = h("div", { class: "contact" });
    for (const contact of site.contacts) {
      const link = h("a", { class: "card", href: contact.href }, ...card(contact.icon, contact.label, contact.detail));
      if (contact.href.startsWith("http")) {
        link.target = "_blank";
        link.rel = "noopener";
      }
      box.append(link);
    }
    if (site.leaveMessage) {
      const button = h("button", { class: "card", type: "button" }, ...card("mail", "Leave a message", "We usually reply within a few hours"));
      button.addEventListener("click", () => {
        const form = contactForm();
        addRow("bot", form);
        form.querySelector("input")?.focus();
      });
      box.append(button);
    }
    return box;
  }

  function contactForm() {
    const status = h("p", { role: "status" });
    const submit = h("button", { type: "submit" }, "Send message");
    const form = h(
      "form", { class: "contact" },
      h("label", {}, "Name", h("input", { name: "name", required: "", maxlength: "100", autocomplete: "name" })),
      h("label", {}, "Email", h("input", { name: "email", type: "email", required: "", maxlength: "200", autocomplete: "email" })),
      h("label", {}, "Message", h("textarea", { name: "message", required: "", maxlength: "2000", rows: "3" })),
      h("input", { class: "trap", name: "website", tabindex: "-1", autocomplete: "off", "aria-hidden": "true" }),
      status, submit,
    );
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      submit.disabled = true;
      status.textContent = "Sending…";
      try {
        const fields = Object.fromEntries(new FormData(form));
        const response = await post("contact", { ...fields, page: location.pathname });
        if (!response.ok) throw new Error(String(response.status));
        form.replaceChildren(status);
        status.textContent = "Thanks! Your message has been sent.";
      } catch {
        submit.disabled = false;
        status.textContent = "Sorry, that didn’t send. Please try again.";
      }
    });
    return form;
  }

  const post = (route: string, body: object, signal?: AbortSignal) =>
    fetch(`${api}/api/${route}/${encodeURIComponent(site.id)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal,
    });

  function updateSend() {
    send.disabled = Boolean(pending) || !input.value.trim();
  }

  const typingDots = () => h("div", { class: "bubble typing", "aria-label": "Typing" }, h("i"), h("i"), h("i"));

  /** Shows typing dots, then a welcome message, until all of them are shown. */
  function greet() {
    greetings = [...site.greeting];
    const next = () => {
      if (!greetings.length) return;
      greetingDots = addRow("bot", typingDots());
      greetingTimer = window.setTimeout(() => {
        showGreeting();
        next();
      }, GREETING_DELAY_MS);
    };
    next();
  }

  function showGreeting() {
    greetingDots?.remove();
    greetingDots = null;
    const text = greetings.shift();
    if (!text) return;
    add({ from: "bot", text, at: Date.now(), greeting: true });
    announcer.textContent = text;
  }

  async function ask(text: string, qaId?: string) {
    if (pending) return;
    // A visitor who asks straight away should not have to wait for the welcome.
    clearTimeout(greetingTimer);
    while (greetings.length) showGreeting();
    const request = new AbortController();
    pending = request;
    const history = messages
      .filter((message) => !message.greeting)
      .slice(-10)
      .map((message) => ({ role: message.from === "user" ? "user" : "assistant", content: message.text }));
    add({ from: "user", text, at: Date.now() });
    updateSend();

    const bubble = typingDots();
    const row = addRow("bot", bubble);
    let reply: Reply;
    let partial = "";
    try {
      const response = await post("chat", { message: text, qaId, page: location.pathname, history }, request.signal);
      if (response.status === 429) {
        reply = { text: "You’re sending messages very quickly. Please wait a minute and try again." };
      } else if (!response.ok || !response.body) {
        throw new Error(String(response.status));
      } else if (response.headers.get("content-type")?.includes("json")) {
        reply = await response.json();
      } else {
        const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          partial += value;
          bubble.classList.remove("typing");
          // The AI ends with [CONTACT] to show the contact card, so hide it while it arrives.
          bubble.textContent = partial.replace(/\s*\[[A-Z]*\]?\s*$/, "");
          list.scrollTop = list.scrollHeight;
        }
        reply = { text: partial.replace(/\s*\[CONTACT\]/g, "").trim(), contact: partial.includes("[CONTACT]") };
      }
    } catch {
      // Restarting the chat cancels the request, and the new chat should stay clean.
      if (request.signal.aborted) return;
      reply = partial
        ? { text: `${partial.trim()}… (the connection dropped)` }
        : { text: "Sorry, something went wrong. You can reach the team here:", contact: true };
    }
    if (request.signal.aborted) return;
    row.remove();
    pending = null;
    add({ from: "bot", text: reply.text || "You can reach the team here:", at: Date.now(), contact: reply.contact || !reply.text });
    announcer.textContent = reply.text;
    updateSend();
  }

  function restart() {
    pending?.abort();
    pending = null;
    clearTimeout(greetingTimer);
    messages = [];
    save();
    list.replaceChildren();
    greet();
    updateSend();
  }

  composer.addEventListener("submit", (event) => {
    event.preventDefault();
    const text = input.value.trim();
    if (!text || pending) return;
    input.value = "";
    ask(text);
  });
  input.addEventListener("input", updateSend);
  launcher.addEventListener("click", () => toggle(!root.classList.contains("open")));
  panel.addEventListener("keydown", (event) => {
    if (event.key === "Escape") toggle(false);
    // Keeps typing from triggering the website's own keyboard shortcuts.
    event.stopPropagation();
  });

  try {
    messages = JSON.parse(sessionStorage.getItem(storageKey) ?? "[]");
  } catch {
    messages = [];
  }
  // With no conversation to restore, the welcome plays when the chat is opened.
  if (messages.every((message) => message.greeting)) messages = [];
  messages.forEach(render);
  updateSend();

  shadow.append(root);
  document.body.append(host);
  if (page.ChatWidgetConfig?.open) toggle(true, false);
}

async function start() {
  const config = readConfig();
  if (page.__chatWidgetLoaded) return;
  if (!config) return console.warn("[chat widget] Missing site id. See the install guide.");
  page.__chatWidgetLoaded = true;
  try {
    const response = await fetch(`${config.api}/api/widget/${encodeURIComponent(config.site)}`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const site: PublicSite | { enabled: false } = await response.json();
    if (!site.enabled) return;
    if (document.readyState === "loading") {
      await new Promise((resolve) => document.addEventListener("DOMContentLoaded", resolve, { once: true }));
    }
    mount(site, config.api);
  } catch (error) {
    console.warn("[chat widget] Could not load:", error);
  }
}

start();
