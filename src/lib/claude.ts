import Anthropic from '@anthropic-ai/sdk';
import { CATEGORIES, type Guess, type Ingredient, type Photo, type Recipe, type Suggestion } from './types';

const MODEL = 'claude-opus-5-5';

function makeClient(apiKey: string) {
  // The key is the user's own (see apiKey.ts), so calling from the device is acceptable
  // for this first version.
  return new Anthropic({ apiKey, dangerouslyAllowBrowser: true });
}

type Content = Anthropic.Beta.Messages.BetaContentBlockParam[];

/** One request that must answer with JSON matching `schema`. */
async function askForJson<T>(
  apiKey: string,
  content: Content,
  schema: Record<string, unknown>,
  effort: 'low' | 'medium' = 'medium',
): Promise<T> {
  const response = await makeClient(apiKey).beta.messages.create({
    model: MODEL,
    max_tokens: 16000,
    // If a safety check declines the request, the API retries it on a fallback model.
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { effort, format: { type: 'json_schema', schema } },
    messages: [{ role: 'user', content }],
  });
  if (response.stop_reason === 'refusal') throw new Error('The AI could not help with this request.');
  if (response.stop_reason === 'max_tokens') throw new Error('The AI answer was cut off. Please try again.');
  const text = response.content.find((block) => block.type === 'text');
  if (!text || text.type !== 'text') throw new Error('The AI returned no answer.');
  return JSON.parse(text.text) as T;
}

const GUESS_SCHEMA = {
  type: 'object',
  properties: {
    name: { type: 'string' },
    searchTerm: { type: 'string' },
    category: { type: 'string', enum: [...CATEGORIES] },
  },
  required: ['name', 'searchTerm', 'category'],
  additionalProperties: false,
};

const IDENTIFY_SCHEMA = {
  type: 'object',
  properties: {
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          searchTerm: { type: 'string' },
          category: { type: 'string', enum: [...CATEGORIES] },
          useSoon: { type: 'boolean' },
          useSoonNote: { type: 'string' },
          unsure: { type: 'boolean' },
          unsureNote: { type: 'string' },
          alternatives: { type: 'array', items: GUESS_SCHEMA },
        },
        required: [
          'name',
          'searchTerm',
          'category',
          'useSoon',
          'useSoonNote',
          'unsure',
          'unsureNote',
          'alternatives',
        ],
        additionalProperties: false,
      },
    },
  },
  required: ['items'],
  additionalProperties: false,
};

/** Lists the food in one or more photos of a fridge, freezer or cupboard. */
export async function identifyFood(apiKey: string, photos: Photo[]): Promise<Omit<Ingredient, 'id'>[]> {
  const content: Content = [];
  photos.forEach((photo, i) => {
    content.push({ type: 'text', text: `Photo ${i + 1}:` });
    content.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: photo.base64 } });
  });
  content.push({
    type: 'text',
    text: `These photos show the inside of someone's fridge, freezer or cupboard. List the food and cooking ingredients you can see, so they can be matched to recipes.

- Merge duplicates across photos: if the same item shows up in several photos, list it once.
- Leave out non-food items, and things you can't make out at all.
- When you can see a food item but aren't sure exactly what it is (a label is hidden, a white tub could be yogurt or sour cream, a green jar could be pesto or curry paste), still list it: give your best guess as the item, and the person will be asked to confirm it.
- For each item give "name": a short everyday name the person would recognize, in English, e.g. "Cheddar", "Cherry tomatoes", "Greek yogurt".
- And "searchTerm": the generic ingredient name as a recipe ingredient list would write it, in Title Case, e.g. "Cheddar Cheese", "Tomatoes", "Greek Yogurt", "Chicken Breast", "Eggs". Use brand-free, generic names.
- And "category": the one group it belongs in. Fresh fruit, vegetables and herbs are Produce; milk, cheese, yogurt, butter and eggs are "Dairy & eggs"; anything in a freezer is Frozen; jars, condiments, sauces, spreads, oils and tins are "Pantry & sauces".
- And "useSoon": true only if the item looks like it should be eaten in the next day or two: wilting or yellowing leaves, soft, wrinkled, bruised or browning fruit and vegetables, very ripe bananas or avocados, fresh meat or fish out of the freezer, an opened pack or pot, or leftovers in a container. Otherwise false. Be cautious: when you can't tell, use false. Never judge safety; this is only a hint to cook it first.
- And "useSoonNote": when useSoon is true, a few plain words on what you saw, e.g. "Leaves look wilted", "Opened pot". Otherwise an empty string.
- And "unsure": true when you aren't confident what the item is, so the person should be asked. Otherwise false. Only use it when a wrong guess would change what they can cook, not for small differences like the exact cheese brand.
- And "unsureNote": when unsure is true, a few plain words on why, e.g. "Label hidden", "White tub, no label". Otherwise an empty string.
- And "alternatives": when unsure is true, 1 to 3 other things it could be, most likely first, each with "name", "searchTerm" and "category" as above. Otherwise an empty array.
- Order the list with the items most useful for cooking a meal first (proteins, vegetables, dairy), condiments and drinks last.`,
  });
  type Found = Omit<Ingredient, 'id' | 'unsure'> & { unsure: boolean; unsureNote: string; alternatives: Guess[] };
  const result = await askForJson<{ items: Found[] }>(apiKey, content, IDENTIFY_SCHEMA);
  return result.items.map(({ useSoonNote, unsure, unsureNote, alternatives, ...item }) => ({
    ...item,
    useSoon: !!item.useSoon,
    useSoonNote: item.useSoon ? useSoonNote || undefined : undefined,
    unsure: unsure ? { alternatives, note: unsureNote || undefined } : undefined,
  }));
}

