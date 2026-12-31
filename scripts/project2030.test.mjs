import test from "node:test";
import assert from "node:assert/strict";
import {
  annual,
  weekOf,
  minutes,
  monthlyGuides,
  currentReading,
} from "../src/app/owner/project2030/model.ts";
test("New York weeks span years, annual goals do not", () => {
  const dates = weekOf("2027-01-01");
  assert.equal(dates[0], "2026-12-28");
  assert.equal(dates[6], "2027-01-03");
  const rows = [
    ["2026-12-31", "ai", 15],
    ["2027-01-01", "read", 20],
    ["2027-01-01", "life", 60],
    ["2027-01-02", "ai", null],
    ["2027-01-03", null, null],
  ].map(([day, area, minutes]) => ({ day, area, minutes }));
  assert.equal(minutes(rows), 35);
  assert.equal(minutes(annual(rows, "2027")), 20);
  assert.equal(minutes(annual(rows, "2028")), 0);
});

import { nextWeek } from "../src/app/owner/project2030/model.ts";
test("preparation, Sunday, cross-month and year end", () => {
  const weeks = [
    { start: "2027-03-29", end: "2027-04-04" },
    { start: "2027-04-05", end: "2027-04-11" },
  ];
  assert.equal(nextWeek(weeks, "2027-01-01"), weeks[0]);
  assert.equal(nextWeek(weeks, "2027-04-04"), weeks[0]);
  assert.equal(nextWeek(weeks, "2027-04-05"), weeks[1]);
  assert.equal(nextWeek(weeks, "2028-01-01"), undefined);
});

import { change } from "../src/app/owner/project2030/device.ts";
test("device-only log, duplicate, zero, void and review", () => {
  const store = { entries: [], reviews: {} };
  const date = "2027-01-03";
  const add = { action: "add", date, area: "ai", note: "test" };
  change(store, add, date);
  assert.equal(store.entries[0].minutes, null);
  assert.throws(() => change(store, add, date));
  change(store, { action: "add", date, shorts: "0" }, date);
  assert.equal(store.entries[1].shorts, 0);
  change(store, { action: "void", id: "1" }, date);
  assert.equal(store.entries[0].voided, true);
  change(store, { action: "review", date, body: "test" }, date);
  assert.match(store.reviews[date], /test/);
});

test("reading follows the plan during kickoff, month changes and revisions", () => {
  const plan = {
    books: ["A", "B"],
    months: [{ reading: "first" }, { reading: "second" }],
  };
  const read = (today) => monthlyGuides({ today, plans: { 2027: plan } })[1];
  assert.equal(read("2026-12-31").title, "A");
  assert.equal(read("2027-01-31").prompt, "first");
  assert.equal(read("2027-02-01").title, "B");
  plan.books[1] = "C";
  assert.equal(read("2027-02-01").title, "C");
  assert.equal(read("2028-01-01").title, "");
});

test("both tracks follow the current month without adding labels to titles", () => {
  const plan = {
    books: ["A", "B"],
    months: [{ reading: "one" }, { reading: "two" }],
    companions: [
      { title: "C", prompt: "three" },
      { title: "D", prompt: "four", practiceSelected: true },
    ],
  };
  const pair = (today) => currentReading({ today, plans: { 2027: plan } });
  assert.deepEqual(
    pair("2026-12-30").map((b) => b.title),
    ["A", "C"],
  );
  assert.deepEqual(
    pair("2027-02-01").map((b) => b.prompt),
    ["two", "four"],
  );
  assert.match(pair("2027-02-01")[0].label, /选读/);
  assert.equal(pair("2027-02-01")[0].title, "B");
  assert.equal(pair("2028-02-01").length, 0);
});
