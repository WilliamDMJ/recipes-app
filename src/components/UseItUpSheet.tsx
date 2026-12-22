import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useStore } from '../lib/store';
import { soonItems } from '../lib/useItUp';
import { makeStyles, radius } from '../theme';
import { BottomSheet } from './BottomSheet';
import { Pressable } from './Pressable';
import { useUiStyles } from './ui';

/** The food to eat first, and why. Recipes that use it are shown first. */
export function UseItUpSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const styles = useStyles();
  const ui = useUiStyles();
  const { ingredients, toggleUseSoon } = useStore();
  const soon = soonItems(ingredients);
  const empty = soon.length === 0;

  // Nothing left to use up: close, so it doesn't open by itself after the next scan.
  useEffect(() => {
    if (visible && empty) onClose();
  }, [visible, empty, onClose]);

  return (
    <BottomSheet
      visible={visible && !empty}
      title="Use it up first"
      hint="Recipes with these come first. Tap any food in your list to add it here."
      onClose={onClose}
    >
      {soon.map((item) => (
        <View key={item.id} style={styles.item}>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{item.name}</Text>
            {item.useSoonNote ? <Text style={styles.note}>{item.useSoonNote}</Text> : null}
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${item.name} is fine, stop marking it use soon`}
            onPress={() => toggleUseSoon(item.id)}
            style={({ pressed }) => [styles.fine, pressed && ui.pressed]}
          >
            <Text style={styles.fineText}>It’s fine</Text>
          </Pressable>
        </View>
      ))}
    </BottomSheet>
  );
}

const useStyles = makeStyles((colors) =>
  StyleSheet.create({
    item: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      backgroundColor: colors.surface,
      borderRadius: 16,
      paddingVertical: 8,
      paddingLeft: 16,
      paddingRight: 8,
    },
    name: { fontSize: 16, fontWeight: '800', color: colors.text },
    note: { fontSize: 14, color: colors.textMuted, marginTop: 1 },
    fine: {
      minHeight: 44,
      justifyContent: 'center',
      paddingHorizontal: 14,
      borderRadius: radius.pill,
      backgroundColor: colors.surfaceMuted,
    },
    fineText: { fontSize: 14, fontWeight: '800', color: colors.accentDark },
  }),
);
