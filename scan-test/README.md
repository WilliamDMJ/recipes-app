# Scan test

Tests how well each Claude model finds the food in real fridge photos, using the app's own
scan prompt (`identifyFood` in `src/lib/claude.ts`). It answers: is Claude Opus 5.5 (what the
app uses now) worth its price, or does the cheaper Sonnet 5.5 or Haiku 5.5 do as well?

## 1. Add your fridges

Make one folder per fridge (or per scan) under `scan-test/fridges/`. Put in it the photos you
would take in the app (shelves, door, freezer), and a `truth.txt` listing what is really there,
one item per line:

```
scan-test/fridges/
  home-monday/
    shelves.jpg
    door.jpg
    truth.txt
  friend-flat/
    photo1.jpg
    truth.txt
```

```
# truth.txt: one item per line, in everyday words. Lines starting with # are ignored.
Eggs
Cheddar
Milk
Cherry tomatoes
Chicken breast
Ketchup
```

Only list food you can see in the photos. 10 to 20 fridges give a fair picture; 5 is enough
for a first look. Photos and results are never committed (see `.gitignore`).

## 2. Sign in

```bash
ant auth login        # or set ANTHROPIC_API_KEY
```

## 3. Run it

```bash
npm install
npm run scan-test -- --dry-run     # checks the folders, no AI calls, free
npm run scan-test                  # Opus 5.5, Sonnet 5.5 and Haiku 5.5 at medium effort
npm run scan-test -- --models claude-haiku-5-5 --effort low
```

Each scan is billed to your account. As a rough guide, 20 fridges with two photos each cost
about $1.50 for all three models together, plus about $0.40 for scoring (an estimate:
thinking length varies).

## Reading the results

The run prints a table and saves a full report as `scan-test/results-<date>.md`.

- **Found**: share of the real items the model named. Higher means fewer things missed.
- **Correct**: share of the model's items that are on your list. Lower means it named
  things that are not there. Check the "Not on the list" lines in the report: sometimes the
  model is right and the item was just left out of `truth.txt`.
- **Avg seconds** and **Avg cost** are per scan.

Opus 5.5 at low effort decides whether a found item and a real item are the same food (for
example "Cheddar" and "Cheddar cheese"), so the score can be off by an item now and then.
