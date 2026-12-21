# Peekachef (recipes-app)

A phone app (iPhone and Android) that looks at photos of your fridge, lists the food it finds, and suggests meals you can make with it.

## What it does

1. **Snap your fridge.** Take one or more photos (shelves, door, freezer, cupboard), or pick them from your library.
2. **Check the list.** Claude lists the food it sees in all the photos, grouped by type (produce, dairy and eggs, meat and fish, and so on). Filter by type, search, remove anything wrong, or add what it missed.
3. **Get recipes.** The app looks up real recipes with photos in [TheMealDB](https://www.themealdb.com), and Claude picks the ones that fit your ingredients best and says what's missing for each.
4. **Cook.** Open a recipe to see a big photo of the dish, which of your ingredients it uses, the full ingredient list and the steps.

## Try it on your phone

You need a computer with [Node.js](https://nodejs.org) (the LTS version) and the free **Expo Go** app on your phone (App Store or Google Play).

```bash
git clone https://github.com/WilliamDMJ/recipes-app.git
cd recipes-app
npm install
npx expo start
```

A QR code appears in the terminal. On iPhone, scan it with the Camera app; on Android, scan it from inside Expo Go. Your phone and computer need to be on the same Wi-Fi. If that doesn't work, run `npx expo start --tunnel` instead.

### Add your Claude API key

The app uses Claude to read the photos and choose recipes, so it needs an Anthropic API key:

1. Sign in at the [Claude Console](https://platform.claude.com) and create an API key.
2. In the app, tap the gear icon (top right) and paste the key. It is stored only on your phone, in its secure storage.

Each scan and each recipe search is one request to Claude, which costs a few cents.

## Demo mode

`npm run demo` starts the app with sample fridge photos, ingredients and recipes, so you can tap through it without an API key or internet. Press `w` to open it in a browser. Try it in your browser: https://williamdmj.github.io/recipes-app/ (built from the `gh-pages` branch).

## Product and design documents

The [docs](docs/) folder holds the briefing documents: user research ([evidence.md](docs/evidence.md)), product requirements and user stories ([product.md](docs/product.md)), the design system ([design.md](docs/design.md)) and the technology stack ([architecture.md](docs/architecture.md)). [docs/README.md](docs/README.md) explains why each one is useful.

## How it's built

- [Expo](https://expo.dev) SDK 58 and React Native, with Expo Router. Screens are in `src/app/`.
- `src/lib/claude.ts`: the two Claude calls (find food in photos, rank recipes), using `claude-opus-5-5` with structured JSON output.
- `src/lib/mealdb.ts`: recipe search in TheMealDB.
- `src/lib/store.tsx`: app state (photos, ingredients, suggestions).
- `src/theme.ts`: colours from design option A, "Fresh & friendly".

Checks: `npx tsc --noEmit` and `npx expo lint`.

## Before a public release

- **Move the Claude calls to a small server.** Right now each user pastes their own API key, which is fine for testing but not for an app store release.
- **Get a TheMealDB supporter key.** The app uses the free test key `1`, which is meant for development.
- Ingredients found in a photo stay in the list if you remove that photo; remove them by hand.
