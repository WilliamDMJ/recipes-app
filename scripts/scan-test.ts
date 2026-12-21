/**
 * Scan test: runs the app's fridge scan on your own photos with several Claude models,
 * and scores each one against a list of what is really in the fridge.
 *
 *   npm run scan-test                         # all models
 *   npm run scan-test -- --models claude-haiku-5-5,claude-opus-5-5 --effort low
 *   npm run scan-test -- --dry-run            # check the folders, no AI calls
 *
 * Put each fridge in its own folder under scan-test/fridges/ (see scan-test/README.md).
 * Needs ANTHROPIC_API_KEY, or a sign-in from `ant auth login`. Every run is billed.
 */
import Anthropic from '@anthropic-ai/sdk';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { identifyFoodWithUsage, type ModelOptions, type Usage } from '../src/lib/claude';

const ROOT = path.resolve('scan-test');
const FRIDGES = path.join(ROOT, 'fridges');
const MAX_SIDE = 1400; // the same size the app sends (src/lib/photos.ts)
const JUDGE_MODEL = 'claude-opus-5-5';

// US dollars per million tokens, from https://platform.claude.com/docs/en/about-claude/pricing (Dec 2026).
const PRICES: Record<string, { input: number; output: number }> = {
  'claude-opus-5-5': { input: 4, output: 20 },
  'claude-sonnet-5-5': { input: 2, output: 10 },
  'claude-haiku-5-5': { input: 0.1, output: 0.5 },
};

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

const models = (arg('models') ?? Object.keys(PRICES).join(',')).split(',').map((m) => m.trim());
const effort = (arg('effort') ?? 'medium') as NonNullable<ModelOptions['effort']>;

const cost = (u: Usage) => {
  const price = PRICES[u.model] ?? Object.entries(PRICES).find(([id]) => u.model.startsWith(id))?.[1];
  return price ? (u.inputTokens * price.input + u.outputTokens * price.output) / 1e6 : NaN;
};

type Fridge = { name: string; photos: { base64: string }[]; truth: string[] };

