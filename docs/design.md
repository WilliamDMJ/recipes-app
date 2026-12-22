# Peekachef design system

> **Why this document is useful.** A design system is the set of decisions you make once and then reuse: colours, type sizes, spacing, components and the rules for using them. Without it, each new screen re-invents buttons and greens, and the app slowly stops looking like one product. With it, a new feature (or an AI agent building one) picks existing parts and gets a screen that fits on the first try. It is the **surface** plane of the five planes in [product.md](product.md).

Style: **"Fresh & friendly"** (option A, chosen by William). Soft green background, white rounded cards, one strong green for actions, big real food photos.

Code source of truth: `src/theme.tsx` (colours, radius) and `src/components/` (components). If this file and the code disagree, the code wins, and this file should be fixed.

## Principles

1. **Food first.** Dish photos are large and real. Chrome around them stays quiet.
2. **One main action.** Each screen has one big green button. Everything else is secondary.
3. **The food list is the point of the fridge screen.** Questions and reminders are one slim row that opens a panel, never big cards above the list. (A first-time tester couldn't tell what the screen was when the cards filled it.)
4. **Friendly, plain words.** "What's for dinner? Ask your fridge." Not "Initiate scan".
5. **Every tap answers.** Pressed items sink to 96 % size.
6. **Works in the dark.** Every colour has a light and dark value. Never hard-code a hex in a screen.

## Colour tokens

Use `const { colors } = useTheme()` or `makeStyles((colors) => …)`.

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `background` | `#F4F8F2` | `#0E1611` | Screen background |
| `surface` | `#FFFFFF` | `#18241D` | Cards, secondary buttons, pills |
| `surfaceMuted` | `#EEF4EE` | `#223229` | Inputs, quiet fills |
| `text` | `#1C2B22` | `#E8F1EA` | Titles and main text |
| `body` | `#2B3A30` | `#D3DFD6` | Long reading text (steps) |
| `textMuted` | `#4A5D50` | `#A2B5A8` | Help text, meta |
| `accent` | `#2E7D4F` | `#3A9763` | Primary buttons, selected pills, links |
| `accentDark` | `#1F5A38` | `#8FD3A8` | Strong green text, small labels |
| `accentDeep` | `#1F5A38` | `#236040` | Deep green panels behind white text |
| `accentBorder` | `#9DBFA4` | `#3F6B4E` | Outlines on green elements |
| `onAccent` | `#FFFFFF` | `#FFFFFF` | Text and icons on accent, accentDeep, alarm |
| `warnBg` / `warnText` | `#FDECEA` / `#A8362B` | `#3A1E1B` / `#F29388` | Errors, "Missing" tags |
| `alarm` | `#A8362B` | `#C2453A` | A ringing timer |
| `soonBg` / `soonBorder` / `soonText` | `#FFF4DE` / `#E9B65C` / `#7A4E00` | `#33290F` / `#9C7530` / `#F2C36B` | "Use it up first" |
| `favorite` | `#E0475B` | `#F0657A` | Filled heart |
| `overlay` | `rgba(28,43,34,.4)` | `rgba(0,0,0,.6)` | Dim behind the Clear all and Add item sheets, and the shadow of `BottomSheet` |

### Food icon colours
Each food gets a simple MaterialCommunityIcons icon in its own food colour, on a pale tile of the same colour (colour + `1F` alpha). Defined in `src/lib/foodIcon.ts`: red `#D64545`, orange `#E07B24`, yellow `#C99A0E`, green `#3E9B4F`, brown `#9A6B3F`, blue `#3B82C4`, purple `#8E4FB5`, pink `#D45D79`, grey `#6B7A70`. No emoji.

## Typography

System font (San Francisco on iPhone, Roboto on Android). Weight carries hierarchy more than size.

| Role | Size / weight | Example |
| --- | --- | --- |
| Hero headline | 32–38 / 800 | "What's for dinner? Ask your fridge." |
| Cooking step | 28 / 600, line height 40 | One step in cooking mode |
| Screen heading | 22–26 / 800 | Recipe name |
| Header title | 17 / 800 | "Your fridge" |
| Primary button | 18 / 800 | "Find recipes" |
| Body | 15–16 / 400–600 | Ingredients, steps |
| Label, pill, tag | 14 / 700 | "Produce", "✓ Eggs" |
| Meta, help | 13 / 400–600 | "25 min · Easy" |

Do not go below 13. Respect the phone's text-size setting (don't set `allowFontScaling={false}`).

