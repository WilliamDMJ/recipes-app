import { forwardRef, useRef, useState, type ElementRef, type ReactNode } from 'react';
import {
  Animated,
  Platform,
  Pressable as RNPressable,
  type GestureResponderEvent,
  type PressableProps as RNPressableProps,
  type PressableStateCallbackType,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

const AnimatedPressable = Animated.createAnimatedComponent(RNPressable);

/** How far a button sinks while a finger is on it (1 = no change). */
export const PRESSED_SCALE = 0.96;

export type PressableProps = RNPressableProps & {
  /** Size while held down. Pass 1 to turn the sink effect off for this button. */
  pressedScale?: number;
};

/**
 * Drop-in for React Native's Pressable that gently sinks (shrinks a little) while held,
 * then springs back on release, so every tap feels answered. Use it for every tappable thing.
 */
export const Pressable = forwardRef<ElementRef<typeof RNPressable>, PressableProps>(function Pressable(
  { pressedScale = PRESSED_SCALE, style, children, onPressIn, onPressOut, ...rest },
  ref,
) {
  const scale = useRef(new Animated.Value(1)).current;
  const [pressed, setPressed] = useState(false);

  const animateTo = (toValue: number) => {
    Animated.spring(scale, {
      toValue,
      speed: 40,
      bounciness: toValue === 1 ? 8 : 0,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  };

  const handlePressIn = (e: GestureResponderEvent) => {
    setPressed(true);
    animateTo(pressedScale);
    onPressIn?.(e);
  };
  const handlePressOut = (e: GestureResponderEvent) => {
    setPressed(false);
    animateTo(1);
    onPressOut?.(e);
  };

  // Resolve function styles/children ourselves, so the animated scale can sit on top of them.
  const state = { pressed } as PressableStateCallbackType;
  const resolvedStyle = typeof style === 'function' ? style(state) : style;
  const resolvedChildren: ReactNode = typeof children === 'function' ? children(state) : children;

  return (
    <AnimatedPressable
      ref={ref}
      {...rest}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[resolvedStyle as StyleProp<ViewStyle>, { transform: [{ scale }] }]}
    >
      {resolvedChildren}
    </AnimatedPressable>
  );
});
