import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, Platform, StyleSheet } from 'react-native';
import { useTheme } from '../theme';

// How long a screen takes to ease in. Long enough to feel like moving to a new place,
// short enough that it never feels slow.
export const SCREEN_ENTER_MS = 320;

// Fades a screen in and lifts it slightly into place when it opens.
// On phones the navigator already animates the screen (see _layout.tsx), so this only
// runs on the web, where the navigator swaps screens instantly.
export function ScreenEnter({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  const animate = Platform.OS === 'web';
  const [progress] = useState(() => new Animated.Value(animate ? 0 : 1));

  useEffect(() => {
    if (!animate) return;
    const anim = Animated.timing(progress, {
      toValue: 1,
      duration: SCREEN_ENTER_MS,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    });
    anim.start();
    return () => anim.stop();
  }, [animate, progress]);

  return (
    <Animated.View
      style={[
        styles.fill,
        { backgroundColor: colors.background },
        animate && {
          opacity: progress,
          transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
