import { goBack } from '../lib/nav';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { Pressable } from '../components/Pressable';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Feather from '@expo/vector-icons/Feather';
import { ShoppingListButton } from '../components/ShoppingListButton';
import { Header, IconButton, Pill, PrimaryButton, useUiStyles } from '../components/ui';
import { useStore } from '../lib/store';
import { applyTastes, isFavouriteCuisine } from '../lib/tastes';
import { useTastes } from '../lib/tastesStore';
import type { Suggestion } from '../lib/types';
import { listNames } from '../lib/useItUp';
import { makeStyles, useTheme } from '../theme';

const FILTERS = ['All', 'Uses up food', 'Under 30 min', 'Nothing missing'] as const;
type Filter = (typeof FILTERS)[number];

function matches(s: Suggestion, filter: Filter) {
  if (filter === 'Under 30 min') return s.minutes <= 30;
  if (filter === 'Nothing missing') return s.missing.length === 0;
  if (filter === 'Uses up food') return (s.usesUp?.length ?? 0) > 0;
  return true;
}

export default function RecipesScreen() {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { suggestions, moreRecipes, refreshRecipes } = useStore();
  const { tastes } = useTastes();
  const [filter, setFilter] = useState<Filter>('All');
  const [refreshing, setRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState<string | null>(null);
  const list = useRef<FlatList<Suggestion>>(null);
  const forYou = applyTastes(suggestions, tastes);
  const shown = forYou.shown.filter((s) => matches(s, filter));
  // Only offer "Uses up food" when some recipe does.
  const filters = FILTERS.filter((f) => f !== 'Uses up food' || suggestions.some((s) => s.usesUp?.length));
  const refreshLabel = moreRecipes ? 'Show 10 new recipes' : 'Start again from the best ones';

  // Swaps the recipes on screen for 10 new ones with the same ingredients.
  async function refresh() {
    if (refreshing) return;
    setRefreshing(true);
    setRefreshError(null);
    try {
      await refreshRecipes();
      list.current?.scrollToOffset({ offset: 0, animated: false });
    } catch (e) {
      setRefreshError(e instanceof Error ? e.message : 'Couldn’t load new recipes. Try again.');
    } finally {
      setRefreshing(false);
    }
  }

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 12 }]}>
      <View style={styles.pad}>
        <Header
          title="Recipes for you"
          left={<IconButton icon="chevron-left" label="Back" onPress={() => goBack()} />}
          right={
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <IconButton icon="heart" label="Favorite recipes" onPress={() => router.push('/favorites')} />
              <ShoppingListButton />
            </View>
          }
        />
      </View>
      <FlatList
        ref={list}
        data={shown}
        keyExtractor={(s) => s.recipe.id}
        contentContainerStyle={[styles.pad, { paddingTop: 16, paddingBottom: insets.bottom + 24, gap: 16 }]}
        ListHeaderComponent={
          <View style={{ gap: 12 }}>
            <View style={styles.countRow}>
              <Text style={styles.count}>
                {shown.length} recipe{shown.length === 1 ? '' : 's'}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={refreshLabel}
                accessibilityState={{ busy: refreshing }}
                disabled={refreshing}
                onPress={refresh}
                style={styles.newLink}
              >
                <Feather name="refresh-cw" size={15} color={colors.accent} />
                <Text style={styles.newLinkText}>{moreRecipes ? 'New recipes' : 'Start again'}</Text>
              </Pressable>
            </View>
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              {filters.map((f) => (
                <Pill key={f} label={f} selected={f === filter} onPress={() => setFilter(f)} />
              ))}
            </View>
            {forYou.hidden > 0 ? (
              <Pressable accessibilityRole="button" onPress={() => router.push('/tastes')} style={styles.hiddenNote}>
                <Text style={styles.hiddenText}>
                  Hid {forYou.hidden} recipe{forYou.hidden === 1 ? '' : 's'} that don’t fit your tastes.{' '}
                  <Text style={styles.hiddenLink}>Edit tastes</Text>
                </Text>
              </Pressable>
            ) : null}
          </View>
        }
        ListEmptyComponent={<Text style={styles.empty}>No recipes match this filter.</Text>}
        ListFooterComponent={
          <View style={styles.footer}>
            <Text style={styles.footerText}>
              {moreRecipes
                ? 'Not feeling these? Get 10 different recipes with the same ingredients.'
                : 'You’ve seen every recipe for these ingredients.'}
            </Text>
            <PrimaryButton
              title={refreshLabel}
              icon="refresh-cw"
              onPress={refresh}
              loading={refreshing}
              style={{ alignSelf: 'stretch' }}
            />
            {refreshError ? <Text style={styles.error}>{refreshError}</Text> : null}
          </View>
        }
        renderItem={({ item }) => <RecipeCard suggestion={item} favourite={isFavouriteCuisine(item.recipe, tastes)} />}
      />
    </View>
  );
}

