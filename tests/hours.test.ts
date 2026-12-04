import assert from "node:assert/strict";
import { test } from "node:test";
import { openStatus } from "../lib/hours.ts";
import type { Site } from "../sites/types.ts";

const day = { open: "09:00", close: "17:00" };
const site: Pick<Site, "hours" | "timezone"> = {
  timezone: "Europe/London",
  hours: [null, day, day, day, day, { open: "18:00", close: "02:00" }, null],
};
const at = (iso: string) => openStatus(site, new Date(iso));

test("open and closed during the day", () => {
  assert.deepEqual(at("2026-12-07T09:00:00Z"), { open: true, text: "Yes, we’re open until 5:00 PM." });
  assert.equal(at("2026-12-07T17:00:00Z")?.text, "We’re closed right now. We open tomorrow at 9:00 AM.");
  assert.equal(at("2026-12-07T08:59:00Z")?.text, "We’re closed right now. We open today at 9:00 AM.");
});

test("summer time uses the local clock", () => {
  assert.equal(at("2026-07-06T08:30:00Z")?.open, true);
  assert.equal(at("2026-12-07T08:30:00Z")?.open, false);
});

test("closing after midnight", () => {
  assert.equal(at("2026-12-11T23:30:00Z")?.open, true);
  assert.equal(at("2026-12-12T01:59:00Z")?.open, true);
  assert.equal(at("2026-12-12T02:00:00Z")?.text, "We’re closed right now. We open on Monday at 9:00 AM.");
});

test("no opening hours", () => assert.equal(openStatus({ ...site, hours: null }), null));

test("never open", () => {
  const closed = { ...site, hours: [null, null, null, null, null, null, null] as Site["hours"] };
  assert.equal(openStatus(closed)?.text, "We’re closed right now.");
});
