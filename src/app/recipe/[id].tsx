import Feather from '@expo/vector-icons/Feather';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Pressable } from '../../components/Pressable';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FavoriteButton } from '../../components/FavoriteButton';
import { ShoppingListButton } from '../../components/ShoppingListButton';
import { IconButton, PrimaryButton, SecondaryButton, Tag, useUiStyles } from '../../components/ui';
import { notYetOnList } from '../../lib/shoppingList';
import { useShoppingList } from '../../lib/shoppingListStore';
import { useFavorites } from '../../lib/favorites';
import { useStore } from '../../lib/store';
import { makeStyles, useTheme } from '../../theme';

export default function RecipeScreen() {
  const { colors } = useTheme();
  const styles = useStyles();
  const ui = useUiStyles();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { suggestions } = useStore();
  const shoppingList = useShoppingList();
  const { favorites, isFavorite, toggleFavorite } = useFavorites();
  // A favorite opens even after a new scan, so look there too.
  const fromScan = suggestions.find((x) => x.recipe.id === id);
  const found = fromScan ?? favorites.find((x) => x.recipe.id === id);
  // Keep showing the recipe if it is unsaved while open from Favorites.
  const [kept, setKept] = useState(found);
  if (found && found !== kept) setKept(found);
  const s = found ?? kept;

  if (!s) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top + 12, paddingHorizontal: 20, gap: 16 }]}>
        <IconButton icon="chevron-left" label="Back" onPress={() => router.back()} />
        <Text style={styles.body}>This recipe is no longer available. Go back and search again.</Text>
      </View>
    );
  }

  const { recipe } = s;
  const saved = isFavorite(recipe.id);
  const missing = new Set(s.missing.map((m) => m.toLowerCase()));

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
        <View>
          <Image
            source={{ uri: recipe.imageUrl }}
            style={styles.hero}
            contentFit="cover"
            transition={200}
            accessibilityLabel={`Photo of ${recipe.name}`}
          />
          <View style={[styles.heroButtons, { top: insets.top + 8 }]}>
            <IconButton icon="chevron-left" label="Back to recipes" onPress={() => router.back()} />
            <View style={{ flex: 1 }} />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <FavoriteButton saved={saved} name={recipe.name} onPress={() => toggleFavorite(s)} />
              <ShoppingListButton />
            </View>
          </View>
        </View>

        <View style={styles.sheet}>
          <View style={{ gap: 6 }}>
            <Text style={styles.title} accessibilityRole="header">
              {recipe.name}
            </Text>
            <Text style={styles.meta}>
              {s.minutes} min · {s.difficulty}
              {recipe.category ? ` · ${recipe.category}` : ''}
              {recipe.cuisine && recipe.cuisine !== 'Unknown' ? ` · ${recipe.cuisine}` : ''}
            </Text>
          </View>

          <PrimaryButton
            title="Start cooking"
            icon="play"
            onPress={() => router.push({ pathname: '/cook/[id]', params: { id: recipe.id } })}
          />

          <View style={{ gap: 8 }}>
            <Text style={styles.section}>{fromScan ? 'From your fridge' : 'From your fridge when you saved it'}</Text>
            <View style={styles.tags}>
              {s.fromFridge.map((name) => (
                <Tag key={name} label={name} icon="check" />
              ))}
              {s.missing.map((name) => (
                <Tag key={name} label={`Missing: ${name}`} tone="warn" />
              ))}
            </View>
            {s.missing.length > 0 ? (
              <AddMissingButton
                toAdd={notYetOnList(shoppingList.items, s).length}
                onAdd={() => shoppingList.addRecipe(s)}
              />
            ) : null}
          </View>

          <View style={{ gap: 8 }}>
            <Text style={styles.section}>Ingredients</Text>
            <View style={[ui.card, { paddingHorizontal: 16 }]}>
              {recipe.ingredients.map((ing, i) => (
                <View key={`${ing.name}-${i}`} style={[styles.ingRow, i > 0 && styles.divider]}>
                  <Text style={[styles.body, { flex: 1 }]}>{ing.name}</Text>
                  <Text style={[styles.meta, missing.has(ing.name.toLowerCase()) && { color: colors.warnText }]}>
                    {ing.measure}
                  </Text>
                </View>
              ))}
            </View>
          </View>

          <View style={{ gap: 12 }}>
            <Text style={styles.section}>Steps</Text>
            {recipe.steps.map((step, i) => (
              <View key={i} style={styles.step}>
                <View style={styles.stepNumber}>
                  <Text style={styles.stepNumberText}>{i + 1}</Text>
                </View>
                <Text style={[styles.body, { flex: 1 }]}>{step}</Text>
              </View>
            ))}
          </View>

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

/** One tap puts every missing ingredient on the shopping list. */
function AddMissingButton({ toAdd, onAdd }: { toAdd: number; onAdd: () => void }) {
  if (toAdd === 0) {
    return <SecondaryButton title="On your shopping list" icon="check" onPress={() => router.push('/shopping-list')} />;
  }
  return (
    <SecondaryButton
      title={toAdd === 1 ? 'Add missing to shopping list' : `Add ${toAdd} missing to shopping list`}
      icon="shopping-cart"
      onPress={onAdd}
    />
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
    heroButtons: { position: 'absolute', left: 20, right: 20, flexDirection: 'row', justifyContent: 'space-between' },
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
    section: { fontSize: 15, fontWeight: '800', color: colors.text },
    tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    body: { fontSize: 15, lineHeight: 22, color: colors.body },
    ingRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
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
    linkRow: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 },
    link: { color: colors.accent, fontSize: 15, fontWeight: '800' },
    credit: { fontSize: 12, color: colors.textMuted },
  }),
);