/**
 * Works out what an item is from what the person typed when asked about it, e.g. "it's sour cream"
 * or "leftover chilli from Sunday".
 */
export async function understandAnswer(apiKey: string, item: Ingredient, answer: string): Promise<Guess> {
  const text = `A photo scan of someone's fridge found an item and guessed it was "${item.name}" (${item.category}), but wasn't sure. The person was asked what it is, and answered:

"${answer}"

Say what the item is, going by their answer:
- "name": a short everyday name they would recognize, in English, e.g. "Sour cream", "Leftover chilli".
- "searchTerm": the generic ingredient name as a recipe ingredient list would write it, in Title Case, e.g. "Sour Cream", "Chilli".
- "category": the one group it belongs in. Fresh fruit, vegetables and herbs are Produce; milk, cheese, yogurt, butter and eggs are "Dairy & eggs"; anything frozen is Frozen; jars, condiments, sauces, spreads, oils and tins are "Pantry & sauces".`;
  return askForJson<Guess>(apiKey, [{ type: 'text', text }], GUESS_SCHEMA, 'low');
}

const RANK_SCHEMA = {
  type: 'object',
  properties: {
    suggestions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          fromFridge: { type: 'array', items: { type: 'string' } },
          missing: { type: 'array', items: { type: 'string' } },
          minutes: { type: 'integer' },
          difficulty: { type: 'string', enum: ['Easy', 'Medium', 'Hard'] },
          why: { type: 'string' },
        },
        required: ['id', 'fromFridge', 'missing', 'minutes', 'difficulty', 'why'],
        additionalProperties: false,
      },
    },
  },
  required: ['suggestions'],
  additionalProperties: false,
};

type RankResult = { suggestions: (Omit<Suggestion, 'recipe'> & { id: string })[] };

/** Picks the recipes that best fit what's in the fridge, and says what is missing for each. */
export async function rankRecipes(
  apiKey: string,
  fridge: string[],
  assumePantryStaples: boolean,
  candidates: Recipe[],
  useSoon: string[] = [],
  favouriteCuisines: string[] = [],
): Promise<Suggestion[]> {
  const list = candidates
    .map(
      (r) =>
        `id ${r.id}: ${r.name} (${r.category}, ${r.cuisine})\n  ingredients: ${r.ingredients.map((i) => i.name).join(', ')}`,
    )
    .join('\n');
  const staples = assumePantryStaples
    ? 'Assume they also have basic pantry staples: salt, pepper, cooking oil, water, sugar, flour and common dried herbs and spices. Never list those as missing.'
    : 'Assume they have only salt, pepper and water besides what is listed.';
  const soon = useSoon.length
    ? `\nThese need using up in the next day or two, so strongly prefer recipes that use them: ${useSoon.join(', ')}. When a pick uses one, say so in "why".\n`
    : '';
  const favourites = favouriteCuisines.length
    ? `Their favourite cuisines are ${favouriteCuisines.join(', ')}: when two recipes fit about equally well, prefer those.`
    : '';
  const text = `Someone has these ingredients at home: ${fridge.join(', ')}.
${staples}
${soon}
${favourites}

Here are recipes from a recipe collection:
${list}

Pick up to 8 recipes they can make most easily with what they have. Prefer recipes with nothing or very little missing, and prefer ones that use more of their ingredients. Leave out recipes that need several important ingredients they don't have. Order best first.

For each pick give:
- "id": the recipe id from the list above
- "fromFridge": which of their ingredients the recipe uses, named as they appear in their list
- "missing": recipe ingredients they don't have, in plain words (empty if none)
- "minutes": a realistic total cooking time
- "difficulty": Easy, Medium or Hard
- "why": one short, friendly sentence on why it fits (at most 15 words)`;

  const result = await askForJson<RankResult>(apiKey, [{ type: 'text', text }], RANK_SCHEMA);
  const byId = new Map(candidates.map((r) => [r.id, r]));
  return result.suggestions.flatMap(({ id, ...rest }) => {
    const recipe = byId.get(id);
    return recipe ? [{ recipe, ...rest }] : [];
  });
}
