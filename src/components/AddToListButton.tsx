import Feather from '@expo/vector-icons/Feather';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text, View } from 'react-native';
import { foodIcon } from '../lib/foodIcon';
import { Pressable } from './Pressable';
import { guessCategory } from '../lib/guessCategory';
import { makeStyles, useTheme } from '../theme';
import { useUiStyles } from './ui';

const useNativeDriver = Platform.OS !== 'web';

/**
 * "Add N missing to shopping list". Tapping it floats the foods up out of the button as a little
 * "+N" bubble, and the button turns into "On your shopping list" with a check that pops in.
 */
export function AddToListButton({
  toAdd,
  onAdd,
  onOpenList,
}: {
  /** The missing ingredients not on the list yet. */
  toAdd: string[];
  onAdd: () => void;
  onOpenList: () => void;
}) {
  const { colors } = useTheme();
  const ui = useUiStyles();
  const styles = useStyles();
  const [press] = useState(() => new Animated.Value(1));
  const [check] = useState(() => new Animated.Value(1));
  const [float] = useState(() => new Animated.Value(0));
  const [added, setAdded] = useState<string[]>([]);
  const justAdded = useRef(false);
  const done = toAdd.length === 0;

  useEffect(() => {
    // Only pop the check right after a tap, not when the screen opens with everything already added.
    if (done && justAdded.current) {
      justAdded.current = false;
      check.setValue(0.3);
      Animated.spring(check, { toValue: 1, friction: 4, tension: 140, useNativeDriver }).start();
    }
  }, [done, check]);

  function add() {
    justAdded.current = true;
    setAdded(toAdd);
    press.setValue(0.94);
    float.setValue(0);
    Animated.parallel([
      Animated.spring(press, { toValue: 1, friction: 4, tension: 160, useNativeDriver }),
      Animated.timing(float, { toValue: 1, duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver }),
    ]).start(() => setAdded([]));
    onAdd();
  }

  return (
    <View>
      <Animated.View style={{ transform: [{ scale: press }] }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={done ? 'On your shopping list. Open the list' : undefined}
          onPress={done ? onOpenList : add}
          style={({ pressed }) => [ui.secondary, pressed && ui.pressed]}
        >
          <Animated.View style={done ? { transform: [{ scale: check }] } : undefined}>
            <Feather name={done ? 'check' : 'shopping-cart'} size={18} color={colors.accent} />
          </Animated.View>
          <Text style={ui.secondaryText}>
            {done
              ? 'On your shopping list'
              : toAdd.length === 1
                ? 'Add missing to shopping list'
                : `Add ${toAdd.length} missing to shopping list`}
          </Text>
        </Pressable>
      </Animated.View>

      {added.length > 0 ? (
        <View style={styles.bubbleLane} pointerEvents="none">
          <Animated.View
            pointerEvents="none"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={[
              styles.bubble,
              {
                opacity: float.interpolate({ inputRange: [0, 0.15, 0.7, 1], outputRange: [0, 1, 1, 0] }),
                transform: [
                  { translateY: float.interpolate({ inputRange: [0, 1], outputRange: [0, -64] }) },
                  { scale: float.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0.6, 1.05, 1] }) },
                ],
              },
            ]}
          >
            <Text style={styles.bubbleText}>+{added.length}</Text>
            {added.slice(0, 3).map((name) => {
              const icon = foodIcon(name, guessCategory(name) ?? 'Other');
              return (
                <View key={name} style={styles.food}>
                  <MaterialCommunityIcons name={icon.name} size={14} color={icon.color} />
                </View>
              );
            })}
          </Animated.View>
        </View>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((colors) =>
  StyleSheet.create({
    // Spans the button so the bubble sits in its middle.
    bubbleLane: { position: 'absolute', left: 0, right: 0, top: 8, alignItems: 'center' },
    bubble: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingVertical: 6,
      paddingHorizontal: 10,
      borderRadius: 18,
      backgroundColor: colors.accent,
    },
    bubbleText: { color: colors.onAccent, fontSize: 15, fontWeight: '800', marginRight: 2 },
    food: {
      width: 24,
      height: 24,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#FFFFFF',
    },
  }),
);
