import assert from "node:assert/strict";
import { test } from "node:test";
import { isAllowedOrigin } from "../lib/origin.ts";

const allowed = (origin: string, dev = false) => isAllowedOrigin(origin, "chat.host.com", ["shop.com"], dev);

test("allows listed domains, subdomains and the widget's own server", () => {
  for (const origin of ["https://shop.com", "https://www.shop.com", "https://chat.host.com"])
    assert.equal(allowed(origin), true, origin);
});

test("rejects everything else", () => {
  for (const origin of ["https://evilshop.com", "https://shop.com.evil.com", "null", "", "http://localhost:3000"])
    assert.equal(allowed(origin), false, origin);
});

test("localhost only during development", () => assert.equal(allowed("http://localhost:5000", true), true));
