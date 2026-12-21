/** A timer suggested by a time written in a recipe step, e.g. "bake for 20 minutes". */
export type StepTimer = {
  /** The words it came from, e.g. "20 minutes". */
  label: string;
  seconds: number;
};

const WORDS: Record<string, number> = {
  a: 1,
  an: 1,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  fifteen: 15,
  twenty: 20,
  thirty: 30,
  forty: 40,
  'forty-five': 45,
  sixty: 60,
};

const NUMBER = String.raw`(\d+(?:[.,]\d+)?(?:\s*½)?|½|${Object.keys(WORDS).join('|')})`;
const UNIT = String.raw`(hours?|hrs?|minutes?|mins?|seconds?|secs?)`;
// "20 minutes", "1-2 hours", "10 to 15 mins", "1½ hours", "half an hour".
const PATTERN = new RegExp(
  String.raw`\b(?:${NUMBER}\s*(?:-|–|to|or)\s*)?${NUMBER}\s*${UNIT}\b|\b(half an hour)\b`,
  'gi',
);

function toNumber(raw: string): number {
  const text = raw.trim().toLowerCase();
  if (text in WORDS) return WORDS[text];
  const half = text.includes('½') ? 0.5 : 0;
  const digits = text.replace('½', '').replace(',', '.').trim();
  return (digits ? parseFloat(digits) : 0) + half;
}

function unitSeconds(unit: string): number {
  const u = unit.toLowerCase();
  if (u.startsWith('h')) return 3600;
  if (u.startsWith('m')) return 60;
  return 1;
}

/**
 * Finds the times in a step so the cook can start a timer with one tap.
 * For a range like "10-15 minutes" it uses the shorter time, so you check early.
 */
export function findStepTimers(step: string): StepTimer[] {
  const timers: StepTimer[] = [];
  for (const match of step.matchAll(PATTERN)) {
    const [label, from, to, unit, halfHour] = match;
    let seconds: number;
    if (halfHour) {
      seconds = 1800;
    } else {
      const amount = from ? Math.min(toNumber(from), toNumber(to)) : toNumber(to);
      seconds = Math.round(amount * unitSeconds(unit));
    }
    // Skip zero and anything over 12 hours (e.g. "leave overnight" is not a kitchen timer).
    if (seconds <= 0 || seconds > 12 * 3600) continue;
    if (timers.some((t) => t.seconds === seconds)) continue;
    timers.push({ label: label.trim(), seconds });
  }
  return timers;
}

/** 1:05:00, 12:30, 0:45 */
export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.ceil(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
}
