import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import { Pressable } from './Pressable';
import { makeStyles, useTheme } from '../theme';
import { useUiStyles } from './ui';

const useNativeDriver = Platform.OS !== 'web';

/** Round heart button; filled when the recipe is saved. Saving pops the heart with a burst ring. */
export function FavoriteButton({ saved, name, onPress }: { saved: boolean; name: string; onPress: () => void }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const ui = useUiStyles();
  const [scale] = useState(() => new Animated.Value(1));
  const [burst] = useState(() => new Animated.Value(1));

  function press() {
    scale.stopAnimation();
    burst.stopAnimation();
    if (saved) {
      // Unsave: a small shrink and back.
      scale.setValue(0.75);
      Animated.spring(scale, { toValue: 1, friction: 4, tension: 160, useNativeDriver }).start();
    } else {
      // Save: the heart pops and a ring bursts out of it.
      scale.setValue(0.6);
      burst.setValue(0);
      Animated.parallel([
        Animated.spring(scale, { toValue: 1, friction: 3, tension: 120, useNativeDriver }),
        Animated.timing(burst, { toValue: 1, duration: 450, easing: Easing.out(Easing.quad), useNativeDriver }),
      ]).start();
    }
    onPress();
  }

  return (
    <View>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.ring,
          {
            opacity: burst.interpolate({ inputRange: [0, 0.1, 1], outputRange: [0, 0.9, 0] }),
            transform: [{ scale: burst.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1.8] }) }],
          },
        ]}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={saved ? `Remove ${name} from favorites` : `Save ${name} to favorites`}
        accessibilityState={{ selected: saved }}
        onPress={press}
        hitSlop={6}
        style={({ pressed }) => [ui.iconButton, pressed && ui.pressed]}
      >
        <Animated.View style={{ transform: [{ scale }] }}>
          <Ionicons
            name={saved ? 'heart' : 'heart-outline'}
            size={24}
            color={saved ? colors.favorite : colors.text}
            style={styles.icon}
          />
        </Animated.View>
      </Pressable>
    </View>
  );
}

const useStyles = makeStyles((colors) =>
  StyleSheet.create({
    ring: {
      position: 'absolute',
      left: 0,
      top: 0,
      width: 44,
      height: 44,
      borderRadius: 22,
      borderWidth: 3,
      borderColor: colors.favorite,
    },
    // Ionicons' heart sits a little high; nudge it to look centred.
    icon: { marginTop: 2 },
  }),
);
