import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text, View } from 'react-native';
import { useShoppingList } from '../lib/shoppingListStore';
import { makeStyles } from '../theme';
import { IconButton } from './ui';

/** Cart button that opens the shopping list, with a count of items still to buy. */
export function ShoppingListButton({ hideWhenEmpty }: { hideWhenEmpty?: boolean }) {
  const styles = useStyles();
  const { items } = useShoppingList();
  const toBuy = items.filter((i) => !i.checked).length;
  const [bounce] = useState(() => new Animated.Value(1));
  const [ring] = useState(() => new Animated.Value(1));
  const before = useRef(toBuy);

  // When something is added, the cart jumps and a ring pulses out of it.
  useEffect(() => {
    const grew = toBuy > before.current;
    before.current = toBuy;
    if (!grew) return;
    bounce.setValue(0.7);
    ring.setValue(0);
    Animated.parallel([
      Animated.spring(bounce, { toValue: 1, friction: 3, tension: 120, useNativeDriver }),
      Animated.timing(ring, { toValue: 1, duration: 550, easing: Easing.out(Easing.quad), useNativeDriver }),
    ]).start();
  }, [toBuy, bounce, ring]);

  if (hideWhenEmpty && items.length === 0) return null;
  return (
    <Animated.View style={{ transform: [{ scale: bounce }] }}>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.ring,
          {
            opacity: ring.interpolate({ inputRange: [0, 0.1, 1], outputRange: [0, 0.9, 0] }),
            transform: [{ scale: ring.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1.9] }) }],
          },
        ]}
      />
      <IconButton
        icon="shopping-cart"
        label={toBuy > 0 ? `Shopping list, ${toBuy} to buy` : 'Shopping list'}
        onPress={() => router.push('/shopping-list')}
      />
      {toBuy > 0 ? (
        <View style={styles.badge} pointerEvents="none">
          <Text style={styles.badgeText}>{toBuy > 99 ? '99+' : toBuy}</Text>
        </View>
      ) : null}
    </Animated.View>
  );
}

const useNativeDriver = Platform.OS !== 'web';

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
      borderColor: colors.accent,
    },
    badge: {
      position: 'absolute',
      top: -4,
      right: -4,
      minWidth: 20,
      height: 20,
      borderRadius: 10,
      paddingHorizontal: 5,
      backgroundColor: colors.accent,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 2,
      borderColor: colors.background,
    },
    badgeText: { color: colors.onAccent, fontSize: 11, fontWeight: '800' },
  }),
);
