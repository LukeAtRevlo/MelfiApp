// Weekly insights for the Today screen.
// Privacy: insights are worked out from schedule numbers only: dates, start and end times, totals and the
// therapist's own settings. Nothing about who a session is with can reach this file (see InsightSession),
// so the same facts could later be worded by an AI without breaking the promise. See DESIGN.md section 8.
//
// How it works: buildWeekFacts turns the week into numbers; each detector looks for one thing and may
// suggest an insight with a score; chooseInsight shows the most important one, and on calmer weeks takes
// turns between those that matter about as much, so the card doesn't say the same thing every day.

import { addDays, formatTime, fromDateKey, toDateKey } from "@/lib/dates";

export type Insight = {
  label: string;
  message: string;
  /** The key fact within `message`, shown in yellow Lora italic */
  highlight?: string;
  action?: { label: string; date: string };
};

/** A session as insights see it: when, and nothing else */
export type InsightSession = {
  /** "YYYY-MM-DD", local */
  date: string;
  /** Minutes since midnight */
  start: number;
  end: number;
};

export type InsightInput = {
  now: Date;
  /** This week's sessions (cancelled ones left out) */
  sessions: InsightSession[];
  /**
   * Session totals for the weeks before this one, most recent first. `undefined` where a week hasn't
   * loaded, which ends a run of busy weeks and is left out of "your usual week".
   */
  pastWeeks: (number | undefined)[];
  /** Sessions a day that feels right (the daily limit) */
  capacity: number;
  /** Minutes kept free after each session */
  bufferMinutes: number;
  /** How many days this week have working hours */
  workingDays: number;
};

// ---------------------------------------------------------------------------------------------------
// Facts: the week as numbers

type DayFacts = {
  date: string;
  day: Date;
  count: number;
  /** Today or later: worth suggesting something about */
  ahead: boolean;
  /** Minutes from the first session's start to the last one's end */
  span: number;
  firstStart: number;
  lastEnd: number;
  /** The most sessions in a row with less than a proper break between them, and when that run starts */
  longestRun: { length: number; start: number };
  /** Sessions both before and after lunch, with no half hour free around midday */
  noLunchBreak: boolean;
};

export type WeekFacts = {
  days: DayFacts[];
  total: number;
  /** Average of the earlier weeks that had sessions; undefined without at least two to go on */
  usualWeek?: number;
  /** This week and the ones before it in a row at 85% of capacity or more (0 if this week isn't) */
  busyWeeksInARow: number;
  capacity: number;
  /** A number between 0 and the number of days since 1970: stable for a day, then moves on */
  dayNumber: number;
};

/** A gap shorter than this between sessions doesn't count as a break */
const breakMinutes = (bufferMinutes: number) => Math.max(bufferMinutes, 10);
const LUNCH = { from: 12 * 60, to: 14 * 60, needs: 30 };
const LONG_DAY = 9 * 60;
const NEAR_CAPACITY = 0.85;

function dayFacts(date: string, sessions: InsightSession[], today: string, bufferMinutes: number): DayFacts {
  const times = sessions.filter((s) => s.date === date).sort((a, b) => a.start - b.start);
  const firstStart = times[0]?.start ?? 0;
  const lastEnd = times.reduce((latest, s) => Math.max(latest, s.end), 0);

  // Runs of sessions with no proper break between them
  let longestRun = { length: times.length ? 1 : 0, start: firstStart };
  let run = { length: 1, start: firstStart };
  for (let i = 1; i < times.length; i++) {
    const gap = times[i].start - times[i - 1].end;
    run = gap < breakMinutes(bufferMinutes) ? { length: run.length + 1, start: run.start } : { length: 1, start: times[i].start };
    if (run.length > longestRun.length) longestRun = run;
  }

  // Any half hour free between 12:00 and 14:00?
  const busyAroundLunch = times.filter((s) => s.end > LUNCH.from && s.start < LUNCH.to);
  let free = 0;
  let cursor = LUNCH.from;
  for (const s of busyAroundLunch) {
    free = Math.max(free, s.start - cursor);
    cursor = Math.max(cursor, s.end);
  }
  free = Math.max(free, LUNCH.to - cursor);
  const worksBothSides = times.some((s) => s.start < LUNCH.from) && times.some((s) => s.end > LUNCH.to);

  return {
    date,
    day: fromDateKey(date),
    count: times.length,
    ahead: date >= today,
    span: times.length ? lastEnd - firstStart : 0,
    firstStart,
    lastEnd,
    longestRun,
    noLunchBreak: worksBothSides && free < LUNCH.needs,
  };
}

