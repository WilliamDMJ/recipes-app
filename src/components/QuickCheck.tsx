import Feather from '@expo/vector-icons/Feather';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, View } from 'react-native';
import { useStore } from '../lib/store';
import type { Ingredient } from '../lib/types';
import { choicesFor, unsureItems } from '../lib/unsure';
import { BottomSheet } from './BottomSheet';
import { Pressable } from './Pressable';
import { makeStyles, useTheme } from '../theme';
import { useUiStyles } from './ui';

/**
 * "Quick check": asks about the items the AI wasn't sure about, one at a time. The user taps the
 * right answer, types what it really is, or leaves it out. Until they answer, the AI's best guess
 * stays on the list.
 */
export function QuickCheckSheet({
  visible,
  firstId,
  onClose,
}: {
  visible: boolean;
  /** The item to ask about first, when the user tapped it in the list. */
  firstId: string | null;
  onClose: () => void;
}) {
  const { ingredients } = useStore();
  const unsure = unsureItems(ingredients);
  const empty = unsure.length === 0;
  // How many questions there were when the panel opened, for "Question 1 of 2".
  const [total, setTotal] = useState(0);
  if (!visible && total !== 0) setTotal(0);
  if (visible && unsure.length > total) setTotal(unsure.length);
  const item = unsure.find((i) => i.id === firstId) ?? unsure[0];

  // All answered: close, so it doesn't open by itself after the next scan.
  useEffect(() => {
    if (visible && empty) onClose();
  }, [visible, empty, onClose]);

  return (
    <BottomSheet
      visible={visible && !empty}
      eyebrow={total > 1 ? `Question ${total - unsure.length + 1} of ${total}` : undefined}
      title="What is this?"
      hint={item?.unsure?.note || 'We weren’t sure about this one.'}
      onClose={onClose}
    >
      {item ? <Question key={item.id} item={item} /> : null}
    </BottomSheet>
  );
}

function Question({ item }: { item: Ingredient }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const ui = useUiStyles();
  const { answerUnsure, explainUnsure, removeIngredient } = useStore();
  const [typing, setTyping] = useState(false);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function send() {
    if (!text.trim() || busy) return;
    setBusy(true);
    setFailed(false);
    try {
      await explainUnsure(item.id, text);
      // An answered question goes away. Still here means the text gave no answer, like "...".
      setFailed(true);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={{ gap: 10 }}>
      <View style={styles.choices}>
        {choicesFor(item).map((choice) => (
          <Pressable
            key={choice.name}
            accessibilityRole="button"
            accessibilityLabel={`It’s ${choice.name}`}
            onPress={() => answerUnsure(item.id, choice)}
            style={({ pressed }) => [styles.choice, pressed && ui.pressed]}
          >
            <Text style={styles.choiceText}>{choice.name}</Text>
          </Pressable>
        ))}
      </View>
      <View style={styles.links}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: typing }}
          onPress={() => setTyping((t) => !t)}
          style={({ pressed }) => [styles.link, pressed && ui.pressed]}
        >
          <Text style={styles.linkText}>Something else</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Leave ${item.name} out, it isn’t food`}
          onPress={() => removeIngredient(item.id)}
          style={({ pressed }) => [styles.link, pressed && ui.pressed]}
        >
          <Text style={styles.linkText}>Not food</Text>
        </Pressable>
      </View>
      {typing ? (
        <View style={{ gap: 6 }}>
          <View style={styles.inputRow}>
            <TextInput
              value={text}
              onChangeText={setText}
              placeholder="Tell us what it is, e.g. leftover chilli"
              placeholderTextColor={colors.textMuted}
              accessibilityLabel={`What is it? We guessed ${item.name}`}
              autoFocus
              editable={!busy}
              style={styles.input}
              returnKeyType="done"
              onSubmitEditing={send}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Save"
              accessibilityState={{ disabled: !text.trim() || busy, busy }}
              disabled={!text.trim() || busy}
              onPress={send}
              style={({ pressed }) => [styles.send, !text.trim() && { opacity: 0.5 }, pressed && ui.pressed]}
            >
              {busy ? (
                <ActivityIndicator color={colors.onAccent} size="small" />
              ) : (
                <Feather name="check" size={20} color={colors.onAccent} />
              )}
            </Pressable>
          </View>
          {failed ? <Text style={styles.failed}>That didn’t work. Please try again.</Text> : null}
        </View>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((colors) =>
  StyleSheet.create({
    choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    choice: {
      flexGrow: 1,
      // A long name wraps instead of running off the panel.
      maxWidth: '100%',
      minHeight: 54,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 16,
      borderRadius: 27,
      backgroundColor: colors.surface,
      borderWidth: 1.5,
      borderColor: colors.accentBorder,
    },
    choiceText: { fontSize: 16, fontWeight: '700', color: colors.accentDark, textAlign: 'center' },
    links: { flexDirection: 'row' },
    link: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
    linkText: { fontSize: 15, fontWeight: '700', color: colors.textMuted, textDecorationLine: 'underline' },
    inputRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    input: {
      flex: 1,
      // Lets the box shrink so the save button stays inside the card.
      minWidth: 0,
      height: 46,
      borderRadius: 14,
      backgroundColor: colors.surface,
      paddingHorizontal: 14,
      fontSize: 16,
      color: colors.text,
    },
    send: {
      width: 46,
      height: 46,
      borderRadius: 23,
      backgroundColor: colors.accent,
      alignItems: 'center',
      justifyContent: 'center',
    },
    failed: { fontSize: 13, color: colors.warnText, fontWeight: '600' },
  }),
);
