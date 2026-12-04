import { SITE_ICONS, SITE_TYPES } from "../sites/types.ts";
import type { Contact, QA, Site, WeekHours } from "../sites/types.ts";
import { normalise } from "./match.ts";

export const SITE_ID = /^[a-z0-9][a-z0-9-]{1,39}$/;
const BLANK = /<<[^<>]*>>/;

type Fields = Record<string, unknown>;
const fields = (value: unknown): Fields => (value && typeof value === "object" ? (value as Fields) : {});
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
const texts = (value: unknown) => list(value).map(text).filter(Boolean);

function parseUrl(value: string) {
  try {
    return new URL(value);
  } catch {
    return null;
  }
}

/** "https://www.Shop.com/about" becomes "shop.com". Subdomains such as www are allowed automatically. */
export function toDomain(value: string) {
  const host = parseUrl(value.includes("://") ? value : `https://${value}`)?.hostname.replace(/^www\./, "") ?? "";
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(host) ? host : null;
}

/** A public HTTPS address. Blocks addresses inside the server's own network. */
function isPublicUrl(value: string) {
  const url = parseUrl(value);
  const host = url?.hostname.replace(/\.$/, "") ?? "";
  return (
    url?.protocol === "https:" &&
    host.includes(".") &&
    !host.startsWith("[") &&
    !/^[\d.]+$/.test(host) &&
    !/\.(local|localhost|internal|lan|home|corp)$/.test(host)
  );
}

function toContact(value: unknown): Contact | string {
  const contact = fields(value);
  const label = text(contact.label);
  const detail = text(contact.detail);
  if (!label || !detail) return "Every contact option needs a title and details.";
  if (contact.icon === "phone") {
    const number = detail.replace(/[^\d+]/g, "");
    return number.length < 5 ? `“${detail}” is not a phone number.` : { icon: "phone", label, detail, href: `tel:${number}` };
  }
  if (contact.icon === "mail") {
    return /^[^\s@?&]+@[^\s@?&]+\.[^\s@?&]+$/.test(detail)
      ? { icon: "mail", label, detail, href: `mailto:${detail}` }
      : `“${detail}” is not an email address.`;
  }
  const href = text(contact.href);
  return parseUrl(href)?.protocol === "https:"
    ? { icon: "message", label, detail, href }
    : `The link for “${label}” must start with https://`;
}

function toQA(value: unknown): QA | string | null {
  const entry = fields(value);
  const question = text(entry.question);
  const answer = text(entry.answer);
  const action = entry.action === "open-status" || entry.action === "contact" ? entry.action : null;
  if (!question && !answer) return null;
  if (!normalise(question)) return "Every fixed answer needs a question.";
  if (!action && !answer) return `“${question}” needs an answer.`;
  const aliases = texts(entry.aliases).filter((alias) => normalise(alias));
  const pages = texts(entry.pages).map((page) => page.replace(/(.)\/+$/, "$1"));
  const badPage = pages.find((page) => !page.startsWith("/"));
  if (badPage) return `The page “${badPage}” must start with /`;
  return {
    id: text(entry.id),
    question,
    ...(aliases.length && { aliases }),
    ...(pages.length && { pages }),
    ...(entry.chip === true && { chip: true }),
    ...(action ? { action } : { answer }),
  };
}

function toHours(value: unknown): WeekHours | null | string {
  if (value === null || value === undefined) return null;
  const days = list(value).map((day) => (day ? { open: text(fields(day).open), close: text(fields(day).close) } : null));
  const time = /^([01]\d|2[0-3]):[0-5]\d$/;
  if (days.length !== 7 || days.some((day) => day && !(time.test(day.open) && time.test(day.close)))) {
    return "Check the opening hours.";
  }
  return days as WeekHours;
}

