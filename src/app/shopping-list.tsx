import { goBack } from '../lib/nav';
import Feather from '@expo/vector-icons/Feather';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState } from 'react';
import { ScrollView, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { Pressable } from '../components/Pressable';
import { ScreenEnter } from '../components/ScreenEnter';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Header, IconButton, PrimaryButton, useUiStyles } from '../components/ui';
import { foodIcon, tint } from '../lib/foodIcon';
import { amounts, groupByCategory, toText, type ShoppingItem } from '../lib/shoppingList';
import { useShoppingList } from '../lib/shoppingListStore';
import { makeStyles, useTheme } from '../theme';

export default function ShoppingListScreen() {
  const { colors } = useTheme();
  const styles = useStyles();
  const ui = useUiStyles();
  const insets = useSafeAreaInsets();
  const { items, addItem, toggle, remove, clearChecked } = useShoppingList();
  const [draft, setDraft] = useState('');
  const toBuy = items.filter((i) => !i.checked).length;
  const ticked = items.length - toBuy;

  function submit() {
    addItem(draft);
    setDraft('');
  }

  async function share() {
    // The share sheet offers Messages, Notes, Reminders, WhatsApp and the rest.
    await Share.share({ message: toText(items) }).catch(() => {});
  }

  return (
    <ScreenEnter>
      <View style={[styles.screen, { paddingTop: insets.top + 12 }]}>
        <View style={styles.pad}>
          <Header
            title="Shopping list"
            left={<IconButton icon="chevron-left" label="Back" onPress={() => goBack()} />}
            right={toBuy > 0 ? <IconButton icon="share" label="Share list" onPress={share} /> : undefined}
          />
        </View>

        <ScrollView
          contentContainerStyle={[styles.pad, { gap: 16, paddingTop: 16, paddingBottom: insets.bottom + 24 }]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.addRow}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              onSubmitEditing={submit}
              placeholder="Add an item"
              placeholderTextColor={colors.textMuted}
              accessibilityLabel="Add an item to the shopping list"
              returnKeyType="done"
              style={styles.input}
            />
            <IconButton icon="plus" label="Add item" onPress={submit} />
          </View>

          {items.length === 0 ? (
            <View style={[ui.card, styles.empty]}>
              <Feather name="shopping-cart" size={28} color={colors.accent} />
              <Text style={styles.emptyTitle}>Your list is empty</Text>
              <Text style={styles.muted}>
                Open a recipe and tap “Add missing to shopping list” to put everything you need here.
              </Text>
            </View>
          ) : (
            <>
              <Text style={styles.muted}>
                {toBuy === 0 ? 'All done. Nothing left to buy.' : `${toBuy} ${toBuy === 1 ? 'item' : 'items'} to buy`}
              </Text>
              {groupByCategory(items).map((group) => (
                <View key={group.category} style={{ gap: 8 }}>
                  <Text style={styles.section}>{group.category}</Text>
                  <View style={[ui.card, { paddingHorizontal: 16 }]}>
                    {group.items.map((item, i) => (
                      <Row
                        key={item.key}
                        item={item}
                        first={i === 0}
                        onToggle={() => toggle(item.key)}
                        onRemove={() => remove(item.key)}
                      />
                    ))}
                  </View>
                </View>
              ))}
            </>
          )}
        </ScrollView>

        {ticked > 0 ? (
          <View style={[styles.pad, styles.footer, { paddingBottom: insets.bottom + 16 }]}>
            <PrimaryButton title={`Clear ${ticked} ticked off`} icon="check-circle" onPress={clearChecked} />
          </View>
        ) : null}
      </View>
    </ScreenEnter>
  );
}

function Row({
  item,
  first,
  onToggle,
  onRemove,
}: {
  item: ShoppingItem;
  first: boolean;
  onToggle: () => void;
  onRemove: () => void;
}) {
  const { colors } = useTheme();
  const styles = useStyles();
  const amount = amounts(item);
  const icon = foodIcon(item.name, item.category);
  const forRecipes = item.uses.map((u) => u.recipeName).join(', ');
  return (
    <View style={[styles.row, !first && styles.divider]}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: item.checked }}
        accessibilityLabel={item.name}
        onPress={onToggle}
        style={styles.rowMain}
      >
        <View style={[styles.check, item.checked && styles.checkOn]}>
          {item.checked ? <Feather name="check" size={16} color={colors.onAccent} /> : null}
        </View>
        <View style={[styles.food, { backgroundColor: tint(icon.color) }, item.checked && { opacity: 0.5 }]}>
          <MaterialCommunityIcons
            name={icon.name}
            size={20}
            color={icon.color}
            accessibilityElementsHidden
            importantForAccessibility="no"
          />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[styles.name, item.checked && styles.nameDone]}>
            {item.name}
            {amount ? <Text style={styles.amount}> {amount}</Text> : null}
          </Text>
          {forRecipes ? (
            <Text style={styles.forText} numberOfLines={2}>
              For {forRecipes}
            </Text>
          ) : null}
        </View>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${item.name}`} onPress={onRemove} hitSlop={8}>
        <Feather name="x" size={18} color={colors.textMuted} />
      </Pressable>
    </View>
  );
}

const useStyles = makeStyles((colors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    pad: { paddingHorizontal: 20 },
    addRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    input: {
      flex: 1,
      height: 48,
      borderRadius: 24,
      backgroundColor: colors.surface,
      paddingHorizontal: 18,
      fontSize: 16,
      color: colors.text,
    },
    empty: { padding: 24, alignItems: 'center', gap: 8 },
    emptyTitle: { fontSize: 17, fontWeight: '800', color: colors.text },
    muted: { fontSize: 14, color: colors.textMuted, textAlign: 'left', lineHeight: 20 },
    section: { fontSize: 15, fontWeight: '800', color: colors.text },
    row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
    rowMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 32 },
    divider: { borderTopWidth: 1, borderTopColor: colors.surfaceMuted },
    check: {
      width: 26,
      height: 26,
      borderRadius: 13,
      borderWidth: 2,
      borderColor: colors.accentBorder,
      alignItems: 'center',
      justifyContent: 'center',
    },
    food: {
      width: 36,
      height: 36,
      borderRadius: 12,
      backgroundColor: colors.surfaceMuted,
      alignItems: 'center',
      justifyContent: 'center',
    },
    checkOn: { backgroundColor: colors.accent, borderColor: colors.accent },
    name: { fontSize: 16, fontWeight: '700', color: colors.text },
    nameDone: { color: colors.textMuted, textDecorationLine: 'line-through' },
    amount: { fontSize: 14, fontWeight: '400', color: colors.textMuted },
    forText: { fontSize: 13, color: colors.textMuted },
    footer: { paddingTop: 12 },
  }),
);
