# Peekachef: product requirements

> **Why this document is useful.** It is the single answer to "what are we building, for whom, and why?". It is built in the same order as Garrett's *Elements of User Experience* (strategy, scope, structure, skeleton), so each decision rests on the one below it: no feature without a user need, no screen without a feature. When a new idea comes up, check it against section 1 first. If it doesn't serve a user need or objective there, it waits.

Evidence for the claims in this document is in [evidence.md](evidence.md) (insights are referred to as **E1** to **E8**). The look of each screen is in [design.md](design.md), and how it is built is in [architecture.md](architecture.md).

---

## 1 Strategy

*The abstract plane: the people problem and the goal.*

### Problem
Every evening, people stand in front of a full-ish fridge and can't think what to cook (E1). They end up ordering food or buying more, and food at the back of the fridge goes off (E2).

### Who it is for
**"The busy home cook"**: cooks most evenings, shops once or twice a week, owns a smartphone, doesn't want to plan meals ahead. Has some food rules (a diet, an allergy, a few dislikes) that must be respected (E7).

### User needs
1. Decide what to cook **quickly**, from what is already at home.
2. Use up food **before it goes off**.
3. **Trust** the suggestions: they fit my diet and I can see what the meal looks like.
4. Know what I'm **missing** before I start, and remember to buy it.
5. Follow a recipe **while cooking**, hands busy.

### Product objectives
1. From opening the app to seeing recipes in **under a minute** (one scan of a few photos).
2. **At least 3 of the top 5** suggestions can be cooked with what is in the fridge, missing at most two items.
3. **Never** show a recipe that breaks a saved allergy or diet.
4. Personal use first; keep the path to an App Store release open (see "Before a public release" in the main README).

### How we'll know it works
| Measure | Target |
| --- | --- |
| Time from first photo to recipe list | < 60 s |
| Share of real fridge items the scan finds (scan test) | ≥ 80 % |
| Recipes opened per scan | ≥ 1 |
| Recipes that break a saved allergy | 0 |

---

## 2 Scope

*What's in and what's out: features (functional specifications) and content requirements.*

### Features in the app today
| # | Feature | Meets need |
| --- | --- | --- |
| F1 | **Scan the fridge**: take or pick several photos; the AI lists the food, grouped by type | 1 |
| F2 | **Edit the list**: filter by type, search, remove, add, mark "use soon" | 1, 3 |
| F3 | **Quick check**: the AI asks "Is this X or Y?" about items it isn't sure of | 3 |
| F4 | **Use it up first**: items that look past their best are flagged, and recipes using them go first | 2 |
| F5 | **Recipes for you**: real recipes ranked by fit, with "From your fridge" and "Missing" tags | 1, 3, 4 |
| F6 | **Your tastes**: diets, allergies, dislikes, favourite cuisines; asked on first launch | 3 |
| F7 | **Recipe page**: big photo, ingredients, steps, video and source links | 3, 5 |
| F8 | **Cooking mode**: ingredient checklist, one step at a time, tap-to-start timers, screen stays on | 5 |
| F9 | **Shopping list**: add missing items from a recipe, tick off, share | 4 |
| F10 | **Favorites**: save recipes to come back to | 1 |
| F11 | **Dark mode**: automatic, light or dark | — (comfort) |
| F12 | **Demo mode**: sample photos and recipes, no API key or internet | — (showing the app) |

### Content requirements
- **Recipes** with a name, a real photo, cuisine, category, ingredient list with amounts, and steps. Source: TheMealDB.
- **Food categories**: Produce, Dairy & eggs, Meat & fish, Bread & grains, Frozen, Pantry & sauces, Drinks, Other.
- **Food icons**: one simple icon per food type, in its own food colour (see design.md).
- **Short AI text**: why a recipe fits ("uses your spinach before it wilts"), and why an item should be used soon.
- **Diets, allergies, cuisines**: fixed lists, see `src/lib/tastes.ts`.

