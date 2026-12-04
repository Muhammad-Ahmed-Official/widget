import assert from "node:assert/strict";
import { test } from "node:test";
import { findAnswer } from "../lib/match.ts";
import { systemPrompt } from "../lib/prompt.ts";
import { parseSite, toDomain } from "../lib/validate.ts";
import { brightside } from "../sites/brightside.ts";
import { SITE_TYPES } from "../sites/types.ts";
import { siteFromTemplate } from "../templates/index.ts";

const problems = (change: object) => parseSite({ ...brightside, ...change }).errors?.join(" ") ?? "";

test("the sample chatbot is valid and unchanged by validation", () => {
  assert.deepEqual(parseSite(brightside).site, brightside);
});

test("every template saves as a draft but cannot go live with blanks", () => {
  for (const type of SITE_TYPES) {
    const site = siteFromTemplate(type, "new-site", "New Site", "Europe/London");
    assert.deepEqual(parseSite(site).site, site, type);
    assert.match(parseSite({ ...site, enabled: true }).errors?.join(" ") ?? "", /Fill in <</, type);
    for (const entry of site.qa)
      for (const phrase of [entry.question, ...(entry.aliases ?? [])])
        assert.equal(findAnswer(site.qa, phrase, "/")?.id, entry.id, `${type}: ${phrase}`);
  }
});

test("rejects unsafe or broken settings", () => {
  const link = (href: string) => ({ contacts: [{ icon: "message", label: "Chat", detail: "Now", href }] });
  assert.match(problems(link("javascript:alert(1)")), /https/);
  assert.match(problems({ theme: { primary: "red;}", secondary: "#000000" } }), /colours/);
  assert.match(problems({ logoUrl: "http://a.com/x.png" }), /logo/);
  assert.match(problems({ timezone: "Mars/Base" }), /timezone/);
  assert.match(problems({ domains: ["not a site"] }), /website address/);
  assert.match(problems({ hours: null }), /opening hours/);
  assert.match(problems({ id: "../etc" }), /id/);
  for (const webhook of ["http://a.com", "https://localhost/x", "https://127.0.0.1", "https://2130706433", "https://[::1]/", "https://db.internal"])
    assert.match(problems({ webhook }), /webhook/, webhook);
  assert.equal(problems({ webhook: "https://hooks.zapier.com/x" }), "");
  assert.ok(parseSite(null).errors);
});

test("tidies websites, contacts and blank questions", () => {
  assert.equal(toDomain("https://www.Shop.com/about"), "shop.com");
  const { site } = parseSite({
    ...brightside,
    contacts: [{ icon: "phone", label: "Call", detail: "+44 (20) 1234", href: "javascript:x" }],
    qa: [{ id: "a", question: "Hi?", answer: "Yes", aliases: ["???", " "], pages: ["/shop/"] }, { id: "b" }],
  });
  assert.equal(site?.contacts[0].href, "tel:+44201234");
  assert.deepEqual(site?.qa, [{ id: "a", question: "Hi?", answer: "Yes", pages: ["/shop"] }]);
});

test("the prompt uses the site's details and keeps the fixed rules last", () => {
  const site = { ...siteFromTemplate("dental", "smile", "Smile Clinic", "Europe/London"), domains: ["smile.com"] };
  const prompt = systemPrompt({ ...site, instructions: "Work for {{business_name}} at {{website}}." });
  assert.match(prompt, /^Work for Smile Clinic at smile\.com\./);
  assert.match(prompt, /RULES[\s\S]*Never diagnose[\s\S]*$/);
  assert.doesNotMatch(systemPrompt(siteFromTemplate("fashion", "f1", "F", "UTC")), /Opening hours|Open right now|diagnose/);
});