/** Checks and tidies settings from the browser. Returns the site, or a list of problems to show. */
export function parseSite(input: unknown): { site: Site; errors?: never } | { errors: string[]; site?: never } {
  const raw = fields(input);
  const errors: string[] = [];
  const check = (ok: unknown, message: string) => void (ok || errors.push(message));
  /** Keeps the good items and reports the problems. */
  const keep = <T>(items: (T | string | null)[]) =>
    items.filter((item): item is T => {
      if (typeof item === "string") errors.push(item);
      return item !== null && typeof item !== "string";
    });

  const theme = fields(raw.theme);
  const hours = toHours(raw.hours);
  if (typeof hours === "string") errors.push(hours);

  const domains: string[] = [];
  for (const value of texts(raw.domains)) {
    const domain = toDomain(value);
    if (domain) domains.push(domain);
    else errors.push(`“${value}” is not a website address.`);
  }

  const site: Site = {
    id: text(raw.id),
    revision: Number.isInteger(raw.revision) ? (raw.revision as number) : 0,
    enabled: raw.enabled === true,
    type: SITE_TYPES.find((type) => type === raw.type) ?? "general",
    name: text(raw.name),
    domains,
    timezone: text(raw.timezone),
    hours: typeof hours === "string" ? null : hours,
    icon: SITE_ICONS.find((icon) => icon === raw.icon) ?? "chat",
    logoUrl: text(raw.logoUrl),
    theme: { primary: text(theme.primary), secondary: text(theme.secondary) },
    position: raw.position === "left" ? "left" : "right",
    launcher: text(raw.launcher),
    status: text(raw.status),
    greeting: texts(raw.greeting),
    qa: keep(list(raw.qa).map(toQA)),
    instructions: text(raw.instructions),
    knowledge: text(raw.knowledge),
    contacts: keep(list(raw.contacts).map(toContact)),
    webhook: text(raw.webhook),
  };

  check(SITE_ID.test(site.id), "The chatbot id is not valid.");
  check(site.name && site.name.length <= 60, "Enter a business name of up to 60 characters.");
  check(site.launcher && site.launcher.length <= 30, "Enter button text of up to 30 characters.");
  check(site.status.length <= 50, "Keep the status line under 50 characters.");
  check(site.greeting.length && site.greeting.length <= 4, "Add between one and four welcome messages.");
  check(/^#[0-9a-f]{6}$/i.test(site.theme.primary) && /^#[0-9a-f]{6}$/i.test(site.theme.secondary), "Check the colours.");
  check(!site.logoUrl || parseUrl(site.logoUrl)?.protocol === "https:", "The logo link must start with https://");
  check(!site.webhook || isPublicUrl(site.webhook), "The message webhook must be a public https:// address.");
  check(site.instructions.length <= 4000, "Keep the AI instructions under 4,000 characters.");
  check(site.knowledge.length <= 20_000, "Keep the business information under 20,000 characters.");
  check(site.qa.length <= 100 && JSON.stringify(site).length <= 200_000, "There is too much text to save.");
  check(site.qa.every((entry) => entry.id) && new Set(site.qa.map((e) => e.id)).size === site.qa.length, "Two fixed answers share an id.");
  check(site.qa.filter((entry) => entry.chip).length <= 8, "Choose up to eight quick buttons.");
  check(
    site.hours || !site.qa.some((entry) => "action" in entry && entry.action === "open-status"),
    "Add opening hours, or remove the question that answers with them.",
  );
  try {
    new Intl.DateTimeFormat("en", { timeZone: site.timezone || "missing" });
  } catch {
    errors.push("Choose a timezone.");
  }

  if (site.enabled) {
    const blank = JSON.stringify(site).match(BLANK)?.[0];
    check(!blank, `Fill in ${blank} before switching the chatbot on.`);
    check(site.domains.length, "Add the website address before switching the chatbot on.");
    check(site.contacts.length || site.webhook, "Add a way to contact you before switching the chatbot on.");
  }
  return errors.length ? { errors: [...new Set(errors)] } : { site };
}
