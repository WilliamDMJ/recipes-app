// Helpers for the recipe page: scaling amounts to a different number of servings,
// and spotting how long a step takes.

const FRACTIONS: Record<string, number> = { '¼': 0.25, '½': 0.5, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3, '⅛': 0.125 };

// A leading amount: "2", "1.5", "1/2", "1 1/2", "1½", "½", "2-3".
const AMOUNT =
  /^(?:(\d+)\s+(\d+)\/(\d+)|(\d+)\/(\d+)|(\d+(?:[.,]\d+)?)(?:\s*([¼½¾⅓⅔⅛]))?|([¼½¾⅓⅔⅛]))(?:\s*(?:-|–|to)\s*(\d+(?:[.,]\d+)?))?/;

const num = (s: string) => Number(s.replace(',', '.'));

function parseAmount(measure: string): { value: number; upper?: number; length: number } | null {
  const m = measure.match(AMOUNT);
  if (!m) return null;
  const [all, mixedWhole, mixedNum, mixedDen, fracNum, fracDen, plain, plainGlyph, glyph, upper] = m;
  let value = 0;
  if (mixedWhole) value = num(mixedWhole) + num(mixedNum) / num(mixedDen);
  else if (fracNum) value = num(fracNum) / num(fracDen);
  else if (plain) value = num(plain) + (plainGlyph ? FRACTIONS[plainGlyph] : 0);
  else if (glyph) value = FRACTIONS[glyph];
  if (!value || !Number.isFinite(value)) return null;
  return { value, upper: upper ? num(upper) : undefined, length: all.length };
}

/** A friendly way to write an amount: whole numbers, halves, quarters and thirds. */
export function formatAmount(n: number): string {
  if (n >= 10) return String(Math.round(n));
  const whole = Math.floor(n);
  const rest = n - whole;
  const nice: [number, string][] = [
    [0, ''],
    [0.25, '¼'],
    [1 / 3, '⅓'],
    [0.5, '½'],
    [2 / 3, '⅔'],
    [0.75, '¾'],
    [1, ''],
  ];
  const [value, glyph] = nice.reduce((best, x) => (Math.abs(x[0] - rest) < Math.abs(best[0] - rest) ? x : best));
  const w = value === 1 ? whole + 1 : whole;
  if (!glyph) return String(w);
  return w ? `${w}${glyph}` : glyph;
}

/**
 * The amount for a different number of servings, e.g. "200 g" × 1.5 → "300 g", "1/2 cup" × 2 → "1 cup".
 * Amounts without a number ("to taste", "a handful") stay as they are.
 */
export function scaleMeasure(measure: string, factor: number): string {
  if (factor === 1) return measure;
  const parsed = parseAmount(measure.trim());
  if (!parsed) return measure;
  const scaled = (parsed.upper ?? parsed.value) * factor;
  const lower = formatAmount(parsed.value * factor);
  const amount = parsed.upper ? `${lower}-${formatAmount(parsed.upper * factor)}` : lower;
  return amount + fixPlural(measure.trim().slice(parsed.length), scaled);
}

// Units that read wrong after scaling: "1 handfuls", "2 clove".
const UNITS: [one: string, many: string][] = [
  ['handful', 'handfuls'],
  ['clove', 'cloves'],
  ['slice', 'slices'],
  ['sprig', 'sprigs'],
  ['tin', 'tins'],
  ['can', 'cans'],
  ['cup', 'cups'],
  ['pinch', 'pinches'],
  ['leaf', 'leaves'],
];

function fixPlural(rest: string, amount: number): string {
  const m = rest.match(/^(\s*)([a-z]+)\b/i);
  if (!m) return rest;
  const unit = UNITS.find(([one, many]) => m[2].toLowerCase() === one || m[2].toLowerCase() === many);
  if (!unit) return rest;
  const word = amount > 1 ? unit[1] : unit[0];
  return m[1] + word + rest.slice(m[0].length);
}

/** How long a step says it takes, in minutes, e.g. "Bake for 20-25 minutes" → 25. Undefined if it doesn't say. */
export function stepMinutes(step: string): number | undefined {
  let best: number | undefined;
  const re = /(\d+(?:\.\d+)?)(?:\s*(?:-|–|to)\s*(\d+(?:\.\d+)?))?\s*(hours?|hrs?|minutes?|mins?)\b/gi;
  for (const m of step.matchAll(re)) {
    const n = Number(m[2] ?? m[1]);
    const minutes = /^h/i.test(m[3]) ? n * 60 : n;
    best = (best ?? 0) + minutes;
  }
  return best && best > 0 ? Math.round(best) : undefined;
}

/** "45 min", "1 hr", "1 hr 20 min". */
export function formatMinutes(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} hr ${m} min` : `${h} hr`;
}

/**
 * Splits instructions that come as one long paragraph into steps of one or two sentences,
 * so they are easier to follow. Short steps are left as they are.
 */
export function splitLongSteps(steps: string[], maxLength = 260): string[] {
  return steps.flatMap((step) => {
    if (step.length <= maxLength) return [step];
    const sentences = step.match(/[^.!?]+(?:[.!?]+(?=\s|$)|$)/g)?.map((s) => s.trim()).filter(Boolean) ?? [step];
    const out: string[] = [];
    let current = '';
    for (const s of sentences) {
      if (current && (current + ' ' + s).length > maxLength / 1.5) {
        out.push(current);
        current = s;
      } else current = current ? `${current} ${s}` : s;
    }
    if (current) out.push(current);
    return out;
  });
}
