import { test } from "node:test";
import assert from "node:assert/strict";
import {
  estimate,
  examples,
  summarizePairs,
  money,
  brief,
  recovery,
  limits,
} from "../model.mjs";

const run = (patch) => estimate({ ...examples.quotes, ...patch });

test("time freed, usable capacity, recurring expense and setup are distinct", () => {
  const r = run({});
  assert.equal(r.hours, 10);
  assert.equal(r.usableHours, 7);
  assert.equal(r.gross, 24500);
  assert.equal(r.net, 20000);
  assert.equal(r.series[0], -90000);
  assert.equal(r.series[4], -10000);
  assert.equal(r.series[5], 10000);
  assert.equal(r.payback, 5);
  assert.equal(r.year, 150000);
  assert.equal(r.minimum, 59);
});
test("a negative monthly result never pays back", () => {
  const r = estimate(examples.reports);
  assert.equal(r.net, -667);
  assert.equal(r.year, -68004);
  assert.equal(r.payback, null);
  assert.equal(recovery(r), "No payback");
  assert.equal(r.minimum, 9);
});
test("slow trials consume real hours even at zero usable share", () => {
  const r = run({ after: 13, usable: 0 });
  assert.equal(r.hours, -10);
  assert.equal(r.gross, -35000);
  assert.equal(r.minimum, null);
  assert.equal(r.year, -564000);
});
test("zero volume, usable share or hourly value yields no monthly benefit", () => {
  for (const patch of [
    { usable: 0 },
    { hourly: 0 },
    { volume: 0 },
    { before: 3 },
  ]) {
    const r = run(patch);
    assert.equal(r.gross, 0);
    assert.equal(r.net, -4500);
    assert.equal(r.payback, null);
  }
});
test("handles free setup, exact recovery and never recovering", () => {
  assert.equal(recovery(run({ setup: 0 })), "No setup cost");
  assert.equal(recovery(run({ monthly: 245, setup: 0 })), "Break-even only");
  assert.equal(recovery(run({ monthly: 245 })), "No payback");
  assert.equal(run({ setup: 2400 }).payback, 12);
  assert.equal(run({ setup: 2400.01 }).payback, 13);
  assert.equal(run({ setup: 2400 }).year, 0);
});
test("positive and negative half cents round away from zero", () => {
  const patch = { volume: 1, before: 0.01, after: 0, hourly: 30, usable: 100 };
  assert.equal(run(patch).gross, 1);
  assert.equal(run({ ...patch, before: 0, after: 0.01 }).gross, -1);
});
test("full range remains inside exact integer cent outputs", () => {
  const patch = Object.fromEntries(
    Object.entries(limits).map(([k, v]) => [k, v[1]]),
  );
  const r = run({ ...patch, after: 0 });
  assert.equal(r.gross, 2400000000000);
  assert.ok(r.series.every(Number.isSafeInteger));
  assert.equal(
    run({ before: 0.01, after: 0, hourly: 0.01, setup: 1000000 }).minimum,
    null,
  );
});
test("first-year threshold is minimal across different volumes and rates", () => {
  for (const hourly of [1, 17, 21.36, 55, 250]) {
    for (const usable of [5, 35, 80, 100]) {
      const r = run({ hourly, usable });
      assert.ok(r.minimum > 0);
      assert.ok(run({ hourly, usable, volume: r.minimum }).year >= 0);
      assert.ok(run({ hourly, usable, volume: r.minimum - 1 }).year < 0);
    }
  }
});
test("reject missing, negative, fractional-count, out-of-range and invalid fields", () => {
  for (const patch of [
    { setup: "" },
    { monthly: "1.001" },
    { before: -2 },
    { after: NaN },
    { volume: 1.1 },
    { usable: 110 },
    { hourly: Infinity },
    { volume: 100001 },
    { setup: "1e3" },
  ])
    assert.throws(() => run(patch));
});
test("paired timings accept tabs or commas and round the mean once", () => {
  assert.deepEqual(summarizePairs("8.01,3.01\r\n10\t5"), {
    count: 2,
    before: 9.01,
    after: 4.01,
  });
  assert.deepEqual(summarizePairs("0,0"), { count: 1, before: 0, after: 0 });
});
test("bad trial lines never silently disappear", () => {
  for (const text of [
    "",
    "8,3,2",
    "8,3\n\n2,0",
    "9,",
    "x,3",
    "0,-1",
    "10,1500",
    "1,2\n".repeat(501),
  ])
    assert.throws(() => summarizePairs(text));
});
test("the saved estimate retains assumptions, costs and negative values", () => {
  assert.equal(money(-68004), "-$680.04");
  const text = brief(examples.reports, 3);
  for (const expected of [
    "3 paired",
    "4 tasks",
    "80%",
    "$600.00 setup",
    "-$680.04",
    "No payback",
    "9 tasks",
  ])
    assert.ok(text.includes(expected));
});
