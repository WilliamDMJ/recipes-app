import Feather from '@expo/vector-icons/Feather';
import type { ComponentProps, ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { Pressable } from './Pressable';
import { makeStyles, radius, useTheme } from '../theme';

/** How far round icon buttons (Settings, Favorites, back...) sink while held. */
export const ICON_PRESSED_SCALE = 0.92;

export type IconName = ComponentProps<typeof Feather>['name'];

export function IconButton({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  const { colors } = useTheme();
  const styles = useUiStyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={6}
      // Small round buttons sink a bit further than big ones and turn green while held,
      // so the press is easy to see under a finger.
      pressedScale={ICON_PRESSED_SCALE}
      style={({ pressed }) => [styles.iconButton, pressed && styles.iconButtonPressed]}
    >
      {({ pressed }) => <Feather name={icon} size={20} color={pressed ? colors.onAccent : colors.text} />}
    </Pressable>
  );
}

export function Header({ title, left, right }: { title: string; left?: ReactNode; right?: ReactNode }) {
  const styles = useUiStyles();
  return (
    <View style={styles.header}>
      <View style={styles.headerSide}>{left}</View>
      <Text style={styles.headerTitle} accessibilityRole="header">
        {title}
      </Text>
      <View style={[styles.headerSide, { alignItems: 'flex-end' }]}>{right}</View>
    </View>
  );
}

export function PrimaryButton({
  title,
  onPress,
  loading,
  disabled,
  icon,
  style,
}: {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const styles = useUiStyles();
  const inactive = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      onPress={onPress}
      disabled={inactive}
      style={({ pressed }) => [styles.primary, inactive && styles.primaryDisabled, pressed && styles.pressed, style]}
    >
      {loading ? (
        <ActivityIndicator color={colors.onAccent} />
      ) : (
        <View style={styles.row}>
          {icon ? <Feather name={icon} size={20} color={colors.onAccent} /> : null}
          <Text style={styles.primaryText}>{title}</Text>
        </View>
      )}
    </Pressable>
  );
}

export function SecondaryButton({ title, onPress, icon }: { title: string; onPress: () => void; icon?: IconName }) {
  const { colors } = useTheme();
  const styles = useUiStyles();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.secondary, pressed && styles.pressed]}
    >
      {icon ? <Feather name={icon} size={18} color={colors.accent} /> : null}
      <Text style={styles.secondaryText}>{title}</Text>
    </Pressable>
  );
}

/** Rounded pill; `selected` fills it green. */
export function Pill({ label, selected, onPress }: { label: string; selected?: boolean; onPress: () => void }) {
  const styles = useUiStyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.pill, selected && styles.pillSelected, pressed && styles.pressed]}
    >
      <Text style={[styles.pillText, selected && styles.pillTextSelected]}>{label}</Text>
    </Pressable>
  );
}

export function Tag({ label, tone = 'good', icon }: { label: string; tone?: 'good' | 'warn'; icon?: IconName }) {
  const { colors } = useTheme();
  const styles = useUiStyles();
  const warn = tone === 'warn';
  return (
    <View style={[styles.tag, warn && { backgroundColor: colors.warnBg }]}>
      {icon ? <Feather name={icon} size={14} color={warn ? colors.warnText : colors.accent} /> : null}
      <Text style={[styles.tagText, warn && { color: colors.warnText }]}>{label}</Text>
    </View>
  );
}

export const useUiStyles = makeStyles((colors) =>
  StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    pressed: { opacity: 0.85 },
    iconButton: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    iconButtonPressed: { backgroundColor: colors.accent },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
    // Both sides share the spare width, so the title stays centred even with two buttons on one side.
    headerSide: { flex: 1, minWidth: 44 },
    headerTitle: { fontSize: 17, fontWeight: '800', color: colors.text },
    primary: {
      height: 58,
      borderRadius: 29,
      backgroundColor: colors.accent,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 24,
    },
    primaryDisabled: { opacity: 0.5 },
    primaryText: { color: colors.onAccent, fontSize: 18, fontWeight: '800' },
    secondary: {
      height: 52,
      borderRadius: 26,
      backgroundColor: colors.surface,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      paddingHorizontal: 20,
    },
    secondaryText: { color: colors.accent, fontSize: 16, fontWeight: '800' },
    pill: {
      height: 40,
      paddingHorizontal: 16,
      borderRadius: 20,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    pillSelected: { backgroundColor: colors.accent },
    pillText: { fontSize: 14, fontWeight: '700', color: colors.text },
    pillTextSelected: { color: colors.onAccent },
    tag: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: colors.surface,
      borderRadius: 16,
      paddingVertical: 6,
      paddingHorizontal: 12,
    },
    tagText: { fontSize: 14, fontWeight: '700', color: colors.text },
    card: { backgroundColor: colors.surface, borderRadius: radius.card },
  }),
);