export function buildWeekFacts(input: InsightInput): WeekFacts {
  const { now, sessions, pastWeeks, capacity, bufferMinutes, workingDays } = input;
  const today = toDateKey(now);
  const monday = addDays(now, -((now.getDay() + 6) % 7));
  const days = Array.from({ length: 7 }, (_, i) => dayFacts(toDateKey(addDays(monday, i)), sessions, today, bufferMinutes));
  const total = days.reduce((sum, d) => sum + d.count, 0);

  const earlier = pastWeeks.filter((n): n is number => n !== undefined && n > 0);
  const usualWeek = earlier.length >= 2 ? earlier.reduce((sum, n) => sum + n, 0) / earlier.length : undefined;

  const weekCapacity = capacity * workingDays;
  const isBusy = (n: number | undefined) => n !== undefined && weekCapacity > 0 && n >= weekCapacity * NEAR_CAPACITY;
  let busyWeeksInARow = 0;
  for (const n of [total, ...pastWeeks]) {
    if (!isBusy(n)) break;
    busyWeeksInARow++;
  }

  return {
    days,
    total,
    usualWeek,
    busyWeeksInARow,
    capacity,
    dayNumber: Math.floor(fromDateKey(today).getTime() / 86_400_000),
  };
}

// ---------------------------------------------------------------------------------------------------
// Detectors: each looks for one thing

type Candidate = { id: string; score: number; insight: Insight };
type Detector = (facts: WeekFacts) => Candidate | undefined;

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;
const weekday = (day: Date) => day.toLocaleDateString("en-GB", { weekday: "long" });
const ORDINALS = ["first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth"];
/** One of a few ways of saying the same thing, steady for the day */
const pick = <T>(options: readonly T[], facts: WeekFacts) => options[facts.dayNumber % options.length];
const lookAt = (d: DayFacts) => ({ label: `Look at ${weekday(d.day)}`, date: d.date });

/** The coming day (today or later) with the most of something */
const mostAhead = (facts: WeekFacts, measure: (d: DayFacts) => number, at: number) =>
  facts.days
    .filter((d) => d.ahead && measure(d) >= at)
    .reduce<DayFacts | undefined>((best, d) => (!best || measure(d) > measure(best) ? d : best), undefined);

const overLimit: Detector = (facts) => {
  const day = mostAhead(facts, (d) => d.count, facts.capacity + 1);
  if (!day) return undefined;
  const name = weekday(day.day);
  const extra = day.count - facts.capacity;
  const sessions = plural(day.count, "session");
  // The lightest other weekday still to come, as somewhere one could go
  const lighter = facts.days
    .slice(0, 5)
    .filter((d) => d.ahead && d.date !== day.date && d.count < facts.capacity)
    .reduce<DayFacts | undefined>((light, d) => (!light || d.count < light.count ? d : light), undefined);
  return {
    id: `over-limit:${day.date}`,
    score: 95,
    insight: {
      label: "Week look-ahead",
      message:
        `${name} has ${sessions}, ${extra === 1 ? "one" : extra} more than your daily limit.` +
        (lighter ? ` Could one move to ${weekday(lighter.day)}, which has room?` : " Could one move to another day?"),
      highlight: sessions,
      action: lookAt(day),
    },
  };
};

const backToBack: Detector = (facts) => {
  const day = mostAhead(facts, (d) => d.longestRun.length, 3);
  if (!day) return undefined;
  const run = `${day.longestRun.length} sessions back to back`;
  return {
    id: `back-to-back:${day.date}`,
    score: 70 + 5 * (day.longestRun.length - 3),
    insight: {
      label: "Week look-ahead",
      message: pick(
        [
          `${weekday(day.day)} has ${run} from ${formatTime(day.longestRun.start)}. A short pause between them could help.`,
          `On ${weekday(day.day)} there are ${run}, starting at ${formatTime(day.longestRun.start)}. Could you leave a little room for notes?`,
        ],
        facts,
      ),
      highlight: run,
      action: lookAt(day),
    },
  };
};

const noLunch: Detector = (facts) => {
  const day = facts.days.find((d) => d.ahead && d.noLunchBreak);
  if (!day) return undefined;
  const phrase = "no break around lunchtime";
  return {
    id: `no-lunch:${day.date}`,
    score: 60,
    insight: {
      label: "Week look-ahead",
      message: `${weekday(day.day)} has ${phrase}. Could you keep half an hour free to eat?`,
      highlight: phrase,
      action: lookAt(day),
    },
  };
};

