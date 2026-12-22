import { goBack } from '../lib/nav';
import Feather from '@expo/vector-icons/Feather';
import { router, useLocalSearchParams } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Pressable } from '../components/Pressable';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Header, IconButton, PrimaryButton, useUiStyles } from '../components/ui';
import { ALLERGIES, COMMON_DISLIKES, CUISINES, DIETS, type Tastes } from '../lib/tastes';
import { afterSetupStep, stepLabel } from '../lib/setup';
import { useTastes } from '../lib/tastesStore';
import { makeStyles, useTheme } from '../theme';

/** Diet, allergies, dislikes and favourite cuisines. Shown on first launch, and from Settings. */
export default function TastesScreen() {
  const styles = useStyles();
  // Wait for the saved tastes, so the form starts from them.
  const { loaded } = useTastes();
  return loaded ? <TastesForm /> : <View style={styles.screen} />;
}

function TastesForm() {
  const { colors } = useTheme();
  const styles = useStyles();
  const ui = useUiStyles();
  const insets = useSafeAreaInsets();
  const { setup } = useLocalSearchParams<{ setup?: string }>();
  const firstLaunch = setup === '1';
  const { tastes, saveTastes } = useTastes();
  const [draft, setDraft] = useState<Tastes>(tastes);
  const [dislikeText, setDislikeText] = useState('');

  function toggle<K extends keyof Tastes>(key: K, value: Tastes[K][number]) {
    setDraft((d) => {
      const list = d[key] as string[];
      const next = list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
      return { ...d, [key]: next };
    });
  }

  function withDislike(d: Tastes, name: string): Tastes {
    const trimmed = name.trim();
    if (!trimmed || d.dislikes.some((x) => x.toLowerCase() === trimmed.toLowerCase())) return d;
    return { ...d, dislikes: [...d.dislikes, trimmed] };
  }

  function addDislike(name: string) {
    if (!name.trim()) return;
    setDraft((d) => withDislike(d, name));
    setDislikeText('');
  }

  function leave() {
    if (firstLaunch) router.replace(afterSetupStep('/tastes'));
    else goBack();
  }

  function done() {
    // A food typed but not added with + yet counts too.
    saveTastes(withDislike(draft, dislikeText));
    leave();
  }

  function skip() {
    saveTastes(tastes);
    leave();
  }

  const suggestions = COMMON_DISLIKES.filter((c) => !draft.dislikes.some((d) => d.toLowerCase() === c.toLowerCase()));

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.screen, { paddingTop: insets.top + 12 }]}
    >
      <View style={styles.pad}>
        <Header
          title="Your tastes"
          left={firstLaunch ? undefined : <IconButton icon="chevron-left" label="Back" onPress={() => goBack()} />}
          right={
            firstLaunch ? (
              <Pressable accessibilityRole="button" onPress={skip} hitSlop={8}>
                <Text style={styles.skip}>Skip</Text>
              </Pressable>
            ) : undefined
          }
        />
      </View>
      <ScrollView
        contentContainerStyle={[styles.pad, { gap: 16, paddingTop: 8, paddingBottom: 24 }]}
        keyboardShouldPersistTaps="handled"
      >
        {firstLaunch ? (
          <View style={{ gap: 6 }}>
            <Text style={styles.step}>{stepLabel('/tastes')}</Text>
            <Text style={styles.title}>Tell us what you like</Text>
            <Text style={styles.help}>
              We’ll hide recipes that don’t suit you and show your favourites first. You can change this any time in
              Settings.
            </Text>
          </View>
        ) : null}

        <Section title="Diet" help="Pick any that apply.">
          {DIETS.map((d) => (
            <Choice key={d} label={d} selected={draft.diets.includes(d)} onPress={() => toggle('diets', d)} />
          ))}
        </Section>

        <Section title="Allergies" help="Recipes with these are hidden.">
          {ALLERGIES.map((a) => (
            <Choice key={a} label={a} selected={draft.allergies.includes(a)} onPress={() => toggle('allergies', a)} />
          ))}
          <View style={styles.note}>
            <Feather name="alert-circle" size={16} color={colors.warnText} />
            <Text style={styles.noteText}>
              We check the recipe’s ingredient list, which can miss things. Always check labels before cooking for an
              allergy.
            </Text>
          </View>
        </Section>

        <Section title="Foods you don’t like" help="We’ll skip recipes that use them.">
          {draft.dislikes.map((d) => (
            <Pressable
              key={d}
              accessibilityRole="button"
              accessibilityLabel={`Remove ${d}`}
              onPress={() => setDraft((x) => ({ ...x, dislikes: x.dislikes.filter((y) => y !== d) }))}
              style={({ pressed }) => [styles.chosen, pressed && ui.pressed]}
            >
              <Text style={styles.chosenText}>{d}</Text>
              <Feather name="x" size={16} color={colors.onAccent} />
            </Pressable>
          ))}
          <View style={styles.inputRow}>
            <TextInput
              value={dislikeText}
              onChangeText={setDislikeText}
              onSubmitEditing={() => addDislike(dislikeText)}
              placeholder="Add a food, e.g. mushrooms"
              placeholderTextColor={colors.textMuted}
              accessibilityLabel="Add a food you don't like"
              returnKeyType="done"
              style={styles.input}
            />
            <IconButton icon="plus" label="Add" onPress={() => addDislike(dislikeText)} />
          </View>
          {suggestions.map((c) => (
            <Choice key={c} label={`+ ${c}`} onPress={() => addDislike(c)} />
          ))}
        </Section>

        <Section title="Favourite cuisines" help="Shown first when they fit your fridge.">
          {CUISINES.map((c) => (
            <Choice key={c} label={c} selected={draft.cuisines.includes(c)} onPress={() => toggle('cuisines', c)} />
          ))}
        </Section>
      </ScrollView>
      <View style={[styles.pad, { paddingBottom: insets.bottom + 12, paddingTop: 8 }]}>
        <PrimaryButton
          title={firstLaunch ? 'Next' : 'Save'}
          icon={firstLaunch ? 'arrow-right' : 'check'}
          onPress={done}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

