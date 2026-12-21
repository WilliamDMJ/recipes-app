# Peekachef architecture

> **Why this document is useful.** It is the map of the code: which technologies we chose and why, where each kind of data lives, and what talks to what. Anyone changing the app (you, a helper, or an AI coding agent starting a fresh session) reads it once and knows where a change belongs and what it might break. Writing down *why* each choice was made also stops the same debate from happening twice.

## Overview

```mermaid
flowchart LR
    subgraph Phone["Phone (Expo app)"]
        UI["Screens<br/>src/app/"] --> Stores["State providers<br/>src/lib/*Store, store.tsx"]
        Stores --> Logic["Pure logic<br/>tastes, unsure, useItUp,<br/>shoppingList, stepTimers"]
        Stores --> Local[("On-phone storage<br/>SecureStore / AsyncStorage")]
        Stores --> ClaudeTS["claude.ts"]
        Stores --> MealTS["mealdb.ts"]
        Stores -.demo build.-> Demo["demo.ts<br/>sample data"]
    end
    ClaudeTS -->|"photos + prompts (HTTPS)"| Claude["Anthropic API<br/>claude-opus-5-5"]
    MealTS -->|"ingredient search (HTTPS)"| MealDB["TheMealDB"]
```

Everything runs on the phone. There is no Peekachef server yet: the phone calls the Anthropic API with the user's own key, and TheMealDB with its free test key.

## Technology stack

| Layer | Choice | Version | Why |
| --- | --- | --- | --- |
| App framework | **Expo** + **React Native** | SDK 58, RN 0.88, React 19.3 | One codebase for iPhone and Android (William wants a phone app, not a website). Try it instantly in Expo Go; build for stores with EAS. Also exports to web, which gives the browser demo for free. |
| Language | **TypeScript** | 6.0 | Catches mistakes before running, and the types (`src/lib/types.ts`) document the data. |
| Navigation | **Expo Router** | 58.1 | Each file in `src/app/` is a screen, so the folder *is* the sitemap. |
| AI | **Claude Opus 5.5** via `@anthropic-ai/sdk` | SDK 1.23 | Reads several fridge photos at once, flags unsure and going-off items, and ranks recipes. Structured JSON output means the app gets data, not prose. Chosen after the food recognition comparison; the scan test (`npm run scan-test`) compares Opus, Sonnet and Haiku on real fridges. |
| Recipes | **TheMealDB** | v1 API, key `1` | Real recipes with a real photo for every dish (William preferred real photos to AI images). Free for development. |
| Images | `expo-image`, `expo-image-picker`, `expo-image-manipulator` | 58.0 | Camera and library access; photos are shrunk before upload; dish photos are cached and fade in. |
| Storage | `expo-secure-store`, `@react-native-async-storage/async-storage` | 58.0, 2.2 | Secure store for the API key and tastes; AsyncStorage for the shopping list, favorites and appearance. Web falls back to `localStorage`. |
| Cooking mode | `expo-keep-awake` | 58.0 | Screen stays on while cooking. |
| Theming | `expo-system-ui` + `src/theme.tsx` | 58.0 | Light and dark colour sets, following the phone or a manual choice. |
| Checks | ESLint (`eslint-config-expo`), `tsc`, Node's test runner | | `npm run lint`, `npm run typecheck`, `npm test` |
| Hosting (demo) | GitHub Pages, `gh-pages` branch | | Free public link to the web demo. |

## Code layout

```
src/
├── app/                 Screens (Expo Router). One file per screen, see product.md section 4.
│   ├── _layout.tsx      Providers + one Stack navigator
│   ├── index.tsx        Welcome, scanning, fridge list
│   ├── recipes.tsx      Recipes for you
│   ├── recipe/[id].tsx  Recipe page
│   ├── cook/[id].tsx    Cooking mode
│   ├── favorites.tsx, shopping-list.tsx, tastes.tsx, settings.tsx
├── components/          Shared UI, see design.md
├── lib/
│   ├── types.ts         Photo, Ingredient, Recipe, Suggestion, categories
│   ├── store.tsx        The current scan: photos, ingredients, suggestions
│   ├── claude.ts        The AI calls: identifyFood, understandAnswer, rankRecipes
│   ├── mealdb.ts        Recipe search and lookup
│   ├── tastes.ts / tastesStore.tsx           Diets, allergies, filtering
│   ├── shoppingList.ts / shoppingListStore.tsx
│   ├── favorites.tsx, useItUp.ts, unsure.ts, guessCategory.ts, stepTimers.ts, foodIcon.ts
│   ├── photos.ts        Take / pick / shrink photos
│   ├── apiKey.ts        Save and read the key
│   └── demo.ts          Sample data when EXPO_PUBLIC_DEMO=1
└── theme.tsx            Colours, dark mode, makeStyles
scripts/scan-test.ts     Compares AI models on real fridge photos
tests/                   Unit tests for pure logic
```

**Rule of thumb:** screens show things, providers hold state, `lib/` files with no React in them hold the logic (and are the ones with tests).

## How a scan works

1. The user adds photos (`photos.ts` shrinks each one and keeps it as base64).
2. `store.scanPhotos` sends them to `identifyFood` (`claude.ts`): one request, all photos, JSON schema answer with name, search term, category, use-soon and unsure flags.
3. `mergeScanned` (`unsure.ts`) adds the results to the list without duplicates.
4. "Find recipes": `findCandidateRecipes` (`mealdb.ts`) searches TheMealDB for up to 12 ingredients (use-soon ones first) and keeps the recipes that use the most of them (15, or 25 when tastes are set, because some will be dropped).
5. `fitsTastes` (`tastes.ts`) drops recipes that break a diet, allergy or dislike, in plain code, *before* the AI sees them, so a safety rule never depends on the AI.
6. `rankRecipes` (`claude.ts`) asks the AI to pick and explain the best fits, preferring use-soon items and favourite cuisines. `putUseItUpFirst` reorders, and the recipes screen runs `applyTastes` once more as a final check and to count what was hidden.

## Data and privacy

| Data | Where it lives | Leaves the phone? |
| --- | --- | --- |
| Fridge photos | Memory only, during the scan | Yes, to Anthropic, for that one request |
| Ingredient list, suggestions | Memory only | Ingredient names go to Anthropic and TheMealDB |
| API key | Secure store (Keychain / Keystore) | Only to Anthropic |
| Tastes | Secure store | Diet/cuisine preferences are not sent; filtering is local. Favourite cuisines go to Anthropic to break ties. |
| Favorites, shopping list, appearance | AsyncStorage | No |

## Key decisions

| Decision | Why | Revisit when |
| --- | --- | --- |
| Call Claude straight from the phone with the user's own key | Fastest way to a working personal app, no server to run | Before any public release: move AI calls to a small backend (Backend project #13) |
| Allergy filtering in code, not in the AI prompt | Safety rules must be predictable and testable | Never |
| Real recipe database instead of AI-written recipes | Real photos, tested recipes, no made-up dishes | If TheMealDB's range is too small |
| No accounts | Personal use; less to build and secure | If syncing between phones is wanted |
| Demo mode built into the app | The browser demo is the real app, so it never drifts from it | |

## Running, checking and building

- Run: `npm install`, then `npx expo start` (see the main README for Expo Go and the API key).
- Demo: `npm run demo`, then press `w`.
- Checks before every PR: `npm run typecheck`, `npm run lint`, `npm test`.
- Store builds (later): EAS Build and Submit (`npx eas-cli@latest build`). Native folders are generated; never edit `ios/` or `android/` by hand.
- Always use `npx expo install <package>` so versions match SDK 58.
