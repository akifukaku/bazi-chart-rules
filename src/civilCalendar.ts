/**
 * Historical civil calendar day numbering.
 *
 * Dates from 1582-10-15 on are Gregorian; earlier dates are Julian. This matches how
 * tyme4ts reads year/month/day, so clock arithmetic (adding the true-solar offset)
 * never disagrees with the calendar engine about which day is 29 February.
 * `Date.UTC` is proleptic Gregorian and maps years 0-99 to 1900-1999, so it is not used.
 */

/** Julian Day Number of 1582-10-15, the first Gregorian day. */
export const GREGORIAN_START_JDN = 2299161;

const isBeforeGregorian = (year: number, month: number, day: number) =>
  year < 1582 || (year === 1582 && (month < 10 || (month === 10 && day < 15)));

/** Civil date -> Julian Day Number (integer, noon-based). Day overflow carries linearly. */
export function civilToJdn(year: number, month: number, day: number): number {
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  const base = day + Math.floor((153 * m + 2) / 5) + 365 * y + Math.floor(y / 4);
  return isBeforeGregorian(year, month, day)
    ? base - 32083
    : base - Math.floor(y / 100) + Math.floor(y / 400) - 32045;
}

/** Julian Day Number -> civil date (Julian calendar before 1582-10-15). */
export function jdnToCivil(jdn: number): { year: number; month: number; day: number } {
  let b = 0;
  let c: number;
  if (jdn >= GREGORIAN_START_JDN) {
    const a = jdn + 32044;
    b = Math.floor((4 * a + 3) / 146097);
    c = a - Math.floor((146097 * b) / 4);
  } else {
    c = jdn + 32082;
  }
  const d = Math.floor((4 * c + 3) / 1461);
  const e = c - Math.floor((1461 * d) / 4);
  const m = Math.floor((5 * e + 2) / 153);
  return {
    year: 100 * b + d - 4800 + Math.floor(m / 10),
    month: m + 3 - 12 * Math.floor(m / 10),
    day: e - Math.floor((153 * m + 2) / 5) + 1,
  };
}

export interface CivilTime {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
}

/** Civil clock -> continuous minute count. */
export function civilToMinutes(c: CivilTime): number {
  return civilToJdn(c.year, c.month, c.day) * 1440 + c.hour * 60 + c.minute;
}

/** Continuous minute count -> civil clock. */
export function minutesToCivil(t: number): CivilTime {
  const jdn = Math.floor(t / 1440);
  const rest = t - jdn * 1440;
  return { ...jdnToCivil(jdn), hour: Math.floor(rest / 60), minute: rest % 60 };
}
