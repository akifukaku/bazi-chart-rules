import type { CivilTime } from "./civilCalendar.js";

/**
 * Historical time zones and daylight saving, via the platform's IANA tz database (Intl).
 *
 * The clock a birth was recorded on is an administrative fact, not a function of longitude:
 * Kashgar (76E) keeps Beijing time; Beijing clocks ran one hour ahead in the summers of 1986-1991.
 * So the input is an IANA zone (`Asia/Shanghai`) and the tz database supplies the UTC offset in force.
 */

const cache = new Map<string, Intl.DateTimeFormat>();

function formatter(tz: string): Intl.DateTimeFormat {
  let f = cache.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
    cache.set(tz, f);
  }
  return f;
}

function offsetAtUtc(tz: string, ms: number): number | null {
  try {
    const p: Record<string, string> = {};
    for (const x of formatter(tz).formatToParts(new Date(ms))) p[x.type] = x.value;
    let h = +p.hour;
    if (h === 24) h = 0;
    const local = Date.UTC(+p.year, +p.month - 1, +p.day, h, +p.minute);
    if (!Number.isFinite(local)) return null;
    return Math.round((local - Math.floor(ms / 60000) * 60000) / 60000);
  } catch {
    return null;
  }
}

/** Is this an IANA zone the runtime knows? */
export function isValidTimeZone(tz: string): boolean {
  try {
    formatter(tz);
    return true;
  } catch {
    return false;
  }
}

/**
 * UTC offset in minutes (daylight saving included) of the wall clock `c` in zone `tz`.
 * Two iterations so it converges across a transition. Null if the zone is unknown.
 */
export function zoneOffsetMinutes(tz: string, c: CivilTime): number | null {
  const local = Date.UTC(c.year, c.month - 1, c.day, c.hour, c.minute);
  const o1 = offsetAtUtc(tz, local);
  if (o1 == null) return null;
  return offsetAtUtc(tz, local - o1 * 60000) ?? o1;
}

export interface ZoneClock {
  /** UTC offset in force, minutes, daylight saving included. */
  offset: number;
  /** Standard-time UTC offset that year, minutes. */
  standard: number;
  /** Minutes of daylight saving in force (0 = none). */
  dstMinutes: number;
}

/**
 * Offset in force plus that year's standard offset (the smaller of mid-January and mid-July,
 * which holds in both hemispheres). A zone that changed its standard offset permanently
 * that year may misreport DST; callers can let the user switch DST off.
 */
export function zoneClock(tz: string, c: CivilTime): ZoneClock | null {
  const offset = zoneOffsetMinutes(tz, c);
  const jan = zoneOffsetMinutes(tz, { year: c.year, month: 1, day: 15, hour: 12, minute: 0 });
  const jul = zoneOffsetMinutes(tz, { year: c.year, month: 7, day: 15, hour: 12, minute: 0 });
  if (offset == null || jan == null || jul == null) return null;
  const standard = Math.min(jan, jul);
  return { offset, standard, dstMinutes: Math.max(0, offset - standard) };
}

/**
 * The meridian of the clock in use, in degrees (UTC offset minutes / 4), for `trueSolarOffsetMinutes`.
 * `ignoreDst`: the birth record was not kept on daylight saving time even though DST was in force.
 */
export function standardMeridianOf(tz: string, c: CivilTime, opts: { ignoreDst?: boolean } = {}): number | null {
  const z = zoneClock(tz, c);
  if (!z) return null;
  return (opts.ignoreDst ? z.standard : z.offset) / 4;
}