### Out of scope for now
- Accounts, sign-in and syncing between phones.
- Calorie and nutrition tracking (the recipe page only shows a rough calories and protein estimate per serving).
- Ordering groceries or delivery.
- Meal plans for the week.
- Remembering what is in the fridge between scans (each scan starts fresh).

---

## 3 Structure

*How the parts fit: interaction design (what happens when you act) and information architecture (how content is organised).*

### Information architecture

```
Peekachef
├── Your fridge (home)
│   ├── Photos (several per scan)
│   ├── "2 questions" button    ──► Quick check panel (unsure items, one at a time)
│   ├── "3 to use soon" button  ──► Use it up first panel
│   └── Ingredient list (grouped by type, search)
├── Recipes for you
│   └── Recipe
│       ├── From your fridge / Missing  ──► Shopping list
│       └── Cooking mode
│           ├── Ingredient checklist
│           ├── Steps + timers
│           └── Done
├── Favorites ──► Recipe
├── Shopping list
└── Settings
    ├── Claude API key
    ├── Appearance
    └── Your tastes
```

### Main user flow

```mermaid
flowchart TD
    Start([Open app]) --> FirstTime{First launch?}
    FirstTime -- yes --> Tastes[S1 Your tastes] --> Home
    FirstTime -- no --> Home[H1 Welcome]
    Home -->|Take photo / Choose photos| Scanning[H2 Scanning]
    Scanning --> KeyOK{API key saved?}
    KeyOK -- no --> Settings[P1 Settings: paste key] --> Scanning
    KeyOK -- yes --> Fridge[H3 Your fridge list]
    Fridge -->|Add another photo| Scanning
    Fridge --> Unsure{Unsure items?}
    Unsure -- yes --> Check[H3.1 Quick check] --> Fridge
    Unsure -- no --> Find[Find recipes]
    Find --> Recipes[R1 Recipes for you]
    Recipes --> Recipe[R2 Recipe]
    Recipe -->|Add missing| List[L1 Shopping list]
    Recipe -->|Heart| Favs[F1 Favorites]
    Recipe -->|Start cooking| Cook[C1 Ingredient checklist]
    Cook --> Steps[C2 Steps and timers] --> Done[C3 Done] --> Recipe
```

### Interaction rules
- **One main action per screen**, as a big green button at the bottom (thumb reach): Take photo, Find recipes, Start cooking, Next step.
- **Every tap responds**: buttons sink slightly when pressed (`src/components/Pressable.tsx`).
- **Nothing is lost silently**: errors say what went wrong and offer "Try again" or "Open Settings".
- **Long waits show progress**: scanning says "This usually takes about 10 seconds. You can add more photos while you wait."
- **Back always works**: if there's no history (for example a reloaded web page), Back goes home (`src/lib/nav.ts`).
- **Saved on the phone**: tastes, favorites, shopping list, appearance and the API key survive closing the app; the fridge list does not.

---

## 4 Skeleton

*Where things sit on each screen: interface design, navigation design and information design.*

### Screen inventory
| ID | Screen | File | Main action |
| --- | --- | --- | --- |
| S1 | Your tastes (first launch, and from Settings) | `src/app/tastes.tsx` | Start cooking / Save |
| H1 | Welcome | `src/app/index.tsx` | Take photo |
| H2 | Scanning | `src/app/index.tsx` | (wait, or add photos) |
| H3 | Your fridge list | `src/app/index.tsx` | Find recipes |
| H3.1 | Quick check panel | `src/components/QuickCheck.tsx` | Pick an answer |
| H3.2 | Add an item sheet | `src/app/index.tsx` | Add |
| H3.3 | Use it up first panel | `src/components/UseItUpSheet.tsx` | It's fine |
| R1 | Recipes for you | `src/app/recipes.tsx` | Open a recipe |
| R2 | Recipe | `src/app/recipe/[id].tsx` | Start cooking |
| C1 | Cooking: ingredient checklist | `src/app/cook/[id].tsx` | Start cooking |
| C2 | Cooking: one step | `src/app/cook/[id].tsx` | Next step |
| C3 | Cooking: done | `src/app/cook/[id].tsx` | Finish |
| F1 | Favorites | `src/app/favorites.tsx` | Open a recipe |
| L1 | Shopping list | `src/app/shopping-list.tsx` | Tick off / Share |
| P1 | Settings | `src/app/settings.tsx` | Save key |