/** A pill that shows up on a white card: light green when off, filled green when on. */
function Choice({ label, selected, onPress }: { label: string; selected?: boolean; onPress: () => void }) {
  const styles = useStyles();
  const ui = useUiStyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.choice, selected && styles.chosen, pressed && ui.pressed]}
    >
      <Text style={[styles.choiceText, selected && styles.chosenText]}>{label}</Text>
    </Pressable>
  );
}

function Section({ title, help, children }: { title: string; help: string; children: ReactNode }) {
  const styles = useStyles();
  const ui = useUiStyles();
  return (
    <View style={[ui.card, styles.card]}>
      <View style={{ gap: 2 }}>
        <Text style={styles.label} accessibilityRole="header">
          {title}
        </Text>
        <Text style={styles.help}>{help}</Text>
      </View>
      <View style={styles.wrap}>{children}</View>
    </View>
  );
}

const useStyles = makeStyles((colors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    pad: { paddingHorizontal: 20 },
    title: { fontSize: 24, fontWeight: '800', color: colors.text },
    step: { fontSize: 13, fontWeight: '800', color: colors.accent, textTransform: 'uppercase', letterSpacing: 0.6 },
    card: { padding: 18, gap: 12 },
    label: { fontSize: 16, fontWeight: '800', color: colors.text },
    help: { fontSize: 14, lineHeight: 20, color: colors.textMuted },
    wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    skip: { color: colors.accent, fontWeight: '800', fontSize: 16, paddingVertical: 10 },
    note: {
      flexDirection: 'row',
      gap: 8,
      backgroundColor: colors.warnBg,
      borderRadius: 14,
      padding: 12,
      width: '100%',
      marginTop: 4,
    },
    noteText: { flex: 1, fontSize: 13, lineHeight: 18, color: colors.warnText },
    choice: {
      height: 40,
      paddingHorizontal: 14,
      borderRadius: 20,
      backgroundColor: colors.surfaceMuted,
      alignItems: 'center',
      justifyContent: 'center',
    },
    choiceText: { fontSize: 14, fontWeight: '700', color: colors.text },
    chosen: {
      height: 40,
      paddingHorizontal: 14,
      borderRadius: 20,
      backgroundColor: colors.accent,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    chosenText: { fontSize: 14, fontWeight: '700', color: colors.onAccent },
    inputRow: { flexDirection: 'row', alignItems: 'center', gap: 8, width: '100%' },
    input: {
      flex: 1,
      // Lets the box shrink so the button beside it stays on screen.
      minWidth: 0,
      height: 46,
      borderRadius: 14,
      backgroundColor: colors.background,
      paddingHorizontal: 14,
      fontSize: 16,
      color: colors.text,
    },
  }),
);