function RecipeCard({ suggestion: s, favourite }: { suggestion: Suggestion; favourite: boolean }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const ui = useUiStyles();
  const badge =
    s.missing.length === 0
      ? 'You have everything'
      : `Missing ${s.missing.length}: ${s.missing.slice(0, 2).join(', ')}${s.missing.length > 2 ? '…' : ''}`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${s.recipe.name}, ${s.minutes} minutes, ${badge}${
        s.usesUp?.length ? `, uses up your ${listNames(s.usesUp)}` : ''
      }`}
      onPress={() => router.push({ pathname: '/recipe/[id]', params: { id: s.recipe.id } })}
      style={({ pressed }) => [ui.card, styles.card, pressed && ui.pressed]}
    >
      <View>
        <Image
          source={{ uri: s.recipe.imageUrl }}
          style={styles.image}
          contentFit="cover"
          transition={200}
          accessibilityLabel={`Photo of ${s.recipe.name}`}
        />
        <View style={styles.badge}>
          <Text style={[styles.badgeText, s.missing.length > 0 && { color: colors.warnText }]} numberOfLines={1}>
            {badge}
          </Text>
        </View>
      </View>
      <View style={styles.body}>
        <Text style={styles.name}>{s.recipe.name}</Text>
        <Text style={styles.meta}>
          {s.minutes} min · {s.difficulty}
          {s.recipe.cuisine && s.recipe.cuisine !== 'Unknown' ? ` · ${s.recipe.cuisine}` : ''}
          {favourite ? <Text style={styles.favourite}> ♥ A favourite</Text> : null}
        </Text>
        <Text style={styles.why}>{s.why}</Text>
        {s.usesUp?.length ? (
          <View style={styles.usesUp}>
            <Feather name="clock" size={14} color={colors.soonText} />
            <Text style={styles.usesUpText}>Uses up your {listNames(s.usesUp)}</Text>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

const useStyles = makeStyles((colors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    pad: { paddingHorizontal: 20 },
    card: { overflow: 'hidden' },
    image: { width: '100%', height: 190, backgroundColor: colors.surfaceMuted },
    badge: {
      position: 'absolute',
      left: 12,
      top: 12,
      right: 12,
      alignSelf: 'flex-start',
      flexDirection: 'row',
    },
    badgeText: {
      backgroundColor: colors.surface,
      color: colors.accentDark,
      fontSize: 13,
      fontWeight: '800',
      paddingVertical: 6,
      paddingHorizontal: 10,
      borderRadius: 12,
      overflow: 'hidden',
    },
    body: { padding: 16, gap: 4 },
    name: { fontSize: 18, fontWeight: '800', color: colors.text },
    meta: { fontSize: 14, color: colors.textMuted },
    why: { fontSize: 14, color: colors.text, marginTop: 4, lineHeight: 20 },
    usesUp: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      alignSelf: 'flex-start',
      marginTop: 8,
      backgroundColor: colors.soonBg,
      borderRadius: 12,
      paddingVertical: 6,
      paddingHorizontal: 10,
    },
    usesUpText: { fontSize: 13, fontWeight: '800', color: colors.soonText },
    favourite: { color: colors.accent, fontWeight: '800' },
    hiddenNote: {
      backgroundColor: colors.surfaceMuted,
      borderRadius: 14,
      padding: 12,
    },
    hiddenText: { fontSize: 14, lineHeight: 20, color: colors.textMuted },
    hiddenLink: { color: colors.accent, fontWeight: '800' },
    countRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    count: { fontSize: 15, fontWeight: '700', color: colors.textMuted },
    newLink: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingVertical: 6,
      paddingLeft: 8,
    },
    newLinkText: { fontSize: 15, fontWeight: '800', color: colors.accent },
    footer: { gap: 12, marginTop: 8, alignItems: 'center' },
    footerText: {
      fontSize: 14,
      lineHeight: 20,
      color: colors.textMuted,
      textAlign: 'center',
    },
    error: { fontSize: 14, color: colors.warnText, textAlign: 'center' },
    empty: {
      fontSize: 15,
      color: colors.textMuted,
      textAlign: 'center',
      marginTop: 40,
    },
  }),
);