const longDay: Detector = (facts) => {
  const day = mostAhead(facts, (d) => d.span, LONG_DAY);
  if (!day) return undefined;
  const hours = Math.round(day.span / 60);
  // "an 8-hour day", "an 11-hour day", "a 10-hour day"
  const length = `${[8, 11, 18].includes(hours) ? "an" : "a"} ${hours}-hour day`;
  return {
    id: `long-day:${day.date}`,
    score: 55 + Math.round((day.span - LONG_DAY) / 30),
    insight: {
      label: "Week look-ahead",
      message: `${weekday(day.day)} runs from ${formatTime(day.firstStart)} to ${formatTime(day.lastEnd)}, ${length}. Could the evening be a quiet one?`,
      highlight: length,
      action: lookAt(day),
    },
  };
};

const comparedWithUsual: Detector = (facts) => {
  const { total, usualWeek } = facts;
  if (usualWeek === undefined) return undefined;
  const usual = Math.round(usualWeek);
  const sessions = plural(total, "session");
  if (total >= usualWeek * 1.25 && total - usualWeek >= 3) {
    return {
      id: "busier-than-usual",
      score: 65,
      insight: {
        label: "Your week",
        message: `A busier week than usual: ${sessions}, against your usual ${usual}. Go gently with yourself.`,
        highlight: sessions,
      },
    };
  }
  if (total > 0 && total <= usualWeek * 0.6 && usualWeek - total >= 3) {
    return {
      id: "lighter-than-usual",
      score: 30,
      insight: {
        label: "Your week",
        message: `A lighter week than usual: ${sessions}, against your usual ${usual}. Room for admin, or a breather.`,
        highlight: sessions,
      },
    };
  }
  return undefined;
};

const busyRun: Detector = (facts) => {
  const weeks = facts.busyWeeksInARow;
  if (weeks < 3) return undefined;
  const run = `${ORDINALS[weeks - 1] ?? `${weeks}th`} week in a row`;
  return {
    id: "busy-run",
    score: 75,
    insight: {
      label: "Lately",
      message: `Your ${run} near your limit. Could next week be a little lighter?`,
      highlight: run,
    },
  };
};

const atLimit: Detector = (facts) => {
  const day = facts.days.find((d) => d.ahead && d.count === facts.capacity && d.count > 0);
  if (!day) return undefined;
  const sessions = plural(day.count, "session");
  return {
    id: `at-limit:${day.date}`,
    score: 40,
    insight: {
      label: "Week look-ahead",
      message: `${weekday(day.day)} is full, with ${sessions}. Could you keep a little space around it?`,
      highlight: sessions,
      action: lookAt(day),
    },
  };
};

const quietOrSteady: Detector = (facts) => {
  if (facts.total === 0) {
    return {
      id: "empty",
      score: 20,
      insight: {
        label: "Week look-ahead",
        message: "Nothing booked this week. A good moment to rest, or to open a few times.",
      },
    };
  }
  const sessions = plural(facts.total, "session");
  const workingDays = plural(facts.days.filter((d) => d.count > 0).length, "day");
  return {
    id: "steady",
    score: 10,
    insight: {
      label: "Week look-ahead",
      message: pick(
        [
          `A steady week: ${sessions} across ${workingDays}, with room to breathe.`,
          `${sessions} across ${workingDays} this week, and space between them. Nicely balanced.`,
        ],
        facts,
      ),
      highlight: sessions,
    },
  };
};

const DETECTORS: Detector[] = [overLimit, busyRun, backToBack, comparedWithUsual, noLunch, longDay, atLimit, quietOrSteady];

// ---------------------------------------------------------------------------------------------------
// Choosing one

/** Anything this important is always shown first */
const ALWAYS_FIRST = 80;
/** Insights within this many points of the top take turns, a different one each day */
const TAKE_TURNS_WITHIN = 15;

export function chooseInsight(facts: WeekFacts): Insight {
  const candidates = DETECTORS.map((detect) => detect(facts))
    .filter((c): c is Candidate => c !== undefined)
    .sort((a, b) => b.score - a.score);
  const [top] = candidates;
  if (top.score >= ALWAYS_FIRST) return top.insight;
  const turns = candidates.filter((c) => c.score >= top.score - TAKE_TURNS_WITHIN);
  return turns[facts.dayNumber % turns.length].insight;
}

/** The insight for this week */
export const getWeekInsight = (input: InsightInput) => chooseInsight(buildWeekFacts(input));
