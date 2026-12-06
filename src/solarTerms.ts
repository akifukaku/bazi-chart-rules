import { SolarTerm } from "tyme4ts";

export interface SolarTermInstant {
  /** Chinese name, e.g. 立春. */
  name: string;
  /** True for the 12 jie terms that start a BaZi month (立春, 惊蛰, 清明, ...). */
  isJie: boolean;
  /** Instant in UTC+8 (China Standard Time), to the second. */
  time: { year: number; month: number; day: number; hour: number; minute: number; second: number };
}

/**
 * The 24 solar terms whose instants fall in Gregorian year `year`, in order (小寒 ... 冬至), times in UTC+8.
 * BaZi months start at the 12 jie terms: 立春 opens the 寅 month and the new pillar year.
 */
export function solarTermsOfYear(year: number): SolarTermInstant[] {
  const out: SolarTermInstant[] = [];
  for (let i = 0; i < 26; i++) {
    const term = SolarTerm.fromIndex(year, i);
    const t = term.getJulianDay().getSolarTime();
    if (t.getYear() !== year) continue;
    out.push({
      name: term.getName(),
      isJie: term.isJie(),
      time: { year: t.getYear(), month: t.getMonth(), day: t.getDay(), hour: t.getHour(), minute: t.getMinute(), second: t.getSecond() },
    });
  }
  return out;
}
