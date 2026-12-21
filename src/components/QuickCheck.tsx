import Feather from '@expo/vector-icons/Feather';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, View } from 'react-native';
import { useStore } from '../lib/store';
import type { Ingredient } from '../lib/types';
import { choicesFor, unsureItems, unsureQuestion } from '../lib/unsure';
import { Pressable } from './Pressable';
import { makeStyles, radius, useTheme } from '../theme';
import { useUiStyles } from './ui';

/**
 * "Quick check": items the AI wasn't sure about. The user taps the right answer, types what it
 * really is, or leaves it out. Until they answer, the AI's best guess stays on the list.
 */
export function QuickCheck() {
  const { colors } = useTheme();
  const styles = useStyles();
  const ui = useUiStyles();
  const { ingredients } = useStore();
  const unsure = unsureItems(ingredients);
  if (unsure.length === 0) return null;
  return (
    <View style={styles.card}>
      <View style={ui.row}>
        <Feather name="help-circle" size={18} color={colors.accentDark} />
        <Text style={styles.title} accessibilityRole="header">
          Quick check
        </Text>
      </View>
      <Text style={styles.hint}>
        We weren’t sure about {unsure.length === 1 ? 'this one' : `these ${unsure.length}`}. Tap the right answer so
        your recipes fit.
      </Text>
      {unsure.map((item) => (
        <Question key={item.id} item={item} />
      ))}
    </View>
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
    } catch {
      setFailed(true);
      setBusy(false);
    }
  }

  return (
    <View style={styles.item}>
      <View style={{ gap: 2 }}>
        <Text style={styles.question}>{unsureQuestion(item)}</Text>
        {item.unsure?.note ? <Text style={styles.note}>{item.unsure.note}</Text> : null}
      </View>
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
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: typing }}
          onPress={() => setTyping((t) => !t)}
          style={({ pressed }) => [styles.choice, styles.other, typing && styles.otherOpen, pressed && ui.pressed]}
        >
          <Feather name="edit-3" size={14} color={colors.accent} />
          <Text style={styles.choiceText}>Something else</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Leave ${item.name} out, it isn’t food`}
          onPress={() => removeIngredient(item.id)}
          hitSlop={6}
          style={({ pressed }) => [styles.leaveOut, pressed && ui.pressed]}
        >
          <Text style={styles.leaveOutText}>Not food</Text>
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
    card: {
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      borderWidth: 1.5,
      borderColor: colors.accentBorder,
      padding: 16,
      gap: 10,
    },
    title: { fontSize: 17, fontWeight: '800', color: colors.accentDark },
    hint: { fontSize: 14, color: colors.textMuted, marginTop: -4, lineHeight: 20 },
    item: { backgroundColor: colors.surfaceMuted, borderRadius: 18, padding: 14, gap: 10 },
    question: { fontSize: 16, fontWeight: '800', color: colors.text },
    note: { fontSize: 13, color: colors.textMuted },
    choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
    choice: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      minHeight: 40,
      paddingHorizontal: 16,
      borderRadius: radius.pill,
      backgroundColor: colors.surface,
      borderWidth: 1.5,
      borderColor: colors.accentBorder,
    },
    choiceText: { fontSize: 15, fontWeight: '700', color: colors.accentDark },
    other: { borderStyle: 'dashed' },
    otherOpen: { borderStyle: 'solid', borderColor: colors.accent },
    leaveOut: { paddingHorizontal: 8, paddingVertical: 8 },
    leaveOutText: { fontSize: 14, fontWeight: '700', color: colors.textMuted, textDecorationLine: 'underline' },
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
