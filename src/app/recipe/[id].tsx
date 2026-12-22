import { goBack } from '../../lib/nav';
import Feather from '@expo/vector-icons/Feather';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Linking, Platform, ScrollView, StyleSheet, Text, View, type HostInstance, type ScrollViewInstance } from 'react-native';
import { Pressable } from '../../components/Pressable';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AddToListButton } from '../../components/AddToListButton';
import { SelectRecipeCard, UsedFromFridgeCard, WhatsLeftList } from '../../components/CookThisRecipe';
import { NoteCard, RecipeStats, ServingsStepper, StepTime } from '../../components/RecipeDetails';
import { FavoriteButton } from '../../components/FavoriteButton';
import { ShoppingListButton } from '../../components/ShoppingListButton';
import { IconButton, Tag, useUiStyles } from '../../components/ui';
import { itemKey, notYetOnList } from '../../lib/shoppingList';
import { useShoppingList } from '../../lib/shoppingListStore';
import { useCooked } from '../../lib/cookedStore';
import { useFavorites } from '../../lib/favorites';
import { useStore } from '../../lib/store';
import { scaleMeasure, stepMinutes } from '../../lib/recipeDetail';
import { makeStyles, useTheme } from '../../theme';

export default function RecipeScreen() {
  const { colors } = useTheme();
  const styles = useStyles();
  const ui = useUiStyles();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const store = useStore();
  const { suggestions, cooking } = store;
  const shoppingList = useShoppingList();
  const { favorites, isFavorite, toggleFavorite } = useFavorites();
  const { cooked, addCooked, undoCooked } = useCooked();
  const cookingThis = cooking?.suggestion.recipe.id === id ? cooking : null;
  // A favorite or a recipe cooked before opens even after a new scan, so look there too.
  const fromScan = suggestions.find((x) => x.recipe.id === id) ?? cookingThis?.suggestion;
  const pastCook = cooked.find((x) => x.recipe.id === id);
  const found = fromScan ?? favorites.find((x) => x.recipe.id === id) ?? pastCook;
  // Keep showing the recipe if it is unsaved while open from Favorites.
  const [kept, setKept] = useState(found);
  if (found && found !== kept) setKept(found);
  const s = found ?? kept;
  // Servings picked with the stepper; until then, what the recipe is written for.
  const [servingsPicked, setServings] = useState<number>();
  const [finding, setFinding] = useState(false);
  const [findError, setFindError] = useState<string | null>(null);
  const scroll = useRef<ScrollViewInstance>(null);
  const cookY = useRef(0);
  const cookCard = useRef<HostInstance>(null);
  const sheetY = useRef(0);

  if (!s) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top + 12, paddingHorizontal: 20, gap: 16 }]}>
        <IconButton icon="chevron-left" label="Back" onPress={() => goBack()} />
        <Text style={styles.body}>This recipe is no longer available. Go back and search again.</Text>
      </View>
    );
  }

  const { recipe } = s;
  const saved = isFavorite(recipe.id);
  const missing = new Set(s.missing.map(itemKey));
  // The AI can answer 0 servings: treat that like a missing number, or amounts would show Infinity.
  const baseServings = s.servings && s.servings > 0 ? s.servings : 2;
  const servings = servingsPicked ?? baseServings;
  const factor = servings / baseServings;
  const haveCount = recipe.ingredients.filter((i) => !missing.has(itemKey(i.name))).length;

  function select() {
    if (!s) return;
    const at = Date.now();
    store.selectRecipe(s, at);
    addCooked(s, at);
    // Bring what came out of the fridge, and the steps under it, up to the top of the screen.
    setTimeout(() => {
      // In a browser the page itself scrolls, not the ScrollView, so scroll the card into view.
      const card = cookCard.current as unknown as { scrollIntoView?: (o: object) => void } | null;
      if (Platform.OS === 'web' && card?.scrollIntoView) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
      else scroll.current?.scrollTo({ y: Math.max(0, sheetY.current + cookY.current - 16), animated: true });
    }, 60);
  }

  function unselect() {
    if (!cookingThis) return;
    undoCooked(cookingThis.suggestion.recipe.id, cookingThis.at);
    store.unselectRecipe();
  }

  async function findMore() {
    setFinding(true);
    setFindError(null);
    try {
      await store.findRecipes();
      router.dismissTo('/recipes');
    } catch (e) {
      // The list above still shows what's left.
      setFindError(e instanceof Error ? e.message : 'Couldn’t find more recipes. Try again.');
    } finally {
      setFinding(false);
    }
  }

  return (
    <View style={styles.screen}>
      <ScrollView ref={scroll} contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
        <View>
          <Image
            source={{ uri: recipe.imageUrl }}
            style={styles.hero}
            contentFit="cover"
            transition={200}
            accessibilityLabel={`Photo of ${recipe.name}`}
          />
          <View style={[styles.heroButtons, { top: insets.top + 8 }]}>
            <IconButton icon="chevron-left" label="Back to recipes" onPress={() => goBack()} />
            <View style={{ flex: 1 }} />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <FavoriteButton saved={saved} name={recipe.name} onPress={() => toggleFavorite(s)} />
              <ShoppingListButton />
            </View>
          </View>
        </View>

        <View
          style={styles.sheet}
          onLayout={(e) => {
            sheetY.current = e.nativeEvent.layout.y;
          }}
        >
          <View style={{ gap: 6 }}>
            <Text style={styles.title} accessibilityRole="header">
              {recipe.name}
            </Text>
            <Text style={styles.meta}>
              {s.minutes} min · {s.difficulty}
              {recipe.category ? ` · ${recipe.category}` : ''}
              {recipe.cuisine && recipe.cuisine !== 'Unknown' ? ` · ${recipe.cuisine}` : ''}
            </Text>
            <View style={{ height: 8 }} />
            <RecipeStats s={s} servings={servings} />
            {s.why ? (
              <>
                <View style={{ height: 6 }} />
                <NoteCard icon="thumbs-up" title="Why it fits" text={s.why} />
              </>
            ) : null}
          </View>

          <View style={{ gap: 8 }}>
            <Text style={styles.section}>
              {cookingThis ? 'Used from your fridge' : fromScan ? 'From your fridge' : 'From your fridge last time'}
            </Text>
            <View style={styles.tags}>
              {s.fromFridge.map((name) => (
                <Tag key={name} label={name} icon="check" />
              ))}
              {s.missing.map((name) => (
                <Tag key={name} label={`Missing: ${name}`} tone="warn" />
              ))}
            </View>
            {s.missing.length > 0 ? (
              <AddToListButton
                toAdd={notYetOnList(shoppingList.items, s)}
                onAdd={() => shoppingList.addRecipe(s)}
                onOpenList={() => router.push('/shopping-list')}
              />
            ) : null}
          </View>

          <View style={{ gap: 8 }}>
            <View style={styles.sectionRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.section}>Ingredients</Text>
                <Text style={styles.meta}>
                  You have {haveCount} of {recipe.ingredients.length}
                </Text>
              </View>
              <ServingsStepper value={servings} max={Math.max(12, baseServings)} onChange={setServings} />
            </View>
            <View style={[ui.card, { paddingHorizontal: 16 }]}>
              {recipe.ingredients.map((ing, i) => {
                const need = missing.has(itemKey(ing.name));
                return (
                  <View
                    key={`${ing.name}-${i}`}
                    style={[styles.ingRow, i > 0 && styles.divider]}
                    accessible
                    accessibilityLabel={`${ing.name}, ${scaleMeasure(ing.measure, factor)}${need ? ', you need to buy this' : ''}`}
                  >
                    <Feather
                      name={need ? 'shopping-cart' : 'check-circle'}
                      size={16}
                      color={need ? colors.warnText : colors.accent}
                    />
                    <Text style={[styles.body, { flex: 1 }]}>{ing.name}</Text>
                    <Text style={[styles.measure, need && { color: colors.warnText }]}>
                      {scaleMeasure(ing.measure, factor)}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>

          <View
            ref={cookCard}
            style={{ scrollMarginTop: 16 } as object}
            onLayout={(e) => {
              cookY.current = e.nativeEvent.layout.y;
            }}
          >
            {cookingThis ? (
              <UsedFromFridgeCard removed={cookingThis.removed} onPutBack={store.putBackUsed} onUndo={unselect} />
            ) : (
              <View style={{ gap: 8 }}>
                {pastCook ? (
                  <Text style={styles.meta}>
                    You’ve cooked this {pastCook.times.length === 1 ? 'once' : `${pastCook.times.length} times`} before.
                  </Text>
                ) : null}
                <SelectRecipeCard steps={recipe.steps.length} onSelect={select} />
              </View>
            )}
          </View>

          {cookingThis ? (
            <View style={{ gap: 12 }}>
              <Text style={styles.section}>
                Steps <Text style={styles.meta}>· {recipe.steps.length}</Text>
              </Text>
              {recipe.steps.map((step, i) => {
                const minutes = stepMinutes(step);
                return (
                  <View key={i} style={styles.step}>
                    <View style={styles.stepNumber}>
                      <Text style={styles.stepNumberText}>{i + 1}</Text>
                    </View>
                    <View style={{ flex: 1, gap: 6 }}>
                      <Text style={styles.body}>{step}</Text>
                      {minutes ? <StepTime minutes={minutes} /> : null}
                    </View>
                  </View>
                );
              })}
              {factor !== 1 ? (
                <Text style={styles.meta}>
                  Amounts above are for {servings}; the steps are written for {baseServings}, so cooking times may
                  change a little.
                </Text>
              ) : null}
            </View>
          ) : null}

          {cookingThis && s.tip ? <NoteCard icon="star" title="Cook’s tip" text={s.tip} /> : null}

          {cookingThis ? (
            <WhatsLeftList
              suggestions={suggestions}
              onOpen={(x) =>
                router.push({
                  pathname: '/recipe/[id]',
                  params: { id: x.recipe.id },
                })
              }
              onFindMore={store.ingredients.length > 0 && !finding ? findMore : undefined}
              onOpenCooked={() => router.push('/cooked')}
            />
          ) : null}
          {cookingThis && findError ? <Text style={styles.error}>{findError}</Text> : null}

          {recipe.youtubeUrl || recipe.sourceUrl ? (
            <View style={{ gap: 4 }}>
              {recipe.youtubeUrl ? (
                <LinkRow icon="play-circle" label="Watch a video of this recipe" url={recipe.youtubeUrl} />
              ) : null}
              {recipe.sourceUrl ? (
                <LinkRow icon="external-link" label="Open the original recipe" url={recipe.sourceUrl} />
              ) : null}
            </View>
          ) : null}

          <Text style={styles.credit}>Recipe and photo from TheMealDB.</Text>
        </View>
      </ScrollView>
    </View>
  );
}

function LinkRow({ icon, label, url }: { icon: 'play-circle' | 'external-link'; label: string; url: string }) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <Pressable accessibilityRole="link" onPress={() => Linking.openURL(url)} style={styles.linkRow}>
      <Feather name={icon} size={18} color={colors.accent} />
      <Text style={styles.link}>{label}</Text>
    </Pressable>
  );
}

const useStyles = makeStyles((colors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    hero: { width: '100%', height: 320, backgroundColor: colors.surfaceMuted },
    heroButtons: {
      position: 'absolute',
      left: 20,
      right: 20,
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    sheet: {
      marginTop: -26,
      backgroundColor: colors.background,
      borderTopLeftRadius: 26,
      borderTopRightRadius: 26,
      paddingHorizontal: 20,
      paddingTop: 22,
      gap: 20,
    },
    title: { fontSize: 24, fontWeight: '800', color: colors.text },
    meta: { fontSize: 14, color: colors.textMuted },
    error: { fontSize: 14, color: colors.warnText },
    section: { fontSize: 15, fontWeight: '800', color: colors.text },
    tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    body: { fontSize: 15, lineHeight: 22, color: colors.body },
    sectionRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    ingRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingVertical: 12,
    },
    measure: {
      fontSize: 14,
      color: colors.textMuted,
      maxWidth: '45%',
      textAlign: 'right',
    },
    divider: { borderTopWidth: 1, borderTopColor: colors.surfaceMuted },
    step: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
    stepNumber: {
      width: 26,
      height: 26,
      borderRadius: 13,
      backgroundColor: colors.accent,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 1,
    },
    stepNumberText: { color: colors.onAccent, fontSize: 13, fontWeight: '800' },
    linkRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      minHeight: 44,
    },
    link: { color: colors.accent, fontSize: 15, fontWeight: '800' },
    credit: { fontSize: 12, color: colors.textMuted },
  }),
);
