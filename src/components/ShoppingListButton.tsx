import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { useShoppingList } from '../lib/shoppingListStore';
import { makeStyles } from '../theme';
import { IconButton } from './ui';

/** Cart button that opens the shopping list, with a count of items still to buy. */
export function ShoppingListButton({ hideWhenEmpty }: { hideWhenEmpty?: boolean }) {
  const styles = useStyles();
  const { items } = useShoppingList();
  const toBuy = items.filter((i) => !i.checked).length;
  if (hideWhenEmpty && items.length === 0) return null;
  return (
    <View>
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
    </View>
  );
}

const useStyles = makeStyles((colors) =>
  StyleSheet.create({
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
