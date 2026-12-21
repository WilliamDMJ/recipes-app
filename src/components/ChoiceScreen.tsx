import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { FoodIconName } from '../lib/foodIcon';
import { goBack } from '../lib/nav';
import { useKitchen } from '../lib/kitchenStore';
import { afterSetupStep, stepLabel } from '../lib/setup';
import { makeStyles, useTheme } from '../theme';
import { Pressable } from './Pressable';
import { Header, IconButton, PrimaryButton, useUiStyles } from './ui';

export type ChoiceOption = { label: string; icon?: FoodIconName };

type Props = {
  /** The screen's route, which is also its place in the first-launch questions. */
  step: '/basics' | '/appliances';
  title: string;
  /** Big question shown on first launch, e.g. "Do you have the basics?" */
  question: string;
  help: string;
  options: ChoiceOption[];
  selected: string[];
  onSave: (selected: string[]) => void;
};

/**
 * A screen of tick-what-you-have choices, used for the basics at home and the appliances.
 * Opened with ?setup=1 it is one of the first-launch questions ("Step 2 of 3", Skip, Next);
 * from Settings it has Back and Save.
 */
export function ChoiceScreen({ step, title, question, help, options, selected, onSave }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  const ui = useUiStyles();
  const insets = useSafeAreaInsets();
  const { setup } = useLocalSearchParams<{ setup?: string }>();
  const firstLaunch = setup === '1';
  const [draft, setDraft] = useState<string[]>(selected);
  const allOn = draft.length === options.length;
  const { finishSetup } = useKitchen();

  function toggle(label: string) {
    setDraft((d) => (d.includes(label) ? d.filter((x) => x !== label) : [...d, label]));
  }

  function leave() {
    if (!firstLaunch) return goBack();
    const next = afterSetupStep(step);
    // The last question answered: from now on the app opens straight to the fridge.
    if (next === '/') finishSetup();
    router.replace(next);
  }

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 12 }]}>
      <View style={styles.pad}>
        <Header
          title={title}
          left={firstLaunch ? undefined : <IconButton icon="chevron-left" label="Back" onPress={() => goBack()} />}
          right={
            firstLaunch ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  // Skipping keeps the usual choices, so recipes still work sensibly.
                  onSave(selected);
                  leave();
                }}
                hitSlop={8}
              >
                <Text style={styles.skip}>Skip</Text>
              </Pressable>
            ) : undefined
          }
        />
      </View>
      <ScrollView contentContainerStyle={[styles.pad, { gap: 16, paddingTop: 8, paddingBottom: 24 }]}>
        <View style={{ gap: 6 }}>
          {firstLaunch ? <Text style={styles.step}>{stepLabel(step)}</Text> : null}
          <Text style={styles.title}>{question}</Text>
          <Text style={styles.help}>{help}</Text>
        </View>

        <View style={[ui.card, styles.card]}>
          <View style={styles.cardTop}>
            <Text style={styles.label}>
              {draft.length} of {options.length} ticked
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => setDraft(allOn ? [] : options.map((o) => o.label))}
              hitSlop={8}
            >
              <Text style={styles.link}>{allOn ? 'Clear all' : 'I have all of these'}</Text>
            </Pressable>
          </View>
          <View style={styles.wrap}>
            {options.map((o) => {
              const on = draft.includes(o.label);
              return (
                <Pressable
                  key={o.label}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  onPress={() => toggle(o.label)}
                  style={({ pressed }) => [styles.choice, on && styles.chosen, pressed && ui.pressed]}
                >
                  {o.icon ? (
                    <MaterialCommunityIcons name={o.icon} size={18} color={on ? colors.onAccent : colors.accent} />
                  ) : on ? (
                    <MaterialCommunityIcons name="check" size={16} color={colors.onAccent} />
                  ) : null}
                  <Text style={[styles.choiceText, on && styles.chosenText]}>{o.label}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
        {firstLaunch ? <Text style={styles.help}>You can change this any time in Settings.</Text> : null}
      </ScrollView>
      <View style={[styles.pad, { paddingBottom: insets.bottom + 12, paddingTop: 8 }]}>
        <PrimaryButton
          title={firstLaunch ? (afterSetupStep(step) === '/' ? 'Start cooking' : 'Next') : 'Save'}
          icon={firstLaunch && afterSetupStep(step) !== '/' ? 'arrow-right' : 'check'}
          onPress={() => {
            onSave(draft);
            leave();
          }}
        />
      </View>
    </View>
  );
}

const useStyles = makeStyles((colors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    pad: { paddingHorizontal: 20 },
    step: { fontSize: 13, fontWeight: '800', color: colors.accent, textTransform: 'uppercase', letterSpacing: 0.6 },
    title: { fontSize: 24, fontWeight: '800', color: colors.text },
    help: { fontSize: 14, lineHeight: 20, color: colors.textMuted },
    card: { padding: 18, gap: 12 },
    cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
    label: { fontSize: 16, fontWeight: '800', color: colors.text },
    link: { color: colors.accent, fontWeight: '800', fontSize: 14 },
    skip: { color: colors.accent, fontWeight: '800', fontSize: 16, paddingVertical: 10 },
    wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    choice: {
      height: 40,
      paddingHorizontal: 14,
      borderRadius: 20,
      backgroundColor: colors.surfaceMuted,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    chosen: { backgroundColor: colors.accent },
    choiceText: { fontSize: 14, fontWeight: '700', color: colors.text },
    chosenText: { color: colors.onAccent },
  }),
);
