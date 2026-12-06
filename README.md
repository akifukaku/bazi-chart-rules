# bazi-chart-rules

Calendar conventions for casting a BaZi (Four Pillars, 八字) chart, as a small TypeScript library:

- **True solar time**: longitude correction (4 minutes per degree) **plus the equation of time** (Meeus, ch. 28). Most charting tools skip the second term, which swings between −14 and +16 minutes over the year: enough to change the hour pillar of any birth near an hour boundary.
- **Historical time zones and daylight saving**: give an IANA zone (`Asia/Shanghai`) and the clock in force is read from the tz database, so Beijing's 1986–1991 summer time and Kashgar on Beijing time come out right.
- **Solar-term month boundaries**: the year pillar turns at Lichun (立春) and each month pillar at its jie term (节), to the minute.
- **Zi-hour day change**: choose whether the day pillar turns at 23:00 (default) or at midnight (late zi hour, 晚子时).
- **Julian dates before 1582-10-15**, so historical charts line up with the calendar engine.

It does the calendar part only. There is no interpretation, scoring or pattern logic here.

Live demo: **[mingge.org](https://mingge.org)** casts charts with exactly these rules. The golden tests in `test/golden.json` were produced by the pipeline that serves mingge.org, and this library reproduces every one of them.

## Install

Not on npm yet. Install from GitHub:

```sh
npm install github:akifukaku/bazi-chart-rules
```

Requires Node 18+ (or any runtime with `Intl` time-zone data: browsers, Cloudflare Workers, Deno, Bun).

## Usage

```ts
import { fourPillars, solarTermsOfYear } from "bazi-chart-rules";

const r = fourPillars({
  year: 1988, month: 7, day: 10, hour: 10, minute: 0,
  longitude: 116.4,           // birthplace, degrees east; omit to skip correction
  timeZone: "Asia/Shanghai",  // clock of the birthplace; DST is applied from the tz database
});

r.pillars;          // { year: "戊辰", month: "己未", day: "丙寅", hour: "壬辰" }
r.standardMeridian; // 135  (UTC+9: China was on summer time)
r.offsetMinutes;    // -80
r.trueSolarTime;    // { year: 1988, month: 7, day: 10, hour: 8, minute: 40 }

fourPillars({ year: 1988, month: 8, day: 8, hour: 23, minute: 30 }, { ziRule: "00:00" });

solarTermsOfYear(2024).find((t) => t.name === "立春")?.time;
// { year: 2024, month: 2, day: 4, hour: 16, minute: 27, second: ... }  (UTC+8)
```

Lower-level pieces are exported too: `equationOfTimeMinutes`, `trueSolarOffsetMinutes`, `standardMeridianOf`, `zoneClock`, `civilToJdn`, `jdnToCivil`.

## The rules, precisely

| Rule | Choice |
| --- | --- |
| True solar offset | `(longitude − standardMeridian) × 4 + EoT`, rounded to whole minutes once, after the sum |
| Equation of time | Meeus, *Astronomical Algorithms* ch. 28 (about 0.5 s accuracy) |
| No birthplace | No correction at all, not even the equation of time |
| Clock meridian | UTC offset in force ÷ 4, from the IANA zone; `ignoreDst` if the record was not kept on summer time; default 120 |
| Solar terms | tyme4ts instants, compared on the corrected clock as UTC+8, as Chinese almanacs print them |
| Zi hour | `"23:00"` (default): the day turns at 23:00. `"00:00"`: late zi hour keeps the day pillar, the hour pillar is the next day's zi hour |
| Calendar | Julian before 1582-10-15, Gregorian after |

## Credits

Pillar and solar-term computation comes from [tyme4ts](https://github.com/6tail/tyme4ts) by 6tail (MIT). This library adds true solar time, time zones and the options above.

## License

MIT. See [LICENSE](./LICENSE).

---

## 中文说明

八字排盘的「口径」小库：只管把出生时刻换成四柱之前的历法部分，不含任何判定、断语、格局与评分。

- **真太阳时**：经度时差（每度 4 分钟）**加均时差**（Meeus 第 28 章）。均时差全年在 −14 到 +16 分钟之间摆，多数排盘工具不算，生在时辰交界附近的人会因此差一个时柱。
- **历史时区与夏令时**：传 IANA 时区（如 `Asia/Shanghai`），按 tz 数据库取当时钟表的 UTC 偏移；北京 1986–1991 年夏令时、喀什用北京时间都能对上。
- **节气换月**：年柱以立春为界，月柱以各「节」为界，精确到分钟。
- **子时换日**：日柱在 23:00 换（默认）或在 0:00 换（晚子时不换日），二选一。
- **1582-10-15 以前按儒略历**，与历法引擎对年月日的解读一致。

在线演示：**[命格 mingge.org](https://mingge.org)** 用的正是这套口径；`test/golden.json` 的对拍样例由 mingge.org 的排盘管线生成，本库逐条一致。

四柱与节气计算来自 6tail 的 [tyme4ts](https://github.com/6tail/tyme4ts)（MIT），本库在其上加了真太阳时、时区与上述口径选项。许可证 MIT。