async function loadFridges(): Promise<Fridge[]> {
  if (!fs.existsSync(FRIDGES)) throw new Error(`No folder ${FRIDGES}. See scan-test/README.md.`);
  const fridges: Fridge[] = [];
  for (const name of fs.readdirSync(FRIDGES).sort()) {
    const dir = path.join(FRIDGES, name);
    if (!fs.statSync(dir).isDirectory()) continue;
    // truth.txt, or any one .txt file (Windows can hide the extension, giving names like truth.txt.txt).
    const txts = fs.readdirSync(dir).filter((f) => /\.txt$/i.test(f));
    const truthName = txts.find((f) => f.toLowerCase() === 'truth.txt') ?? (txts.length === 1 ? txts[0] : undefined);
    if (!truthName) {
      console.warn(`Skipping ${name}: ${txts.length ? 'several .txt files, name one truth.txt' : 'no truth.txt'}`);
      continue;
    }
    const truthFile = path.join(dir, truthName);
    const truth = fs
      .readFileSync(truthFile, 'utf8')
      .split(/\r?\n/)
      .map((line) => line.replace(/#.*/, '').trim())
      .filter(Boolean);
    const files = fs.readdirSync(dir).filter((f) => /\.(jpe?g|png|heic|heif|avif|webp)$/i.test(f)).sort();
    if (files.length === 0) {
      console.warn(`Skipping ${name}: no photos`);
      continue;
    }
    const photos = await Promise.all(
      files.map(async (f) => {
        const jpeg = await sharp(path.join(dir, f))
          .rotate() // respect the phone's orientation
          .resize(MAX_SIDE, MAX_SIDE, { fit: 'inside', withoutEnlargement: true })
          .jpeg({ quality: 70 })
          .toBuffer();
        return { base64: jpeg.toString('base64') };
      }),
    );
    fridges.push({ name, photos, truth });
  }
  return fridges;
}

const MATCH_SCHEMA = {
  type: 'object',
  properties: {
    matches: {
      type: 'array',
      items: {
        type: 'object',
        properties: { truth: { type: 'integer' }, found: { type: 'integer' } },
        required: ['truth', 'found'],
        additionalProperties: false,
      },
    },
  },
  required: ['matches'],
  additionalProperties: false,
};

/** Asks a model which found items name the same food as which real items. */
async function matchItems(client: Anthropic, truth: string[], found: string[]) {
  const text = `A photo scanner listed the food it saw in a fridge. Compare its list with what is really there.

Really in the fridge (numbered):
${truth.map((t, i) => `${i}. ${t}`).join('\n')}

The scanner found (numbered):
${found.map((f, i) => `${i}. ${f}`).join('\n') || '(nothing)'}

Pair each real item with the scanner item that names the same food, if there is one. Count it as the same when a cook would use it as the same ingredient (e.g. "Cheddar" and "Cheddar cheese", "Eggs" and "Free-range eggs"), not when it is a different food (e.g. "Milk" and "Yogurt"). Use each number at most once on each side. Leave out real items the scanner missed.`;
  const response = await client.beta.messages.create({
    model: JUDGE_MODEL,
    max_tokens: 16000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { effort: 'low', format: { type: 'json_schema', schema: MATCH_SCHEMA } },
    messages: [{ role: 'user', content: text }],
  });
  if (response.stop_reason !== 'end_turn') throw new Error(`Matching stopped early: ${response.stop_reason}`);
  const block = response.content.find((b) => b.type === 'text');
  if (!block || block.type !== 'text') throw new Error('Matching returned no answer.');
  const { matches } = JSON.parse(block.text) as { matches: { truth: number; found: number }[] };
  // Keep each number once, in range, whatever the model sent.
  const usedTruth = new Set<number>();
  const usedFound = new Set<number>();
  return matches.filter(({ truth: t, found: f }) => {
    const ok = t >= 0 && t < truth.length && f >= 0 && f < found.length && !usedTruth.has(t) && !usedFound.has(f);
    if (ok) {
      usedTruth.add(t);
      usedFound.add(f);
    }
    return ok;
  });
}

type Row = {
  fridge: string;
  model: string;
  real: number;
  found: number;
  matched: number;
  seconds: number;
  dollars: number;
  missed: string[];
  extra: string[];
  error?: string;
};

const pct = (a: number, b: number) => (b === 0 ? '-' : `${Math.round((100 * a) / b)}%`);

async function main() {
  const fridges = await loadFridges();
  if (fridges.length === 0) throw new Error('No fridges to test. See scan-test/README.md.');
  console.log(`${fridges.length} fridge(s), models: ${models.join(', ')}, effort: ${effort}\n`);
  if (process.argv.includes('--dry-run')) {
    for (const f of fridges) console.log(`${f.name}: ${f.photos.length} photo(s), ${f.truth.length} real item(s)`);
    console.log('\nDry run: no AI calls made.');
    return;
  }

  const judge = new Anthropic();
  const rows: Row[] = [];
  for (const fridge of fridges) {
    for (const model of models) {
      process.stdout.write(`${fridge.name} / ${model} ... `);
      const start = Date.now();
      try {
        const { items, usage } = await identifyFoodWithUsage(undefined, fridge.photos, { model, effort });
        const seconds = (Date.now() - start) / 1000;
        const names = items.map((i) => i.name);
        const matches = await matchItems(judge, fridge.truth, names);
        const hitTruth = new Set(matches.map((m) => m.truth));
        const hitFound = new Set(matches.map((m) => m.found));
        rows.push({
          fridge: fridge.name,
          model,
          real: fridge.truth.length,
          found: names.length,
          matched: matches.length,
          seconds,
          dollars: cost(usage),
          missed: fridge.truth.filter((_, i) => !hitTruth.has(i)),
          extra: names.filter((_, i) => !hitFound.has(i)),
        });
        console.log(`found ${matches.length} of ${fridge.truth.length} in ${seconds.toFixed(1)} s`);
      } catch (e) {
        const message = e instanceof Error ? e.message : String(e);
        rows.push({ fridge: fridge.name, model, real: fridge.truth.length, found: 0, matched: 0, seconds: 0, dollars: 0, missed: [], extra: [], error: message });
        console.log(`failed: ${message}`);
      }
    }
  }

  // Summary per model. "Found" = share of real items it named; "Correct" = share of its items that are really there.
  const lines: string[] = [];
  lines.push(`# Scan test, ${new Date().toISOString().slice(0, 10)}`, '');
  lines.push(`${fridges.length} fridge(s), effort ${effort}. Cost is the scan only, at list prices.`, '');
  lines.push('| Model | Found (real items it named) | Correct (its items that are really there) | Avg seconds per scan | Avg cost per scan | Failed scans |');
  lines.push('| --- | --- | --- | --- | --- | --- |');
  for (const model of models) {
    const ok = rows.filter((r) => r.model === model && !r.error);
    const sum = (k: 'real' | 'found' | 'matched' | 'seconds' | 'dollars') => ok.reduce((s, r) => s + r[k], 0);
    const failed = rows.filter((r) => r.model === model && r.error).length;
    const avg = (k: 'seconds' | 'dollars') => (ok.length ? sum(k) / ok.length : NaN);
    lines.push(
      `| ${model} | ${pct(sum('matched'), sum('real'))} | ${pct(sum('matched'), sum('found'))} | ${avg('seconds').toFixed(1)} | $${avg('dollars').toFixed(4)} | ${failed} |`,
    );
  }
  lines.push('', '## Details', '');
  for (const r of rows) {
    lines.push(`### ${r.fridge} / ${r.model}`);
    if (r.error) {
      lines.push(`Failed: ${r.error}`, '');
      continue;
    }
    lines.push(`Named ${r.matched} of ${r.real} real items, plus ${r.extra.length} not on the list.`);
    if (r.missed.length) lines.push(`- Missed: ${r.missed.join(', ')}`);
    if (r.extra.length) lines.push(`- Not on the list: ${r.extra.join(', ')}`);
    lines.push('');
  }

  const report = lines.join('\n');
  const out = path.join(ROOT, `results-${new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)}.md`);
  fs.writeFileSync(out, report);
  console.log(`\n${lines.slice(0, 5 + models.length + 1).join('\n')}\n\nFull report: ${out}`);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