### Navigation
A single stack (no tab bar), because the app is one straight path: photo, list, recipes, recipe, cook. Side destinations (Favorites, Shopping list, Settings) are icon buttons in the header. Every pushed screen has a Back button top left.

### Wireframes (low fidelity)

```
 H1 Welcome               H3 Your fridge            R1 Recipes for you        R2 Recipe
┌──────────────────┐     ┌──────────────────┐     ┌──────────────────┐     ┌──────────────────┐
│ ♥          ⚙     │     │ ↺  Your fridge  ⚙│     │ ‹ Recipes for you♥│     │ ‹            ♥   │
│                  │     │ [ph][ph][ph][ + ]│     │┌────────────────┐│     │██████████████████│
│   [ logo ]       │     │(? 2 questions)   │     ││██ dish photo ██││     │██ big dish photo █│
│   Peekachef      │     │(◷ 3 to use soon) │     ││ Name  25m Easy ││     │██████████████████│
│                  │     │🔍 search         │     ││ ✓egg ✓milk ✗x  ││     │ Name             │
│ What's for       │     │PRODUCE           │     │└────────────────┘│     │ 25 min · Easy    │
│ dinner? Ask your │     │(Carrot)(Lemon)   │     │┌────────────────┐│     │[ Start cooking  ]│
│ fridge.          │     │DAIRY & EGGS      │     ││██ dish photo ██││     │ From your fridge │
│                  │     │(? Feta)(Milk)    │     ││ …              ││     │ ✓egg ✗cream [+🛒]│
│                  │     │(Butter)          │     │└────────────────┘│     │ Ingredients      │
│[  Take photo    ]│     │                  │     │ 2 hidden by your │     │ Steps 1 2 3 …    │
│[Choose from phot]│     │[  Find recipes  ]│     │ tastes ›         │     │                  │
└──────────────────┘     └──────────────────┘     └──────────────────┘     └──────────────────┘

 C2 Cooking step          L1 Shopping list          S1 Your tastes            P1 Settings
┌──────────────────┐     ┌──────────────────┐     ┌──────────────────┐     ┌──────────────────┐
│ ✕  Step 2 of 6  ≡│     │ ‹ Shopping list ⇪│     │ Tell us what you │     │ ‹   Settings     │
│                  │     │ [ add an item  ] │     │ like             │     │ Claude API key   │
│ Simmer the sauce │     │ PRODUCE          │     │ Diet (Vegan)(…)  │     │ [ sk-…         ] │
│ for 10 minutes,  │     │ ☐ Cream  200ml   │     │ Allergies (…)    │     │[    Save key    ]│
│ stirring now and │     │ ☑ Basil          │     │ Dislikes (…)     │     │ Appearance       │
│ then.            │     │ DAIRY & EGGS     │     │ Cuisines (…)     │     │ (Auto)(Light)(Dk)│
│  ┌────────────┐  │     │ ☐ Eggs  x6       │     │                  │     │ Your tastes    › │
│  │   10:00    │  │     │                  │     │                  │     │                  │
│  │ tap to start│ │     │[Clear 1 ticked ] │     │[ Start cooking  ]│     │                  │
│[    Next step   ]│     │                  │     │                  │     │                  │
└──────────────────┘     └──────────────────┘     └──────────────────┘     └──────────────────┘
```

The finished visual design for every screen is in the demo: https://williamdmj.github.io/recipes-app/

---

