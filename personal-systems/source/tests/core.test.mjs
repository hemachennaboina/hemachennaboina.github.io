import test from "node:test";
import assert from "node:assert/strict";
import { parse, group, dedup, lines } from "../finsphere/ledger.js";
import { cost, summary, calendar } from "../carefolio/cost.js";
import { review, bank, coach } from "../interviewos/coach.js";
import { openVault } from "../vault.js";
const read = (s) => parse(s, "A", "2026-01");
test("year rollover and two dates", () =>
  assert.deepEqual(read("12/30 12/31 WHOLE FOODS $1,251.80"), {
    date: "2025-12-30",
    merchant: "WHOLE FOODS",
    card: "A",
    category: "Groceries",
    cents: 125180,
  }));
test("exclude payments and net credits", () =>
  assert.deepEqual(
    group(
      [
        "01/02 Amazon $34.34",
        "01/04 Amazon $2.05 CR",
        "01/07 ONLINE PAYMENT -$500.00",
      ].map(read),
      "category"
    ),
    [["Shopping", 3229]]
  ));
test("reject invalid dates and balance lines", () => {
  assert.equal(read("02/30/26 CAFE $20.00"), undefined);
  assert.equal(read("NEW BALANCE $10.50"), undefined);
});
test("coordinate reassembly", () =>
  assert.deepEqual(
    lines(
      ["cafe", "01/10", "$1.00"].map((str, i) => ({
        str,
        transform: [0, 0, 0, 0, [50, 10, 100][i], 200],
      }))
    ),
    ["01/10 cafe $1.00"]
  ));
test("keep distinct equal charges", () =>
  assert.deepEqual(
    dedup([{ id: 1 }, { id: 2 }, { id: 2 }, { id: 3 }], [{ id: 1 }]),
    [{ id: 2 }, { id: 3 }]
  ));
const a = {
  allowed: 200,
  copay: 20,
  deductible: 50,
  rate: 20,
  paid: 10,
  status: "Scheduled",
};
test("pre-visit split", () => assert.equal(cost(a).estimate, 9600));
test("cap deductible", () =>
  assert.equal(cost({ ...a, deductible: 400 }).estimate, 20000));
test("processed EOB overrides estimate", () => {
  const c = cost({ ...a, status: "Processed", patient: 60 });
  assert.equal(c.remaining, 5000);
  assert.equal(c.delta, -3600);
});
test("avoid mixing credits with unrelated claims", () =>
  assert.deepEqual(summary([a, { ...a, status: "Processed", patient: 5 }]), {
    paid: 2000,
    upcoming: 1,
    balance: 0,
    projected: 8600,
  }));
test("calendar export excludes notes", () => {
  const text = calendar({
    id: "visit",
    date: "2027-02-20T12:30",
    notes: "sensitive",
  });
  assert.match(text, /DTSTART:20270220T123000/);
  assert.doesNotMatch(text, /sensitive/);
});
test("checklist tracks alternatives", () =>
  assert.deepEqual(
    review("Unique version and retry", "lock|version,commit,retry"),
    { hit: ["lock", "retry"], miss: ["commit"] }
  ));
test("distinct questions and model unavailable", async () => {
  assert.equal(new Set(bank.map((r) => r[1])).size, bank.length);
  await assert.rejects(coach("a", "b", "c"));
});
test("vault encryption and conflict handling", async () => {
  const db = new Map();
  globalThis.localStorage = {
    getItem: (k) => db.get(k) ?? null,
    setItem: (k, v) => db.set(k, v),
  };
  const v = await openVault("test", "secret", []);
  await v.save(["private datum"]);
  assert.ok(!db.get("test").includes("private datum"));
  await assert.rejects(openVault("test", "wrong", []));
  const b = await openVault("test", "secret", []);
  assert.deepEqual(b.data, ["private datum"]);
  await b.save([]);
  await assert.rejects(v.save(["outdated"]));
});
