import Feather from '@expo/vector-icons/Feather';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';
import { foodIcon, tint } from '../lib/foodIcon';
import type { Ingredient, Suggestion } from '../lib/types';
import { makeStyles, useTheme } from '../theme';
import { Pressable } from './Pressable';
import { PrimaryButton, SecondaryButton, useUiStyles } from './ui';

/** Before cooking: the steps stay tucked away until the person picks this recipe. */
export function SelectRecipeCard({ steps, onSelect }: { steps: number; onSelect: () => void }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const ui = useUiStyles();
  return (
    <View style={[ui.card, styles.selectCard]}>
      <View style={styles.selectTop}>
        <View style={styles.selectIcon}>
          <MaterialCommunityIcons name="chef-hat" size={24} color={colors.accent} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.cardTitle}>Cooking this one?</Text>
          <Text style={styles.cardText}>
            Select it to see the {steps} {steps === 1 ? 'step' : 'steps'}. What it uses comes off your fridge list, and
            you’ll see what you can still make with what’s left.
          </Text>
        </View>
      </View>
      <PrimaryButton title="Select this recipe" icon="check-circle" onPress={onSelect} />
    </View>
  );
}

/** After selecting: what came out of the fridge list, with a way to put back what's left over. */
export function UsedFromFridgeCard({
  removed,
  onPutBack,
  onUndo,
}: {
  removed: Ingredient[];
  onPutBack: (id: string) => void;
  onUndo: () => void;
}) {
  const { colors } = useTheme();
  const styles = useStyles();
  const ui = useUiStyles();
  return (
    <View style={[ui.card, styles.usedCard]}>
      <View style={styles.cookingRow}>
        <Feather name="check-circle" size={18} color={colors.accent} />
        <Text style={styles.cookingText}>You’re cooking this</Text>
      </View>
      {removed.length > 0 ? (
        <>
          <Text style={styles.cardTitle}>Taken out of your fridge</Text>
          <Text style={styles.cardText}>Still have some of something? Tap it to put it back.</Text>
          <View style={styles.chips}>
            {removed.map((item) => {
              const icon = foodIcon(item.name, item.category);
              return (
                <Pressable
                  key={item.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${item.name}, used up. Tap if you still have some`}
                  onPress={() => onPutBack(item.id)}
                  style={styles.chip}
                >
                  <View style={[styles.chipIcon, { backgroundColor: tint(icon.color) }]}>
                    <MaterialCommunityIcons name={icon.name} size={15} color={icon.color} />
                  </View>
                  <Text style={styles.chipText}>{item.name}</Text>
                  <Feather name="rotate-ccw" size={14} color={colors.textMuted} />
                </Pressable>
              );
            })}
          </View>
        </>
      ) : (
        <Text style={styles.cardText}>Nothing came off your fridge list for this one.</Text>
      )}
      <Pressable accessibilityRole="button" onPress={onUndo} style={styles.undo}>
        <Text style={styles.undoText}>Not cooking it after all</Text>
      </Pressable>
    </View>
  );
}

/** "What you can make with what's left": the other recipes, checked against the fridge now. */
export function WhatsLeftList({
  suggestions,
  onOpen,
  onFindMore,
  onOpenCooked,
}: {
  suggestions: Suggestion[];
  onOpen: (s: Suggestion) => void;
  onFindMore?: () => void;
  onOpenCooked: () => void;
}) {
  const { colors } = useTheme();
  const styles = useStyles();
  const ui = useUiStyles();
  const shown = suggestions.slice(0, 4);
  return (
    <View style={{ gap: 10 }}>
      <Text style={styles.section}>What you can make with what’s left</Text>
      {shown.length === 0 ? (
        <Text style={styles.cardText}>None of the other recipes fit what’s left. Find new ones below.</Text>
      ) : (
        shown.map((s) => (
          <Pressable
            key={s.recipe.id}
            accessibilityRole="button"
            accessibilityLabel={`${s.recipe.name}, ${s.missing.length === 0 ? 'nothing missing' : `${s.missing.length} missing`}`}
            onPress={() => onOpen(s)}
            style={[ui.card, styles.leftRow]}
          >
            <Image source={{ uri: s.recipe.imageUrl }} style={styles.thumb} contentFit="cover" transition={200} />
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={styles.leftName} numberOfLines={2}>
                {s.recipe.name}
              </Text>
              <Text style={[styles.leftMeta, s.missing.length > 0 && { color: colors.warnText }]}>
                {s.missing.length === 0 ? 'You have everything' : `Missing ${s.missing.length}`} · {s.minutes} min
              </Text>
            </View>
            <Feather name="chevron-right" size={20} color={colors.textMuted} />
          </Pressable>
        ))
      )}
      {onFindMore ? (
        <SecondaryButton title="Find more recipes for what’s left" icon="search" onPress={onFindMore} />
      ) : null}
      <SecondaryButton title="See everything you’ve cooked" icon="clock" onPress={onOpenCooked} />
    </View>
  );
}

const useStyles = makeStyles((colors) =>
  StyleSheet.create({
    selectCard: {
      padding: 16,
      gap: 14,
      borderWidth: 1.5,
      borderColor: colors.accentBorder,
    },
    selectTop: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
    selectIcon: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: colors.surfaceMuted,
      alignItems: 'center',
      justifyContent: 'center',
    },
    cardTitle: { fontSize: 16, fontWeight: '800', color: colors.text },
    cardText: { fontSize: 14, lineHeight: 20, color: colors.textMuted },
    usedCard: { padding: 16, gap: 8 },
    cookingRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginBottom: 4,
    },
    cookingText: { fontSize: 14, fontWeight: '800', color: colors.accent },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingLeft: 4,
      paddingRight: 10,
      minHeight: 36,
      borderRadius: 18,
      backgroundColor: colors.surfaceMuted,
    },
    chipIcon: {
      width: 28,
      height: 28,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
    },
    chipText: { fontSize: 14, fontWeight: '700', color: colors.text },
    undo: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center' },
    undoText: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.textMuted,
      textDecorationLine: 'underline',
    },
    section: { fontSize: 15, fontWeight: '800', color: colors.text },
    leftRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      padding: 10,
      paddingRight: 14,
    },
    thumb: {
      width: 64,
      height: 64,
      borderRadius: 14,
      backgroundColor: colors.surfaceMuted,
    },
    leftName: { fontSize: 15, fontWeight: '800', color: colors.text },
    leftMeta: { fontSize: 13, fontWeight: '600', color: colors.textMuted },
  }),
);
