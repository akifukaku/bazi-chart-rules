import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  applyOffset,
  civilToJdn,
  equationOfTimeMinutes,
  fourPillars,
  jdnToCivil,
  solarTermsOfYear,
  standardMeridianOf,
  trueSolarOffsetMinutes,
  type BirthInput,
} from "../src/index.js";

const golden = JSON.parse(readFileSync(new URL("./golden.json", import.meta.url), "utf8")) as {
  cases: { name: string; input: BirthInput; expected: { standardMeridian: number | null; trueSolarTime: object; pillars: object } }[];
};

for (const c of golden.cases) {
  test(`matches mingge.org: ${c.name}`, () => {
    const r = fourPillars(c.input);
    assert.equal(r.standardMeridian, c.expected.standardMeridian);
    assert.deepEqual(r.trueSolarTime, c.expected.trueSolarTime);
    assert.deepEqual(r.pillars, c.expected.pillars);
  });
}

test("equation of time: Meeus example 28.a and almanac extremes", () => {
  assert.ok(Math.abs(equationOfTimeMinutes(1992, 10, 13, 0) - 13.71) < 0.01);
  assert.ok(Math.abs(equationOfTimeMinutes(2026, 2, 11, 4) - -14.2) < 0.2);
  assert.ok(Math.abs(equationOfTimeMinutes(2026, 11, 3, 4) - 16.45) < 0.2);
});

test("no longitude means no correction at all", () => {
  assert.equal(trueSolarOffsetMinutes({ year: 2026, month: 2, day: 11, hour: 12, minute: 0 }, null), 0);
});

test("longitude term is 4 minutes per degree", () => {
  const m = { year: 2026, month: 4, day: 15, hour: 12, minute: 0 };
  const a = trueSolarOffsetMinutes(m, 120, 120);
  const b = trueSolarOffsetMinutes(m, 110, 120);
  assert.equal(a - b, 40);
});

test("time zone: Beijing DST 1988 folds into meridian 135; standard time is 120", () => {
  const c = { year: 1988, month: 7, day: 10, hour: 10, minute: 0 };
  assert.equal(standardMeridianOf("Asia/Shanghai", c), 135);
  assert.equal(standardMeridianOf("Asia/Shanghai", c, { ignoreDst: true }), 120);
  assert.equal(standardMeridianOf("Asia/Shanghai", { ...c, year: 2000 }), 120);
});

test("civil calendar: Julian leap day before 1582 and the Gregorian gap", () => {
  assert.deepEqual(jdnToCivil(civilToJdn(1500, 2, 29)), { year: 1500, month: 2, day: 29 });
  assert.equal(civilToJdn(1582, 10, 15) - civilToJdn(1582, 10, 4), 1);
  assert.deepEqual(applyOffset({ year: 1999, month: 12, day: 31, hour: 23, minute: 50 }, 20), { year: 2000, month: 1, day: 1, hour: 0, minute: 10 });
});

test("zi rule: 23:30 changes day under 23:00, keeps day under 00:00", () => {
  const b = { year: 1988, month: 8, day: 8, hour: 23, minute: 30 };
  const early = fourPillars(b).pillars;
  const late = fourPillars(b, { ziRule: "00:00" }).pillars;
  const nextDay = fourPillars({ ...b, day: 9, hour: 0, minute: 30 }).pillars;
  const sameDay = fourPillars({ ...b, hour: 12 }).pillars;
  assert.equal(early.day, nextDay.day);
  assert.equal(late.day, sameDay.day);
  assert.equal(late.hour, nextDay.hour);
});

test("solar terms: 24 per year, 12 jie, Lichun 2024 at 16:27 UTC+8", () => {
  const terms = solarTermsOfYear(2024);
  assert.equal(terms.length, 24);
  assert.equal(terms.filter((t) => t.isJie).length, 12);
  const lichun = terms.find((t) => t.name === "立春")!;
  assert.deepEqual([lichun.time.month, lichun.time.day, lichun.time.hour, lichun.time.minute], [2, 4, 16, 27]);
});
