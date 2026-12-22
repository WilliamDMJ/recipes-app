# Evidence: key insights from user research

> **Why this document is useful.** It separates what we *know* from what we *assume*. Features built on a real, observed problem get used; features built on a hunch often don't. Writing the evidence down also shows where the research is thin, so we know which assumptions to test next instead of finding out after building.

Peekachef is a personal app, so the research so far is small: the owner's own needs, a scan test on real fridge photos, and published studies on cooking and food waste. Each insight below says where it comes from and how strong it is.

**Strength:** 🟢 strong (measured or published data) · 🟡 medium (repeated first-hand observation) · 🔴 weak (one person's view or an assumption to test)

## Who we looked at

| Source | What it is | Size |
| --- | --- | --- |
| Owner interviews | William's own requests and reactions while designing the app (December 2026) | 1 person, many sessions |
| Scan test | `npm run scan-test`: nine real fridge photos with hand-written lists of what is in them, compared against what the AI finds | 9 fridges |
| Desk research | Published reports on household food waste and on deciding what to cook | see sources |

## Key insights

### 1. "What's for dinner?" is a daily, tiring decision 🟢
Surveys keep finding that people find choosing meals stressful and slow. A UK study reported people spend about 37 hours a year deciding what to eat, and a US survey found nearly two thirds of adults are stressed by meal planning.
**So:** the app's main job is to make that decision fast. The home screen leads with one action, "Take photo", and the first recipes appear after one scan.

### 2. A lot of food is thrown away at home 🟢
UNEP's *Food Waste Index Report 2024* estimates households waste about 79 kg of food per person per year, around 60% of all food waste. Much of it is food that was bought and forgotten.
**So:** recipes that use food *before it goes off* are worth more than recipes that need a shopping trip. This led to "Use it up first" (the AI flags items that look past their best and those recipes go to the top).

### 3. One photo can't see the whole fridge 🟡
In the scan test and in William's own use, shelves, the door, the freezer and the cupboard all hold food. A single photo misses most of it.
**So:** a scan takes several photos and merges them into one list (William's request).

### 4. People trust a recipe more when they can see it 🔴
William asked for big, detailed dish photos "so users know what the meal looks like", and chose a recipe database with real photos over AI-made pictures.
**So:** the recipe list and recipe screen lead with a large real photo (from TheMealDB). *To test:* do other people pick recipes faster with photos than with a text list?

### 5. The AI is sometimes unsure, and a wrong ingredient ruins the suggestions 🟡
In the scan test, items like yogurt versus sour cream, or a jar seen from behind, are easy to get wrong. A wrong item leads to recipes you can't actually make.
**So:** "Quick check" asks "What is this?" for unsure items, one at a time, and the list can be edited (remove, add, rename) before searching for recipes.

### 6. Missing one or two ingredients is fine, if you know about it 🔴
A recipe that needs one extra item is often still the right choice, as long as the app says so up front.
**So:** every suggestion shows "From your fridge" and "Missing" tags, and missing items can go straight onto the shopping list.

### 7. Diet, allergies and dislikes must never be ignored 🟢
An allergy is a safety issue, not a preference. Suggesting a recipe with peanuts to someone with a peanut allergy would break trust instantly.
**So:** "Your tastes" is asked on first launch, and recipes that clash are hidden (with a note saying how many were hidden and why).

### 8. Cooking happens with messy hands 🔴
While cooking, people can't keep scrolling a long page or unlocking the phone.
**So:** cooking mode shows one step at a time with big text, keeps the screen awake, and turns times in the steps ("simmer for 10 minutes") into one-tap timers.

## Assumptions still to test

| Assumption | How to test it | Status |
| --- | --- | --- |
| The AI finds most of the food in a real fridge photo | Run the scan test on William's nine fridges and compare models | Kit built (PR #77), first real run pending |
| People other than William want this | Show the demo to 5 friends, watch them use it without help, note where they get stuck | 1 friend so far: right after a scan the Quick check and Use it up first cards were all he saw, and he didn't know what the screen was. Both are now small buttons |
| People are happy for fridge photos to leave the phone | Ask the same 5 people; check what the privacy notice must say | Open question |
| Free versus paid | Ask what people would pay, compare with each scan's AI cost (a few cents) | Open question |

## Sources

- UNEP, *Food Waste Index Report 2024: key messages*: https://wedocs.unep.org/bitstream/handle/20.500.11822/45275/Food-Waste-Index-2024-key-messages.pdf
- UN News, "World squanders over 1 billion meals a day" (March 2024): https://news.un.org/en/story/2024/03/1148036
- "Indecisive Brits spend 37 hours a year trying to choose what meals to eat" (Yahoo News UK): https://uk.news.yahoo.com/indecisive-brits-spend-37-hours-125045946.html
- "Survey: Nearly two-thirds of Americans stressed by meal planning" (CBS Minnesota): https://www.cbsnews.com/minnesota/news/dinner-stress-meal-planning

The two survey figures come from press reports of commercial surveys, so treat them as indicative rather than exact.
