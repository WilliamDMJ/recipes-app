import { goBack } from '../lib/nav';
import Feather from '@expo/vector-icons/Feather';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { Pressable } from '../components/Pressable';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Header, IconButton, useUiStyles } from '../components/ui';
import { whenCooked, type CookedEntry } from '../lib/cookedHistory';
import { useCooked } from '../lib/cookedStore';
import { makeStyles, useTheme } from '../theme';

/** "Cooked before": recipes the person selected to cook, newest first, to cook again. */
export default function CookedScreen() {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { cooked } = useCooked();
  // When the screen opened, for "Today" and "Yesterday".
  const [now] = useState(() => Date.now());

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 12 }]}>
      <View style={styles.pad}>
        <Header title="Cooked before" left={<IconButton icon="chevron-left" label="Back" onPress={() => goBack()} />} />
      </View>
      <FlatList
        data={cooked}
        keyExtractor={(c) => c.recipe.id}
        contentContainerStyle={[styles.pad, { paddingTop: 16, paddingBottom: insets.bottom + 24, gap: 12 }]}
        ListHeaderComponent={
          cooked.length > 0 ? (
            <Text style={styles.intro}>Tap a recipe to see it again and cook it once more.</Text>
          ) : undefined
        }
        ListEmptyComponent={<Empty />}
        renderItem={({ item }) => <CookedRow entry={item} now={now} />}
      />
    </View>
  );
}

function CookedRow({ entry: c, now }: { entry: CookedEntry; now: number }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const ui = useUiStyles();
  const { removeCooked } = useCooked();
  const count = c.times.length;
  const when = whenCooked(c.cookedAt, now);
  const summary = `${when}${count > 1 ? ` · cooked ${count} times` : ''}`;
  return (
    <View style={[ui.card, styles.row]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${c.recipe.name}, last cooked ${when.toLowerCase()}${count > 1 ? `, ${count} times` : ''}`}
        onPress={() => router.push({ pathname: '/recipe/[id]', params: { id: c.recipe.id } })}
        style={({ pressed }) => [styles.open, pressed && ui.pressed]}
      >
        <Image
          source={{ uri: c.recipe.imageUrl }}
          style={styles.thumb}
          contentFit="cover"
          transition={200}
          accessibilityLabel={`Photo of ${c.recipe.name}`}
        />
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={styles.name} numberOfLines={2}>
            {c.recipe.name}
          </Text>
          <View style={styles.whenRow}>
            <Feather name="clock" size={13} color={colors.accent} />
            <Text style={styles.when}>{summary}</Text>
          </View>
          <Text style={styles.meta}>
            {c.minutes} min · {c.difficulty}
          </Text>
        </View>
      </Pressable>
      <IconButton
        icon="x"
        label={`Remove ${c.recipe.name} from Cooked before`}
        onPress={() => removeCooked(c.recipe.id)}
      />
    </View>
  );
}

function Empty() {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.empty}>
      <Feather name="clock" size={36} color={colors.accentBorder} />
      <Text style={styles.emptyTitle}>Nothing cooked yet</Text>
      <Text style={styles.emptyText}>When you tap “Select this recipe”, it’s kept here so you can cook it again.</Text>
    </View>
  );
}

const useStyles = makeStyles((colors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    pad: { paddingHorizontal: 20 },
    intro: { fontSize: 14, color: colors.textMuted, marginBottom: 4 },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      padding: 10,
      paddingRight: 14,
    },
    open: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14 },
    thumb: {
      width: 84,
      height: 84,
      borderRadius: 16,
      backgroundColor: colors.surfaceMuted,
    },
    name: { fontSize: 16, fontWeight: '800', color: colors.text },
    whenRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    when: { fontSize: 13, fontWeight: '700', color: colors.accent },
    meta: { fontSize: 14, color: colors.textMuted },
    empty: {
      alignItems: 'center',
      gap: 8,
      marginTop: 60,
      paddingHorizontal: 20,
    },
    emptyTitle: { fontSize: 18, fontWeight: '800', color: colors.text },
    emptyText: {
      fontSize: 15,
      color: colors.textMuted,
      textAlign: 'center',
      lineHeight: 22,
    },
  }),
);
