import assert from "node:assert/strict";
import { test } from "node:test";
import { findAnswer } from "../lib/match.ts";
import { brightside } from "../sites/brightside.ts";
import type { QA } from "../sites/types.ts";

const id = (question: string) => findAnswer(brightside.qa, question, "/")?.id;

test("every question and alias finds its own answer", () => {
  for (const entry of brightside.qa)
    for (const phrase of [entry.question, ...(entry.aliases ?? [])]) assert.equal(id(phrase), entry.id, phrase);
});

test("ignores punctuation, case, politeness and small typos", () => {
  assert.equal(id("whats on the menu"), "menu");
  assert.equal(id("WHAT'S ON THE MENU???"), "menu");
  assert.equal(id("hi, can you please talk to a person"), "person");
  assert.equal(id("coffee subscripton"), "subscription");
});

test("questions with extra meaning go to the AI", () => {
  for (const question of [
    "Do you have a vegan menu?",
    "Are you open on Christmas?",
    "Are you not open now?",
    "Can I cancel my coffee subscription?",
    "Is the menu gluten free?",
    "are you",
    "???",
    "",
  ])
    assert.equal(id(question), undefined, question);
});

test("page-specific answers win on their page and are hidden elsewhere", () => {
  const qa: QA[] = [
    { id: "all", question: "How much is delivery?", answer: "£3" },
    { id: "shop", question: "How much is delivery?", answer: "Free", pages: ["/shop/*"] },
    { id: "about", question: "Who are you?", answer: "Us", pages: ["/about"] },
  ];
  assert.equal(findAnswer(qa, "how much is delivery", "/shop/beans")?.id, "shop");
  assert.equal(findAnswer(qa, "how much is delivery", "/shopping")?.id, "all");
  assert.equal(findAnswer(qa, "who are you", "/about/")?.id, "about");
  assert.equal(findAnswer(qa, "who are you", "/"), undefined);
});