## 5 User stories and requirements

*Each story says who wants what and why. Functional requirements say what the system must do. Non-functional requirements say how well (speed, privacy, accessibility). Screens point to section 4.*

| # | User story | Functional requirements | Non-functional requirements | Screens |
| --- | --- | --- | --- | --- |
| 1 | As a home cook, I want to photograph my fridge so I don't have to type what's in it. | The system must let users take a photo with the camera or pick one or more from the library. | Photos are shrunk before sending, so a scan is quick on mobile data. | H1 |
| | | The system must list the food it finds, each with a name and a type. | Results in about 10 s for 3 photos. | H2, H3 |
| 2 | As a home cook, I want to add several photos to one scan so the shelves, door and freezer all count. | The system must let users add more photos to the current scan, also while one is still being read, and merge the results into one list without duplicates. | | H3 |
| 3 | As a home cook, I want to fix the list so recipes match what I really have. | The system must let users remove an item, add an item by typing, and filter the list by type or by search. | A typed item gets its type guessed without an AI call. | H3, H3.2 |
| 4 | As a home cook, I want the app to ask when it isn't sure what something is, so the list is right. | The system must mark unsure items and ask "Is this X or Y?" with the AI's alternatives, a free-text answer, and "Not food". | | H3.1 |
| 5 | As someone who hates waste, I want food that is going off to be used first. | The system must flag items that look past their best (with a short reason), let users mark items themselves, and put recipes that use them first. | | H3, R1 |
| 6 | As a home cook, I want recipes I can make with what I have. | The system must find real recipes matching the list and rank them by how well they fit, showing time, difficulty, what comes from the fridge and what is missing. | Shows at most 2 missing items on most of the top 5 (objective 2). | R1 |
| 7 | As someone with an allergy, I never want to see a recipe that includes it. | The system must ask for diets, allergies, dislikes and favourite cuisines on first launch, let users change them in Settings, and hide recipes that clash. | Zero clashing recipes shown. The number hidden is shown, with a link to change tastes. | S1, R1, P1 |
| 8 | As a home cook, I want to see what the meal looks like before I choose it. | The system must show a large real photo of each dish on the list and the recipe page. | Photos load progressively and are cached. | R1, R2 |
| 9 | As a home cook, I want to follow the recipe with messy hands. | The system must offer a cooking mode: ingredient checklist, one step per screen, a tappable timer for each time in a step, and an alarm when it ends. | The screen stays on in cooking mode. Text is at least 22 pt. | C1, C2, C3 |
| 10 | As a home cook, I want to remember what to buy. | The system must add a recipe's missing items to a shopping list in one tap, group it by type, let users tick off, clear and share it. | The list survives closing the app. | R2, L1 |
| 11 | As a home cook, I want to save recipes I liked. | The system must let users save and unsave a recipe with a heart and list saved recipes. | Favorites survive closing the app. | R1, R2, F1 |
| 12 | As a phone user, I want the app to match my light or dark setting. | The system must offer Automatic, Light and Dark appearance. | Text meets WCAG AA contrast in both. | P1, all |
| 13 | As the owner, I want to use my own Claude API key. | The system must let users paste, save and replace a key, and send them to Settings when a scan needs one. | The key is kept in the phone's secure storage and only sent to Anthropic. | P1 |
| 14 | As someone showing the app, I want a demo that works without a key or internet. | The system must run with sample photos, ingredients and recipes when built in demo mode. | Runs in a browser (GitHub Pages). | all |
| 15 | As a home cook, I want to see roughly how filling and nutritious a dish is before I cook it. | The system must show estimated calories and grams of protein per serving, together in one box on the recipe page. | They are rough AI estimates, so screen readers hear "about". | R2 |

### Open questions
- Can fridge photos leave the phone in a public release, and what must the privacy notice say? (evidence.md)
- Free or paid? Each scan costs a few cents in AI calls.
- Should the fridge list be remembered between scans?
