import Feather from '@expo/vector-icons/Feather';
import { StyleSheet, Text, View } from 'react-native';
import { useStore } from '../lib/store';
import { unsureItems } from '../lib/unsure';
import { soonItems } from '../lib/useItUp';
import { makeStyles, useTheme } from '../theme';
import { Pressable } from './Pressable';
import { useUiStyles } from './ui';

/**
 * One slim row above the food list: "2 questions" (items the AI wasn't sure about) and
 * "3 to use soon". Each opens its own small panel, so the food list stays in view.
 */
export function FridgeNotes({ onQuestions, onSoon }: { onQuestions: () => void; onSoon: () => void }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const ui = useUiStyles();
  const { ingredients } = useStore();
  const questions = unsureItems(ingredients).length;
  const soon = soonItems(ingredients).length;
  if (questions === 0 && soon === 0) return null;
  return (
    <View style={styles.row}>
      {questions > 0 ? (
        <Pressable
          accessibilityRole="button"
          accessibilityHint="Asks what the food we weren’t sure about is"
          onPress={onQuestions}
          style={({ pressed }) => [styles.button, pressed && ui.pressed]}
        >
          <Feather name="help-circle" size={17} color={colors.accentDark} />
          <Text style={styles.text}>{questions === 1 ? '1 question' : `${questions} questions`}</Text>
        </Pressable>
      ) : null}
      {soon > 0 ? (
        <Pressable
          accessibilityRole="button"
          accessibilityHint="Shows the food to use up first"
          onPress={onSoon}
          style={({ pressed }) => [styles.button, styles.soon, pressed && ui.pressed]}
        >
          <Feather name="clock" size={17} color={colors.soonText} />
          <Text style={[styles.text, { color: colors.soonText }]}>{soon} to use soon</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((colors) =>
  StyleSheet.create({
    row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    button: {
      flexGrow: 1,
      flexBasis: 120,
      minHeight: 48,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 7,
      paddingHorizontal: 6,
      borderRadius: 24,
      borderWidth: 1.5,
      borderColor: colors.accentBorder,
      backgroundColor: colors.surface,
    },
    soon: { backgroundColor: colors.soonBg, borderColor: colors.soonBorder },
    text: { fontSize: 15, fontWeight: '700', color: colors.accentDark },
  }),
);