## Shape and spacing

- Corner radius: cards **24** (`radius.card`), pills **22** (`radius.pill`), buttons are fully round (height ÷ 2).
- Screen padding 20. Gap between cards 12–16. Gap inside a row 8.
- **Touch targets at least 44 × 44** (icon buttons are exactly 44).

## Components

All in `src/components/`. Use these before writing a new one.

| Component | File | Looks like | Use for |
| --- | --- | --- | --- |
| `Pressable` | `Pressable.tsx` | Sinks to 96 % on press | **Every** tappable thing. Never import React Native's `Pressable` directly. |
| `PrimaryButton` | `ui.tsx` | Green, 58 high, white 18/800 text, optional icon, loading spinner | The one main action on a screen |
| `SecondaryButton` | `ui.tsx` | White, 52 high, green text | Second choice ("Choose from photos") |
| `IconButton` | `ui.tsx` | 44 round white, Feather icon, needs a `label` | Header actions (Back, Settings, Favorites) |
| `Header` | `ui.tsx` | Title centred, left and right slots | Top of every screen |
| `Pill` | `ui.tsx` | 40 high chip, green when selected | Filters and single/multi choices |
| `Tag` | `ui.tsx` | Small chip, `good` (✓) or `warn` (red) | "From your fridge" / "Missing" |
| `FavoriteButton` | `FavoriteButton.tsx` | Heart that pops when saved | Save a recipe |
| `AddToListButton` | `AddToListButton.tsx` | Button that flies items to the cart | Add missing items to the shopping list |
| `ShoppingListButton` | `ShoppingListButton.tsx` | Cart icon with a count badge | Header shortcut to the list |
| `BottomSheet` | `BottomSheet.tsx` | Panel that slides up, with a title and a Close button. The screen behind is not dimmed; an outline and soft shadow set it apart | One small task or detail at a time |
| `FridgeNotes` | `FridgeNotes.tsx` | One row with "2 questions" and "3 to use soon" | Above the food list, so the list stays in view |
| `QuickCheckSheet` | `QuickCheck.tsx` | "What is this?" with choices, one item at a time | Unsure scan items |
| `UseItUpSheet` | `UseItUpSheet.tsx` | The food to eat first, why, and "It's fine" | Opened from "3 to use soon" |

### Component catalogue (Storybook)
The workshop suggests a Storybook: a page that shows every component in every state, so you can check them without clicking through the app. Peekachef doesn't have one yet. Until it does, the demo (https://williamdmj.github.io/recipes-app/) shows each component in use, and the table above is the catalogue. If one is added later, use `@storybook/react-native` with a story per component for light, dark, pressed, disabled and loading.

## Motion

- Press: scale to 0.96, instant feel.
- Saved heart: a short pop.
- Add to list: items fly into the cart icon.
- Images fade in over 200 ms.
- Keep motion short (under 400 ms) and never block input.

## Accessibility

- Every icon-only button has an `accessibilityLabel` (the `label` prop).
- Headings use `accessibilityRole="header"`; changing status text uses `accessibilityLiveRegion="polite"`.
- Text and backgrounds meet WCAG AA contrast in light and dark.
- Meaning never relies on colour alone: "Missing" tags also have the word, unsure items also have a question.

## Voice

Short, warm, second person. Say what happened and what to do: "This recipe is no longer available. Go back and search again." British-leaning spelling in user text ("favourite cuisines"), but the code says "favorites".
