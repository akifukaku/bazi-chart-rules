import { civilToMinutes, minutesToCivil, type CivilTime } from "./civilCalendar.js";

/** Default standard meridian: UTC+8 (China Standard Time). */
export const DEFAULT_MERIDIAN = 120;

const RAD = Math.PI / 180;

function julianDay(year: number, month: number, day: number, hourUT: number): number {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const a = Math.floor(y / 100);
  const b = 2 - a + Math.floor(a / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + b - 1524.5 + hourUT / 24;
}

/**
 * Equation of time in minutes (positive = sundial ahead of clock).
 *
 * Meeus, Astronomical Algorithms, ch. 28 (low-accuracy series, ~0.5 s).
 * Meeus example 28.a (1992-10-13 0h TD) gives 13.711 min; the book says 13.710.
 * `hourUT` is the hour in Universal Time and may be negative or exceed 24.
 */
export function equationOfTimeMinutes(year: number, month: number, day: number, hourUT: number): number {
  const t = (julianDay(year, month, day, hourUT) - 2451545.0) / 36525;
  const l0 = (280.46646 + 36000.76983 * t + 0.0003032 * t * t) % 360;
  const m = 357.52911 + 35999.05029 * t - 0.0001537 * t * t;
  const e = 0.016708634 - 0.000042037 * t - 0.0000001267 * t * t;
  const eps0 = 23 + 26 / 60 + 21.448 / 3600 - (46.815 * t + 0.00059 * t * t - 0.001813 * t * t * t) / 3600;
  const eps = eps0 + 0.00256 * Math.cos((125.04 - 1934.136 * t) * RAD);
  const y = Math.tan((eps / 2) * RAD) ** 2;
  const rad =
    y * Math.sin(2 * l0 * RAD) -
    2 * e * Math.sin(m * RAD) +
    4 * e * y * Math.sin(m * RAD) * Math.cos(2 * l0 * RAD) -
    0.5 * y * y * Math.sin(4 * l0 * RAD) -
    1.25 * e * e * Math.sin(2 * m * RAD);
  return (rad / RAD) * 4;
}

/**
 * Minutes to add to the wall clock to get apparent (true) solar time.
 *
 *   offset = (longitude - standardMeridian) * 4  +  equation of time
 *
 * Rounded to whole minutes once, after summing both terms.
 * A missing longitude means "no correction": returns 0 and does not add the equation of time either,
 * so there is exactly one switch for correcting or not.
 *
 * `standardMeridian` is the meridian of the clock actually in use, in degrees
 * (UTC offset in minutes / 4), with daylight saving already folded in: Beijing in July 1988 = UTC+9 = 135.
 */
export function trueSolarOffsetMinutes(
  moment: CivilTime,
  longitude: number | null | undefined,
  standardMeridian: number | null | undefined = DEFAULT_MERIDIAN,
): number {
  if (longitude == null || !Number.isFinite(longitude)) return 0;
  const std = standardMeridian == null || !Number.isFinite(standardMeridian) ? DEFAULT_MERIDIAN : standardMeridian;
  const byLongitude = (longitude - std) * 4;
  const hourUT = moment.hour + moment.minute / 60 - std / 15;
  const byEquation = equationOfTimeMinutes(moment.year, moment.month, moment.day, hourUT);
  return Math.round(byLongitude + byEquation);
}

/** Wall clock + offset, carried across day/month/year (Julian calendar before 1582-10-15). */
export function applyOffset(c: CivilTime, offsetMinutes: number): CivilTime {
  return minutesToCivil(civilToMinutes(c) + offsetMinutes);
}
