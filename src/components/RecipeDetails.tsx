import Feather from '@expo/vector-icons/Feather';
import { StyleSheet, Text, View } from 'react-native';
import { formatMinutes } from '../lib/recipeDetail';
import type { Suggestion } from '../lib/types';
import { makeStyles, useTheme } from '../theme';
import { Pressable } from './Pressable';
import type { IconName } from './ui';

/** A row of tiles under the recipe name: prep and cook time, servings and calories. */
export function RecipeStats({ s, servings }: { s: Suggestion; servings: number }) {
  const styles = useStyles();
  const split = s.prepMinutes != null && s.cookMinutes != null;
  const tiles: { icon: IconName; label: string; value: string }[] = split
    ? [
        { icon: 'scissors', label: 'Prep', value: formatMinutes(s.prepMinutes!) },
        { icon: 'thermometer', label: 'Cook', value: s.cookMinutes ? formatMinutes(s.cookMinutes) : 'No cooking' },
      ]
    : [{ icon: 'clock', label: 'Total', value: formatMinutes(s.minutes) }];
  tiles.push({ icon: 'users', label: 'Serves', value: String(servings) });
  // Calories are a rough estimate; the spoken label says "about".
  if (s.calories) tiles.push({ icon: 'zap', label: 'Per serving', value: `${s.calories} kcal` });

  return (
    <View style={styles.stats}>
      {tiles.map((t) => (
        <View
          key={t.label}
          style={styles.tile}
          accessible
          accessibilityLabel={`${t.label}: ${t.icon === 'zap' ? 'about ' : ''}${t.value}`}
        >
          <StatIcon name={t.icon} />
          <Text style={styles.tileValue} numberOfLines={1} adjustsFontSizeToFit>
            {t.value}
          </Text>
          <Text style={styles.tileLabel}>{t.label}</Text>
        </View>
      ))}
    </View>
  );
}

function StatIcon({ name }: { name: IconName }) {
  const { colors } = useTheme();
  return <Feather name={name} size={16} color={colors.accent} />;
}

/** "Serves 2" with − and + buttons, to scale the ingredient amounts. */
export function ServingsStepper({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const step = (delta: number) => onChange(Math.min(12, Math.max(1, value + delta)));
  return (
    <View style={styles.stepper}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Fewer servings"
        accessibilityState={{ disabled: value <= 1 }}
        disabled={value <= 1}
        onPress={() => step(-1)}
        hitSlop={6}
        style={[styles.stepperButton, value <= 1 && { opacity: 0.4 }]}
      >
        <Feather name="minus" size={16} color={colors.accentDark} />
      </Pressable>
      <Text style={styles.stepperText} accessibilityLiveRegion="polite">
        {value} {value === 1 ? 'serving' : 'servings'}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="More servings"
        accessibilityState={{ disabled: value >= 12 }}
        disabled={value >= 12}
        onPress={() => step(1)}
        hitSlop={6}
        style={[styles.stepperButton, value >= 12 && { opacity: 0.4 }]}
      >
        <Feather name="plus" size={16} color={colors.accentDark} />
      </Pressable>
    </View>
  );
}

/** A soft card with an icon and a short note, e.g. why the recipe fits or a cook's tip. */
export function NoteCard({ icon, title, text }: { icon: IconName; title: string; text: string }) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.note}>
      <Feather name={icon} size={18} color={colors.accentDark} style={{ marginTop: 2 }} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={styles.noteTitle}>{title}</Text>
        <Text style={styles.noteText}>{text}</Text>
      </View>
    </View>
  );
}

/** How long a step takes, shown under it, e.g. "20 min". */
export function StepTime({ minutes }: { minutes: number }) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.stepTime} accessibilityLabel={`About ${formatMinutes(minutes)}`}>
      <Feather name="clock" size={12} color={colors.accentDark} />
      <Text style={styles.stepTimeText}>{formatMinutes(minutes)}</Text>
    </View>
  );
}

const useStyles = makeStyles((colors) =>
  StyleSheet.create({
    stats: { flexDirection: 'row', gap: 8 },
    tile: {
      flex: 1,
      backgroundColor: colors.surface,
      borderRadius: 16,
      paddingVertical: 12,
      paddingHorizontal: 6,
      alignItems: 'center',
      gap: 4,
    },
    tileValue: { fontSize: 15, fontWeight: '800', color: colors.text },
    tileLabel: { fontSize: 12, color: colors.textMuted },
    stepper: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    stepperButton: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: colors.surfaceMuted,
      alignItems: 'center',
      justifyContent: 'center',
    },
    stepperText: { fontSize: 14, fontWeight: '700', color: colors.text, minWidth: 82, textAlign: 'center' },
    note: {
      flexDirection: 'row',
      gap: 10,
      backgroundColor: colors.surfaceMuted,
      borderRadius: 16,
      padding: 14,
    },
    noteTitle: { fontSize: 13, fontWeight: '800', color: colors.accentDark },
    noteText: { fontSize: 15, lineHeight: 21, color: colors.body },
    stepTime: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'flex-start',
      gap: 4,
      backgroundColor: colors.surfaceMuted,
      borderRadius: 10,
      paddingHorizontal: 8,
      paddingVertical: 3,
    },
    stepTimeText: { fontSize: 12, fontWeight: '700', color: colors.accentDark },
  }),
);
