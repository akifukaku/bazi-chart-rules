import { DefaultEightCharProvider, LunarSect2EightCharProvider, SolarTime, type EightCharProvider } from "tyme4ts";
import type { CivilTime } from "./civilCalendar.js";
import { standardMeridianOf } from "./timeZone.js";
import { applyOffset, trueSolarOffsetMinutes } from "./trueSolar.js";

/**
 * Where the day pillar turns over during the zi hour (23:00-01:00).
 *
 * - `"23:00"` (default, as on mingge.org): the day changes at 23:00. 23:00-23:59 already takes the next
 *   day's day pillar and the next day's zi-hour stem.
 * - `"00:00"`: late zi hour (wan zi shi) stays on the current day's day pillar; the hour pillar is the next
 *   day's zi hour. The day changes at midnight.
 */
export type ZiRule = "23:00" | "00:00";

export interface BirthInput extends CivilTime {
  /** Birthplace longitude, degrees east positive. Omit to skip true-solar correction entirely. */
  longitude?: number | null;
  /** IANA zone of the birthplace clock, e.g. `Asia/Shanghai`. Used to derive the standard meridian (DST included). */
  timeZone?: string | null;
  /** Meridian of the clock in use, degrees (UTC offset minutes / 4). Overrides `timeZone`. Default 120 (UTC+8). */
  standardMeridian?: number | null;
  /** The record was not kept on daylight saving time. */
  ignoreDst?: boolean;
}

export interface ChartOptions {
  ziRule?: ZiRule;
}

export interface FourPillars {
  year: string;
  month: string;
  day: string;
  hour: string;
}

export interface ChartResult {
  pillars: FourPillars;
  /** Apparent solar time the pillars were cast on. Equals the input clock when no longitude is given. */
  trueSolarTime: CivilTime;
  /** Minutes added to the wall clock. */
  offsetMinutes: number;
  /** Meridian of the clock used, degrees; null when no time zone or meridian was given. */
  standardMeridian: number | null;
}

const PROVIDERS: Record<ZiRule, EightCharProvider> = {
  "23:00": new DefaultEightCharProvider(),
  "00:00": new LunarSect2EightCharProvider(),
};

function assertCivil(c: CivilTime): void {
  const bad = (v: number, lo: number, hi: number) => !Number.isInteger(v) || v < lo || v > hi;
  if (bad(c.year, 1, 9999) || bad(c.month, 1, 12) || bad(c.day, 1, 31) || bad(c.hour, 0, 23) || bad(c.minute, 0, 59)) {
    throw new RangeError(`invalid birth time: ${JSON.stringify(c)}`);
  }
}

/** Resolve the clock meridian: explicit value, else from the IANA zone, else null. */
export function resolveMeridian(b: BirthInput): number | null {
  if (b.standardMeridian != null && Number.isFinite(b.standardMeridian)) return b.standardMeridian;
  if (b.timeZone) return standardMeridianOf(b.timeZone, b, { ignoreDst: b.ignoreDst });
  return null;
}

/** Wall clock -> apparent solar time, with the offset and meridian used. */
export function trueSolarTime(b: BirthInput): Omit<ChartResult, "pillars"> {
  assertCivil(b);
  const standardMeridian = resolveMeridian(b);
  const offsetMinutes = trueSolarOffsetMinutes(b, b.longitude, standardMeridian);
  return { trueSolarTime: applyOffset(b, offsetMinutes), offsetMinutes, standardMeridian };
}

/**
 * Four pillars (year, month, day, hour) from a birth clock.
 *
 * Year pillar turns at Lichun, month pillar at each jie solar term (tyme4ts). The corrected clock is
 * compared with solar-term instants expressed in UTC+8, the convention of Chinese almanacs and of mingge.org.
 */
export function fourPillars(b: BirthInput, opts: ChartOptions = {}): ChartResult {
  const ts = trueSolarTime(b);
  const c = ts.trueSolarTime;
  const hour = SolarTime.fromYmdHms(c.year, c.month, c.day, c.hour, c.minute, 0).getLunarHour();
  const ec = PROVIDERS[opts.ziRule ?? "23:00"].getEightChar(hour);
  return {
    ...ts,
    pillars: {
      year: ec.getYear().getName(),
      month: ec.getMonth().getName(),
      day: ec.getDay().getName(),
      hour: ec.getHour().getName(),
    },
  };
}
